"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  checkBackendHealth,
  isBackendConfigured,
  predictSign,
  resetBackendSequence,
} from "@/lib/api-client";
import {
  HAND_LANDMARK_COUNT,
  LETTERS_FEATURE_COUNT,
  MODE_INTERVAL_MS,
  WORDS_FEATURE_COUNT,
} from "@/lib/constants";
import { extractFeatures } from "@/lib/feature-extraction";
import { drawHandLandmarks } from "@/lib/mediapipe";
import type {
  BackendHealthResult,
  HandLandmark,
  ModelAvailability,
  PredictionState,
  RecognitionMode,
} from "@/lib/types";
import { useCamera } from "./use-camera";
import { useHandLandmarker } from "./use-hand-landmarker";

function getInitialPredictionMessage(
  mode: RecognitionMode,
  backendConfigured: boolean
): string {
  if (!backendConfigured) {
    return "AI Backend Not Connected. Live predictions require the Python inference backend.";
  }
  return mode === "letters"
    ? "Show one hand to recognize an Arabic letter."
    : "Perform a complete sign; collecting a frame sequence.";
}

function buildInitialPrediction(
  mode: RecognitionMode,
  backendConfigured: boolean
): PredictionState {
  return {
    status: backendConfigured ? "idle" : "not_connected",
    mode,
    labelAr: null,
    labelEn: null,
    confidence: null,
    top: [],
    frames: null,
    totalFrames: null,
    message: getInitialPredictionMessage(mode, backendConfigured),
    lastUpdatedAt: null,
  };
}

