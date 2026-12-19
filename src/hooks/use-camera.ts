"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CameraStatus } from "@/lib/types";

const subscribeNoop = () => () => {};
const getCameraSupportSnapshot = () =>
  typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
const getCameraSupportServerSnapshot = () => true;

function formatCameraError(error: unknown): {
  status: CameraStatus;
  message: string;
} {
  if (error instanceof DOMException) {
    if (
      error.name === "NotAllowedError" ||
      error.name === "PermissionDeniedError"
    ) {
      return {
        status: "permission_denied",
        message:
          "Camera permission was denied. Allow camera access in your browser settings (requires HTTPS in production) and try again.",
      };
    }
    if (
      error.name === "NotFoundError" ||
      error.name === "DevicesNotFoundError"
    ) {
      return {
        status: "error",
        message: "No camera device was detected on this machine.",
      };
    }
    if (
      error.name === "NotReadableError" ||
      error.name === "TrackStartError"
    ) {
      return {
        status: "error",
        message:
          "Camera is currently in use by another application or browser tab.",
      };
    }
    if (error.name === "OverconstrainedError") {
      return {
        status: "error",
        message: "Camera does not meet the requested video constraints.",
      };
    }
  }

  return {
    status: "error",
    message:
      error instanceof Error
        ? `Could not start camera: ${error.message}`
        : "Could not start camera due to an unexpected error.",
  };
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startingRef = useRef(false);

  const isSupported = useSyncExternalStore(
    subscribeNoop,
    getCameraSupportSnapshot,
    getCameraSupportServerSnapshot
  );
  const [rawStatus, setStatus] = useState<CameraStatus>("off");
  const [rawErrorMessage, setErrorMessage] = useState<string | null>(null);

  const status: CameraStatus = isSupported ? rawStatus : "unsupported";
  const errorMessage = isSupported
    ? rawErrorMessage
    : "This browser does not expose camera access (navigator.mediaDevices.getUserMedia). Use a modern browser over HTTPS or localhost.";

  const stopCamera = useCallback(() => {
    startingRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStatus((prev) => (prev === "unsupported" ? "unsupported" : "off"));
  }, []);

  const startCamera = useCallback(async (): Promise<MediaStream | null> => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setStatus("unsupported");
      setErrorMessage(
        "Camera access is unavailable in this browser environment."
      );
      return null;
    }

    // Prevent multiple concurrent camera streams or duplicate start requests.
    if (startingRef.current || streamRef.current) {
      return streamRef.current;
    }

    startingRef.current = true;
    setStatus("starting");
    setErrorMessage(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });

      // If stopCamera was called while awaiting permission, release immediately.
      if (!startingRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return null;
      }

      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      setStatus("active");
      startingRef.current = false;
      return stream;
    } catch (error) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      startingRef.current = false;
      const formatted = formatCameraError(error);
      setStatus(formatted.status);
      setErrorMessage(formatted.message);
      return null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  return {
    videoRef,
    streamRef,
    status,
    errorMessage,
    startCamera,
    stopCamera,
    setErrorMessage,
  };
}
