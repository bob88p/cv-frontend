"use client";

import type { RefObject } from "react";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Cpu,
  Hand,
  Loader2,
  ShieldAlert,
  Video,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CameraStatus, DelegateType, LandmarkerStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  cameraStatus: CameraStatus;
  cameraError: string | null;
  landmarkerStatus: LandmarkerStatus;
  landmarkerError: string | null;
  delegate: DelegateType;
  detectedHands: number;
  fps: number;
  statusMessage: string;
  onStart: () => void;
  onStop: () => void;
}

export function CameraView({
  videoRef,
  canvasRef,
  cameraStatus,
  cameraError,
  landmarkerStatus,
  landmarkerError,
  delegate,
  detectedHands,
  fps,
  statusMessage,
  onStart,
  onStop,
}: CameraViewProps) {
  const isStarting =
    cameraStatus === "starting" || landmarkerStatus === "loading";
  const isActive = cameraStatus === "active";
  const isUnsupported = cameraStatus === "unsupported";

  return (
    <Card className="overflow-hidden border-slate-800 bg-[#0b1222]">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-white">
            <Video className="h-4 w-4 text-cyan-400" />
            Live Webcam &amp; Landmark Overlay
          </CardTitle>
          <p className="text-xs text-slate-400">
            Mirrored browser capture with 21-point MediaPipe skeleton tracking
            (up to 2 hands).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            onClick={onStart}
            disabled={isActive || isStarting || isUnsupported}
            size="sm"
            aria-label="Start Camera"
          >
            {isStarting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
            {isStarting ? "Starting…" : "Start Camera"}
          </Button>

          <Button
            type="button"
            variant="destructive"
            onClick={onStop}
            disabled={!isActive && !isStarting}
            size="sm"
            aria-label="Stop Camera"
          >
            <CameraOff className="h-4 w-4" />
            Stop Camera
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-4 sm:p-5">
        {(cameraError || landmarkerError) && (
          <Alert
            variant={
              cameraStatus === "permission_denied" ? "warning" : "destructive"
            }
          >
            {cameraStatus === "permission_denied" ? (
              <ShieldAlert className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            <AlertTitle>
              {cameraStatus === "permission_denied"
                ? "Camera Permission Required"
                : landmarkerError
                  ? "MediaPipe Initialization Error"
                  : "Camera Error"}
            </AlertTitle>
            <AlertDescription>
              {landmarkerError || cameraError}
            </AlertDescription>
          </Alert>
        )}

        <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#030712]">
          {/* Mirrored video & canvas matching original Colab orientation */}
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            aria-label="Live webcam preview"
            className={cn(
              "absolute inset-0 h-full w-full -scale-x-100 object-contain transition-opacity duration-300",
              isActive ? "opacity-100" : "opacity-0"
            )}
          />
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-contain"
          />

          {/* Top-left / top-right HUD overlays when active */}
          {isActive && (
            <>
              <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
                <Badge
                  variant={detectedHands > 0 ? "success" : "secondary"}
                  className="bg-slate-950/80 backdrop-blur-sm"
                >
                  <Hand className="h-3 w-3" />
                  {detectedHands === 0
                    ? "No Hand Detected"
                    : detectedHands === 1
                      ? "1 Hand Detected"
                      : `${detectedHands} Hands Detected`}
                </Badge>

                {delegate && (
                  <Badge
                    variant="default"
                    className="bg-slate-950/80 backdrop-blur-sm"
                  >
                    <Cpu className="h-3 w-3" />
                    {delegate} Delegate
                  </Badge>
                )}
              </div>

              <div className="pointer-events-none absolute right-3 top-3">
                <Badge
                  variant="secondary"
                  className="bg-slate-950/80 font-mono backdrop-blur-sm"
                >
                  {fps} FPS
                </Badge>
              </div>
            </>
          )}

          {/* Idle / Loading overlay */}
          {!isActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/90 text-cyan-400">
                {isStarting ? (
                  <Loader2 className="h-7 w-7 animate-spin" />
                ) : (
                  <Camera className="h-7 w-7" />
                )}
              </div>
              <div className="max-w-sm space-y-1.5">
                <p className="text-sm font-semibold text-slate-100">
                  {isStarting
                    ? "Initializing MediaPipe & Camera…"
                    : isUnsupported
                      ? "Camera Unavailable in This Browser"
                      : "Camera Preview Inactive"}
                </p>
                <p className="text-xs leading-relaxed text-slate-400">
                  {isStarting
                    ? "Loading Hand Landmarker WASM & model weights and requesting webcam permission."
                    : "Click Start Camera above to begin real-time 21-point hand landmark detection."}
                </p>
              </div>
              {!isStarting && !isUnsupported && (
                <Button type="button" onClick={onStart} size="default">
                  <Camera className="h-4 w-4" />
                  Start Camera
                </Button>
              )}
            </div>
          )}
        </div>

        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/50 px-3.5 py-2.5 text-xs text-slate-300"
        >
          <span>{statusMessage}</span>
          <span className="font-mono text-[11px] text-slate-500">
            21 landmarks/hand · mirrored
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
