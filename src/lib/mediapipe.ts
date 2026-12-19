import type { HandLandmarker } from "@mediapipe/tasks-vision";
import {
  HAND_CONNECTIONS,
  MAX_HANDS,
  MEDIAPIPE_MIN_HAND_DETECTION_CONFIDENCE,
  MEDIAPIPE_MIN_HAND_PRESENCE_CONFIDENCE,
  MEDIAPIPE_MIN_TRACKING_CONFIDENCE,
  MEDIAPIPE_MODEL_URL,
} from "./constants";
import type { DelegateType, HandLandmark } from "./types";

export interface LandmarkerInstance {
  landmarker: HandLandmarker;
  delegate: Exclude<DelegateType, null>;
}

function getWasmBaseUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_MEDIAPIPE_WASM_URL || "").trim();
  if (configured) return configured;
  return "/wasm";
}

/**
 * Initialize MediaPipe HandLandmarker strictly in the browser.
 * Tries the GPU delegate first and automatically falls back to CPU if GPU fails.
 */
export async function createHandLandmarker(): Promise<LandmarkerInstance> {
  if (typeof window === "undefined") {
    throw new Error("MediaPipe HandLandmarker can only be initialized in a browser.");
  }

  const { HandLandmarker: HandLandmarkerClass, FilesetResolver } = await import(
    "@mediapipe/tasks-vision"
  );

  const wasmUrl = getWasmBaseUrl();
  let vision;
  try {
    vision = await FilesetResolver.forVisionTasks(wasmUrl);
  } catch (localWasmError) {
    if (wasmUrl === "/wasm") {
      // Fallback to official jsDelivr WASM bundle if local /wasm assets are unavailable.
      vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
      );
    } else {
      throw localWasmError;
    }
  }

  const baseConfig = {
    runningMode: "VIDEO" as const,
    numHands: MAX_HANDS,
    minHandDetectionConfidence: MEDIAPIPE_MIN_HAND_DETECTION_CONFIDENCE,
    minHandPresenceConfidence: MEDIAPIPE_MIN_HAND_PRESENCE_CONFIDENCE,
    minTrackingConfidence: MEDIAPIPE_MIN_TRACKING_CONFIDENCE,
  };

  try {
    const landmarker = await HandLandmarkerClass.createFromOptions(vision, {
      ...baseConfig,
      baseOptions: {
        modelAssetPath: MEDIAPIPE_MODEL_URL,
        delegate: "GPU",
      },
    });
    return { landmarker, delegate: "GPU" };
  } catch (gpuError) {
    console.warn("MediaPipe GPU delegate unavailable; falling back to CPU.", gpuError);
    const landmarker = await HandLandmarkerClass.createFromOptions(vision, {
      ...baseConfig,
      baseOptions: {
        modelAssetPath: MEDIAPIPE_MODEL_URL,
        delegate: "CPU",
      },
    });
    return { landmarker, delegate: "CPU" };
  }
}

/**
 * Draw detected 21-point hand skeletons onto the overlay canvas.
 */
export function drawHandLandmarks(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  hands: HandLandmark[][]
): void {
  if (video.videoWidth === 0 || video.videoHeight === 0) return;

  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!hands.length) return;

  const lineWidth = Math.max(2, canvas.width / 320);
  const pointRadius = Math.max(3, canvas.width / 180);

  hands.forEach((hand, handIndex) => {
    const pts = hand.map((p) => [p.x * canvas.width, p.y * canvas.height] as const);

    // Subtle color differentiation between first and second hand using cyan/blue accents.
    const strokeColor = handIndex === 0 ? "#22d3ee" : "#60a5fa";
    const fillColor = handIndex === 0 ? "#a5f3fc" : "#bfdbfe";

    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = strokeColor;

    for (const [a, b] of HAND_CONNECTIONS) {
      if (!pts[a] || !pts[b]) continue;
      ctx.beginPath();
      ctx.moveTo(pts[a][0], pts[a][1]);
      ctx.lineTo(pts[b][0], pts[b][1]);
      ctx.stroke();
    }

    ctx.fillStyle = fillColor;
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      ctx.beginPath();
      ctx.arc(x, y, i === 0 ? pointRadius * 1.25 : pointRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
