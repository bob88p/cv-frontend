"use client";

import {
  AlertTriangle,
  Ban,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Hand,
  ServerOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { PredictionState } from "@/lib/types";
import { cn } from "@/lib/utils";

interface PredictionCardProps {
  prediction: PredictionState;
}

function getPredictionStatusMeta(status: PredictionState["status"]) {
  switch (status) {
    case "connected":
      return {
        label: "Prediction Active",
        variant: "success" as const,
        icon: CheckCircle2,
      };
    case "collecting":
      return {
        label: "Collecting Frames",
        variant: "default" as const,
        icon: Clock,
      };
    case "waiting_for_hand":
      return {
        label: "Waiting for Hand",
        variant: "secondary" as const,
        icon: Hand,
      };
    case "not_connected":
      return {
        label: "AI Backend Not Connected",
        variant: "warning" as const,
        icon: ServerOff,
      };
    case "model_unavailable":
      return {
        label: "Model Unavailable",
        variant: "destructive" as const,
        icon: Ban,
      };
    case "error":
      return {
        label: "Inference Error",
        variant: "destructive" as const,
        icon: AlertTriangle,
      };
    default:
      return {
        label: "Ready",
        variant: "secondary" as const,
        icon: BrainCircuit,
      };
  }
}

export function PredictionCard({ prediction }: PredictionCardProps) {
  const statusMeta = getPredictionStatusMeta(prediction.status);
  const StatusIcon = statusMeta.icon;

  const isCollecting =
    prediction.mode === "words" &&
    prediction.status === "collecting" &&
    prediction.frames !== null &&
    prediction.totalFrames !== null &&
    prediction.totalFrames > 0;

  const collectionPercent = isCollecting
    ? Math.min(
        100,
        Math.round(
          ((prediction.frames || 0) / (prediction.totalFrames || 1)) * 100
        )
      )
    : 0;

  const confidencePercent =
    prediction.confidence !== null
      ? Math.max(0, Math.min(100, prediction.confidence * 100))
      : null;

  return (
    <Card className="border-blue-500/30 bg-[#0b152a] shadow-md">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3.5">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-white">
            <BrainCircuit className="h-4 w-4 text-cyan-400" />
            Prediction Output
          </CardTitle>
          <CardDescription>
            {prediction.mode === "letters"
              ? "MLP Letter Classifier"
              : "LSTM Word Sequence Classifier"}
          </CardDescription>
        </div>

        <Badge variant={statusMeta.variant}>
          <StatusIcon className="h-3 w-3" />
          {statusMeta.label}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {/* Main Arabic & English display */}
        <div
          className={cn(
            "flex min-h-[140px] flex-col items-center justify-center rounded-xl border px-4 py-5 text-center transition-colors",
            prediction.status === "connected" && prediction.labelAr
              ? "border-cyan-500/40 bg-gradient-to-b from-blue-950/60 to-slate-950/70"
              : "border-slate-800 bg-slate-950/60"
          )}
        >
          {isCollecting ? (
            <div className="w-full max-w-xs space-y-3">
              <div className="font-mono text-3xl font-bold text-cyan-300">
                {prediction.frames} / {prediction.totalFrames}
              </div>
              <Progress value={collectionPercent} aria-label="Frame collection progress" />
              <p className="text-xs text-slate-300">{prediction.message}</p>
            </div>
          ) : prediction.status === "not_connected" ? (
            <div className="max-w-sm space-y-2">
              <ServerOff className="mx-auto h-7 w-7 text-amber-400" />
              <p className="text-sm font-semibold text-amber-200">
                AI Backend Not Connected
              </p>
              <p className="text-xs leading-relaxed text-slate-400">
                Live predictions require the Python inference backend. Browser
                camera and MediaPipe landmark detection remain fully active.
              </p>
            </div>
          ) : (
            <>
              <div
                dir="rtl"
                lang="ar"
                className="font-arabic text-5xl font-extrabold tracking-normal text-white sm:text-6xl"
              >
                {prediction.labelAr || "—"}
              </div>
              <p className="mt-2.5 text-sm font-medium text-cyan-200">
                {prediction.labelEn || prediction.message}
              </p>
              {confidencePercent !== null && (
                <div className="mt-3 w-full max-w-xs space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Confidence</span>
                    <span className="font-mono font-semibold text-cyan-300">
                      {confidencePercent.toFixed(1)}%
                    </span>
                  </div>
                  <Progress
                    value={confidencePercent}
                    aria-label="Prediction confidence"
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Top 3 predictions */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Top 3 Predictions</span>
            <span className="font-mono text-[11px] text-slate-500">
              Softmax scores
            </span>
          </div>

          {prediction.top.length > 0 ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {prediction.top.slice(0, 3).map((item, idx) => (
                <div
                  key={`${item.ar}-${idx}`}
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-3 py-2",
                    idx === 0
                      ? "border-cyan-500/40 bg-cyan-500/10"
                      : "border-slate-800 bg-slate-900/60"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs text-slate-400">
                      #{idx + 1}
                    </span>
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic truncate text-lg font-bold text-white"
                    >
                      {item.ar}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-cyan-300">
                    {(item.score * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-800 bg-slate-950/40 px-3 py-2.5 text-center text-xs text-slate-500">
              {prediction.status === "not_connected"
                ? "Top predictions will appear once the Python backend is connected."
                : "No ranked predictions yet."}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
