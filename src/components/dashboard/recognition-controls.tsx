"use client";

import {
  AlertCircle,
  Ban,
  Layers,
  RefreshCw,
  ServerOff,
  Sparkles,
  Type,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type {
  BackendHealthResult,
  ModelAvailability,
  RecognitionMode,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface RecognitionControlsProps {
  mode: RecognitionMode;
  onModeChange: (mode: RecognitionMode) => void;
  modelAvailability: ModelAvailability;
  backendHealth: BackendHealthResult;
  backendConfigured: boolean;
  onRecheckBackend: () => void;
}

const MODES: Array<{
  id: RecognitionMode;
  title: string;
  modelName: string;
  featuresLabel: string;
  description: string;
  icon: typeof Type;
}> = [
  {
    id: "letters",
    title: "Letters Recognition",
    modelName: "MLP",
    featuresLabel: "63 features · 1 hand",
    description:
      "Classifies static Arabic alphabet hand signs from 21 (x, y, z) landmarks.",
    icon: Type,
  },
  {
    id: "words",
    title: "Words Recognition",
    modelName: "LSTM",
    featuresLabel: "126 features · up to 2 hands",
    description:
      "Collects normalized sequential frames across 1–2 hands to classify dynamic words.",
    icon: Layers,
  },
];

export function RecognitionControls({
  mode,
  onModeChange,
  modelAvailability,
  backendHealth,
  backendConfigured,
  onRecheckBackend,
}: RecognitionControlsProps) {
  const activeUnavailable = modelAvailability[mode] === false;

  return (
    <Card className="border-slate-800 bg-[#0b1222]">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            Recognition Mode
          </CardTitle>
          <Badge variant="secondary" className="font-mono text-[11px]">
            {mode === "letters" ? "400ms interval" : "220ms sequence"}
          </Badge>
        </div>
        <CardDescription>
          Switch between single-frame Arabic letter classification and sequential
          word recognition.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3.5">
        <div
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          role="radiogroup"
          aria-label="Recognition mode selector"
        >
          {MODES.map((item) => {
            const Icon = item.icon;
            const isSelected = mode === item.id;
            const isUnavailable = modelAvailability[item.id] === false;

            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onModeChange(item.id)}
                className={cn(
                  "flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
                  isSelected
                    ? "border-cyan-500/60 bg-cyan-500/10 shadow-sm"
                    : "border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900/80"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white sm:text-sm">
                    <Icon
                      className={cn(
                        "h-4 w-4",
                        isSelected ? "text-cyan-400" : "text-slate-400"
                      )}
                    />
                    {item.title}
                  </span>
                  {isUnavailable ? (
                    <Badge variant="destructive" className="text-[10px]">
                      <Ban className="h-2.5 w-2.5" />
                      Unavailable
                    </Badge>
                  ) : (
                    <Badge
                      variant={isSelected ? "default" : "secondary"}
                      className="text-[10px]"
                    >
                      {item.modelName}
                    </Badge>
                  )}
                </div>

                <p className="text-[11px] leading-relaxed text-slate-400">
                  {item.description}
                </p>

                <span className="font-mono text-[10px] text-cyan-300/80">
                  {item.featuresLabel}
                </span>
              </button>
            );
          })}
        </div>

        {activeUnavailable && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>
              {mode === "words" ? "Words (LSTM)" : "Letters (MLP)"} Model
              Unavailable
            </AlertTitle>
            <AlertDescription>
              The connected backend reported that the trained{" "}
              {mode === "words" ? "LSTM words" : "MLP letters"} model is not
              loaded. No simulated predictions will be generated.
            </AlertDescription>
          </Alert>
        )}

        {(!backendConfigured ||
          backendHealth.state === "unreachable" ||
          backendHealth.state === "error") && (
          <Alert variant="warning">
            <ServerOff className="h-4 w-4" />
            <AlertTitle>AI Backend Not Connected</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>
                {!backendConfigured
                  ? "Webcam capture and MediaPipe landmark detection run directly in your browser, but live sign classification requires the Python FastAPI backend (NEXT_PUBLIC_API_URL)."
                  : backendHealth.message}
              </p>
              {backendConfigured && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRecheckBackend}
                  disabled={backendHealth.state === "checking"}
                  className="mt-1 h-7 border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
                >
                  <RefreshCw
                    className={cn(
                      "h-3 w-3",
                      backendHealth.state === "checking" && "animate-spin"
                    )}
                  />
                  Retry Backend Check
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
