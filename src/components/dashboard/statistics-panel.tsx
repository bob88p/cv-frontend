"use client";

import {
  Activity,
  Camera,
  Cpu,
  Gauge,
  Hand,
  ScanLine,
  Sliders,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  CameraStatus,
  InferenceStatus,
  RecognitionMode,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface StatisticsPanelProps {
  cameraStatus: CameraStatus;
  detectedHands: number;
  landmarkCount: number;
  featureCount: number;
  fps: number;
  mode: RecognitionMode;
  inferenceStatus: InferenceStatus;
}

function formatCameraStatus(status: CameraStatus): {
  label: string;
  tone: string;
} {
  switch (status) {
    case "active":
      return { label: "On (Active)", tone: "text-emerald-400" };
    case "starting":
      return { label: "Starting…", tone: "text-cyan-400" };
    case "permission_denied":
      return { label: "Permission Denied", tone: "text-amber-400" };
    case "unsupported":
      return { label: "Unsupported", tone: "text-red-400" };
    case "error":
      return { label: "Error", tone: "text-red-400" };
    default:
      return { label: "Off", tone: "text-slate-300" };
  }
}

function formatInferenceStatus(status: InferenceStatus): {
  label: string;
  tone: string;
} {
  switch (status) {
    case "connected":
      return { label: "Connected", tone: "text-emerald-400" };
    case "collecting":
      return { label: "Collecting Frames", tone: "text-cyan-400" };
    case "waiting_for_hand":
      return { label: "Waiting for Hand", tone: "text-slate-300" };
    case "not_connected":
      return { label: "Backend Not Connected", tone: "text-amber-400" };
    case "model_unavailable":
      return { label: "Model Unavailable", tone: "text-red-400" };
    case "error":
      return { label: "Inference Error", tone: "text-red-400" };
    default:
      return { label: "Waiting", tone: "text-slate-300" };
  }
}

export function StatisticsPanel({
  cameraStatus,
  detectedHands,
  landmarkCount,
  featureCount,
  fps,
  mode,
  inferenceStatus,
}: StatisticsPanelProps) {
  const cam = formatCameraStatus(cameraStatus);
  const infer = formatInferenceStatus(inferenceStatus);

  const stats = [
    {
      label: "Camera Status",
      value: cam.label,
      tone: cam.tone,
      icon: Camera,
    },
    {
      label: "Detected Hands",
      value: detectedHands > 0 ? `${detectedHands} / 2` : "0",
      tone: detectedHands > 0 ? "text-cyan-300" : "text-slate-300",
      icon: Hand,
    },
    {
      label: "Landmarks / Features",
      value:
        landmarkCount > 0 ? `${landmarkCount} / ${featureCount}` : "0 / 0",
      tone: landmarkCount > 0 ? "text-cyan-300" : "text-slate-300",
      icon: ScanLine,
    },
    {
      label: "Current FPS",
      value: `${fps} FPS`,
      tone: fps > 0 ? "text-emerald-400" : "text-slate-300",
      icon: Gauge,
    },
    {
      label: "Recognition Mode",
      value: mode === "letters" ? "Letters (MLP)" : "Words (LSTM)",
      tone: "text-blue-300",
      icon: Sliders,
    },
    {
      label: "Model Inference",
      value: infer.label,
      tone: infer.tone,
      icon: Cpu,
    },
  ];

  return (
    <Card className="border-slate-800 bg-[#0b1222]">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold text-white">
          <Activity className="h-4 w-4 text-cyan-400" />
          Live Pipeline Statistics
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-3"
              >
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <Icon className="h-3.5 w-3.5 text-slate-500" />
                  <span>{stat.label}</span>
                </div>
                <div
                  className={cn(
                    "truncate text-sm font-semibold tracking-tight",
                    stat.tone
                  )}
                >
                  {stat.value}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