export function useRecognition() {
  const camera = useCamera();
  const handLandmarker = useHandLandmarker();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const lastSentRef = useRef<number>(0);
  const busyRef = useRef<boolean>(false);
  const frameCountRef = useRef<number>(0);
  const fpsStartRef = useRef<number>(0);
  const sessionActiveRef = useRef<boolean>(false);

  const [mode, setMode] = useState<RecognitionMode>("letters");
  const modeRef = useRef<RecognitionMode>("letters");

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const backendConfigured = isBackendConfigured();

  const [backendHealth, setBackendHealth] = useState<BackendHealthResult>(() =>
    backendConfigured
      ? {
          state: "checking",
          message: "Checking Python inference backend...",
          models: { letters: null, words: null },
        }
      : {
          state: "not_configured",
          message:
            "AI Backend Not Connected. Set NEXT_PUBLIC_API_URL to connect your Python FastAPI server.",
          models: { letters: null, words: null },
        }
  );

  const [modelAvailability, setModelAvailability] = useState<ModelAvailability>({
    letters: null,
    words: null,
  });

  const [detectedHands, setDetectedHands] = useState<number>(0);
  const [landmarkCount, setLandmarkCount] = useState<number>(0);
  const [featureCount, setFeatureCount] = useState<number>(0);
  const [fps, setFps] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>(
    "Ready. Click Start Camera and allow browser camera access."
  );

  const [prediction, setPrediction] = useState<PredictionState>(() =>
    buildInitialPrediction("letters", backendConfigured)
  );

  const recheckBackend = useCallback(async () => {
    if (!isBackendConfigured()) {
      setBackendHealth({
        state: "not_configured",
        message:
          "AI Backend Not Connected. Set NEXT_PUBLIC_API_URL to connect your Python FastAPI server.",
        models: { letters: null, words: null },
      });
      return;
    }

    setBackendHealth((prev) => ({
      ...prev,
      state: "checking",
      message: "Checking Python inference backend...",
    }));

    const result = await checkBackendHealth();
    setBackendHealth(result);
    setModelAvailability((prev) => ({
      letters: result.models.letters ?? prev.letters,
      words: result.models.words ?? prev.words,
    }));

    if (result.state === "connected") {
      setPrediction((prev) =>
        prev.status === "not_connected"
          ? {
              ...prev,
              status: "idle",
              message: getInitialPredictionMessage(modeRef.current, true),
            }
          : prev
      );
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    if (isBackendConfigured()) {
      checkBackendHealth(controller.signal)
        .then((result) => {
          setBackendHealth(result);
          setModelAvailability(result.models);
        })
        .catch(() => undefined);
    }
    return () => controller.abort();
  }, []);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const sendFeaturesToBackend = useCallback(
    async (activeMode: RecognitionMode, hands: HandLandmark[][]) => {
      if (busyRef.current) return;

      if (!isBackendConfigured()) {
        setPrediction((prev) => ({
          ...prev,
          mode: activeMode,
          status: "not_connected",
          labelAr: null,
          labelEn: null,
          confidence: null,
          top: [],
          frames: null,
          totalFrames: null,
          message:
            "AI Backend Not Connected. Live predictions require the Python inference backend.",
        }));
        return;
      }

      if (modelAvailability[activeMode] === false) {
        setPrediction((prev) => ({
          ...prev,
          mode: activeMode,
          status: "model_unavailable",
          labelAr: null,
          labelEn: null,
          confidence: null,
          top: [],
          frames: null,
          totalFrames: null,
          message:
            activeMode === "words"
              ? "Words (LSTM) model is unavailable on the backend."
              : "Letters (MLP) model is unavailable on the backend.",
        }));
        return;
      }

      const features = extractFeatures(hands, activeMode);
      busyRef.current = true;

      try {
        const result = await predictSign({ mode: activeMode, features });

        if (!sessionActiveRef.current || modeRef.current !== activeMode) {
          return;
        }

        if (result.notConfigured) {
          setPrediction((prev) => ({
            ...prev,
            mode: activeMode,
            status: "not_connected",
            message:
              result.errorMessage ||
              "AI Backend Not Connected. Live predictions require the Python inference backend.",
          }));
          return;
        }

        if (result.networkError || !result.response) {
          setBackendHealth((prev) => ({
            ...prev,
            state: "unreachable",
            message: result.errorMessage || "Cannot reach inference backend.",
          }));
          setPrediction((prev) => ({
            ...prev,
            mode: activeMode,
            status: "error",
            message:
              result.errorMessage || "Failed to receive prediction from backend.",
          }));
          return;
        }

        const data = result.response;

        setBackendHealth((prev) =>
          prev.state === "connected"
            ? prev
            : {
                ...prev,
                state: "connected",
                message: "Python inference backend connected.",
              }
        );

        if (data.model_available === false) {
          setModelAvailability((prev) => ({ ...prev, [activeMode]: false }));
          setPrediction({
            status: "model_unavailable",
            mode: activeMode,
            labelAr: null,
            labelEn: null,
            confidence: null,
            top: [],
            frames: null,
            totalFrames: null,
            message:
              data.message ||
              `The ${activeMode === "letters" ? "Letters (MLP)" : "Words (LSTM)"} model is unavailable on the backend.`,
            lastUpdatedAt: Date.now(),
          });
          return;
        }

        if (data.ok === false) {
          setPrediction((prev) => ({
            ...prev,
            mode: activeMode,
            status: "error",
            message: data.message || "Python inference failed.",
            lastUpdatedAt: Date.now(),
          }));
          return;
        }

        if (data.found === false) {
          setPrediction({
            status: "waiting_for_hand",
            mode: activeMode,
            labelAr: null,
            labelEn: null,
            confidence: null,
            top: [],
            frames: null,
            totalFrames: null,
            message: data.message || "No hand detected.",
            lastUpdatedAt: Date.now(),
          });
          return;
        }

        if (activeMode === "words" && data.predicted === false) {
          setPrediction({
            status: "collecting",
            mode: activeMode,
            labelAr: null,
            labelEn: null,
            confidence: null,
            top: [],
            frames: typeof data.frames === "number" ? data.frames : null,
            totalFrames:
              typeof data.total_frames === "number" ? data.total_frames : null,
            message: data.message || "Collecting frames…",
            lastUpdatedAt: Date.now(),
          });
          return;
        }

        if (data.predicted) {
          setPrediction({
            status: "connected",
            mode: activeMode,
            labelAr: data.label_ar || data.label_en || "—",
            labelEn: data.label_en || "",
            confidence:
              typeof data.confidence === "number" ? data.confidence : null,
            top: Array.isArray(data.top) ? data.top.slice(0, 3) : [],
            frames: typeof data.frames === "number" ? data.frames : null,
            totalFrames:
              typeof data.total_frames === "number" ? data.total_frames : null,
            message: data.message || "Live prediction active.",
            lastUpdatedAt: Date.now(),
          });
        }
      } finally {
        busyRef.current = false;
      }
    },
    [modelAvailability]
  );

  const renderLoop = useCallback(() => {
    const video = camera.videoRef.current;
    const canvas = canvasRef.current;
    const landmarker = handLandmarker.landmarkerRef.current;

    if (!sessionActiveRef.current || !camera.streamRef.current || !landmarker || !video) {
      return;
    }

    if (video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      const now = performance.now();

      const result = landmarker.detectForVideo(video, now);
      const hands = (result.landmarks || []) as HandLandmark[][];

      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          drawHandLandmarks(ctx, canvas, video, hands);
        }
      }

      const activeMode = modeRef.current;
      const handsCount = hands.length;
      setDetectedHands(handsCount);
      setLandmarkCount(handsCount * HAND_LANDMARK_COUNT);
      setFeatureCount(
        handsCount === 0
          ? 0
          : activeMode === "letters"
            ? LETTERS_FEATURE_COUNT
            : WORDS_FEATURE_COUNT
      );

      frameCountRef.current += 1;
      if (now - fpsStartRef.current >= 1000) {
        const measuredFps = Math.round(
          (frameCountRef.current * 1000) / (now - fpsStartRef.current)
        );
        setFps(measuredFps);
        frameCountRef.current = 0;
        fpsStartRef.current = now;
      }

      if (!busyRef.current && now - lastSentRef.current >= MODE_INTERVAL_MS[activeMode]) {
        lastSentRef.current = now;

        if (!isBackendConfigured()) {
          setPrediction((prev) =>
            prev.status === "not_connected"
              ? prev
              : {
                  ...prev,
                  mode: activeMode,
                  status: "not_connected",
                  message:
                    "AI Backend Not Connected. Live predictions require the Python inference backend.",
                }
          );
        } else if (activeMode === "letters" && handsCount === 0) {
          setPrediction((prev) => ({
            ...prev,
            mode: activeMode,
            status: "waiting_for_hand",
            labelAr: null,
            labelEn: null,
            confidence: null,
            top: [],
            frames: null,
            totalFrames: null,
            message: "Waiting for hand inside the frame.",
          }));
        } else {
          void sendFeaturesToBackend(activeMode, hands);
        }
      }
    }

    rafIdRef.current = requestAnimationFrame(renderLoop);
  }, [camera.streamRef, camera.videoRef, handLandmarker.landmarkerRef, sendFeaturesToBackend]);

  const stopSession = useCallback(async () => {
    sessionActiveRef.current = false;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    camera.stopCamera();
    handLandmarker.closeLandmarker();
    clearCanvas();

    setDetectedHands(0);
    setLandmarkCount(0);
    setFeatureCount(0);
    setFps(0);
    setStatusMessage("Camera stopped and released.");
    setPrediction(buildInitialPrediction(modeRef.current, isBackendConfigured()));

    await resetBackendSequence();
  }, [camera, clearCanvas, handLandmarker]);

  const startSession = useCallback(async () => {
    if (
      sessionActiveRef.current ||
      camera.status === "starting" ||
      handLandmarker.status === "loading"
    ) {
      return;
    }

    setStatusMessage("Loading MediaPipe Hand Landmarker and requesting camera permission…");

    const landmarker = await handLandmarker.ensureInitialized();
    if (!landmarker) {
      setStatusMessage("Could not initialize MediaPipe Hand Landmarker.");
      return;
    }

    const stream = await camera.startCamera();
    if (!stream) {
      handLandmarker.closeLandmarker();
      setStatusMessage("Camera could not be started. Check permissions and try again.");
      return;
    }

    sessionActiveRef.current = true;
    lastVideoTimeRef.current = -1;
    lastSentRef.current = 0;
    frameCountRef.current = 0;
    fpsStartRef.current = performance.now();

    setStatusMessage("Camera is running. Keep your hand inside the frame.");
    rafIdRef.current = requestAnimationFrame(renderLoop);
  }, [camera, handLandmarker, renderLoop]);

  const switchMode = useCallback(async (nextMode: RecognitionMode) => {
    if (nextMode === modeRef.current) return;
    modeRef.current = nextMode;
    setMode(nextMode);
    setFeatureCount(0);

    const configured = isBackendConfigured();
    const isUnavailable = modelAvailability[nextMode] === false;

    setPrediction({
      status: !configured
        ? "not_connected"
        : isUnavailable
          ? "model_unavailable"
          : "idle",
      mode: nextMode,
      labelAr: null,
      labelEn: null,
      confidence: null,
      top: [],
      frames: null,
      totalFrames: null,
      message: !configured
        ? "AI Backend Not Connected. Live predictions require the Python inference backend."
        : isUnavailable
          ? `The ${nextMode === "letters" ? "Letters (MLP)" : "Words (LSTM)"} model is unavailable on the backend.`
          : getInitialPredictionMessage(nextMode, true),
      lastUpdatedAt: null,
    });

    await resetBackendSequence();
  }, [modelAvailability]);

  useEffect(() => {
    return () => {
      sessionActiveRef.current = false;
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  return {
    videoRef: camera.videoRef,
    canvasRef,
    cameraStatus: camera.status,
    cameraError: camera.errorMessage,
    landmarkerStatus: handLandmarker.status,
    landmarkerError: handLandmarker.errorMessage,
    delegate: handLandmarker.delegate,
    mode,
    switchMode,
    detectedHands,
    landmarkCount,
    featureCount,
    fps,
    statusMessage,
    prediction,
    backendHealth,
    modelAvailability,
    backendConfigured,
    startSession,
    stopSession,
    recheckBackend,
  };
}
