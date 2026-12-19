"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HandLandmarker } from "@mediapipe/tasks-vision";
import { createHandLandmarker } from "@/lib/mediapipe";
import type { DelegateType, LandmarkerStatus } from "@/lib/types";

export function useHandLandmarker() {
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const initPromiseRef = useRef<Promise<HandLandmarker | null> | null>(null);

  const [status, setStatus] = useState<LandmarkerStatus>("idle");
  const [delegate, setDelegate] = useState<DelegateType>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const closeLandmarker = useCallback(() => {
    initPromiseRef.current = null;
    if (landmarkerRef.current) {
      landmarkerRef.current.close();
      landmarkerRef.current = null;
    }
    setStatus("idle");
    setDelegate(null);
  }, []);

  const ensureInitialized = useCallback(async (): Promise<HandLandmarker | null> => {
    if (landmarkerRef.current) {
      return landmarkerRef.current;
    }
    if (initPromiseRef.current) {
      return initPromiseRef.current;
    }

    setStatus("loading");
    setErrorMessage(null);

    const promise = createHandLandmarker()
      .then((instance) => {
        landmarkerRef.current = instance.landmarker;
        setDelegate(instance.delegate);
        setStatus("ready");
        initPromiseRef.current = null;
        return instance.landmarker;
      })
      .catch((error) => {
        initPromiseRef.current = null;
        setStatus("error");
        setDelegate(null);
        setErrorMessage(
          error instanceof Error
            ? `Failed to initialize MediaPipe Hand Landmarker: ${error.message}`
            : "Failed to initialize MediaPipe Hand Landmarker."
        );
        return null;
      });

    initPromiseRef.current = promise;
    return promise;
  }, []);

  useEffect(() => {
    return () => {
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, []);

  return {
    landmarkerRef,
    status,
    delegate,
    errorMessage,
    ensureInitialized,
    closeLandmarker,
  };
}
