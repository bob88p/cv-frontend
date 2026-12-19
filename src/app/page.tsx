"use client";

import Link from "next/link";
import { ArrowRight, Camera, Cpu, Hand, Layers, ScanLine, Sparkles } from "lucide-react";
import { CameraView } from "@/components/dashboard/camera-view";
import { Header } from "@/components/dashboard/header";
import { PredictionCard } from "@/components/dashboard/prediction-card";
import { RecognitionControls } from "@/components/dashboard/recognition-controls";
import { StatisticsPanel } from "@/components/dashboard/statistics-panel";
import { useRecognition } from "@/hooks/use-recognition";

const PIPELINE_STEPS = [
  { label: "Webcam", icon: Camera },
  { label: "MediaPipe", icon: Cpu },
  { label: "Hand Landmarks", icon: Hand },
  { label: "Feature Extraction", icon: ScanLine },
  { label: "ML Model", icon: Layers },
  { label: "Arabic Prediction", icon: Sparkles },
];

export default function HomePage() {
  const {
    videoRef,
    canvasRef,
    cameraStatus,
    cameraError,
    landmarkerStatus,
    landmarkerError,
    delegate,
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
  } = useRecognition();

  return (
    <div className="min-h-screen bg-[#060b16] text-slate-100">
      <Header
        cameraStatus={cameraStatus}
        backendState={backendHealth.state}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left column: Camera & Live Landmark Overlay */}
          <div className="lg:col-span-7">
            <CameraView
              videoRef={videoRef}
              canvasRef={canvasRef}
              cameraStatus={cameraStatus}
              cameraError={cameraError}
              landmarkerStatus={landmarkerStatus}
              landmarkerError={landmarkerError}
              delegate={delegate}
              detectedHands={detectedHands}
              fps={fps}
              statusMessage={statusMessage}
              onStart={() => void startSession()}
              onStop={() => void stopSession()}
            />
          </div>

          {/* Right column: Mode Controls, Live Statistics & Prediction Output */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <PredictionCard prediction={prediction} />

            <RecognitionControls
              mode={mode}
              onModeChange={(nextMode) => void switchMode(nextMode)}
              modelAvailability={modelAvailability}
              backendHealth={backendHealth}
              backendConfigured={backendConfigured}
              onRecheckBackend={() => void recheckBackend()}
            />

            <StatisticsPanel
              cameraStatus={cameraStatus}
              detectedHands={detectedHands}
              landmarkCount={landmarkCount}
              featureCount={featureCount}
              fps={fps}
              mode={mode}
              inferenceStatus={prediction.status}
            />
          </div>
        </div>

        {/* Compact University Demo Pipeline Bar */}
        <section
          aria-label="Recognition pipeline overview"
          className="rounded-xl border border-slate-800/90 bg-[#0b1222] p-4 sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">
                End-to-End Recognition Pipeline
              </h2>
              <p className="text-xs text-slate-400">
                Real-time browser computer vision paired with Python MLP &amp;
                LSTM inference.
              </p>
            </div>
            <Link
              href="/about#how-it-works"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Explore full architecture
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PIPELINE_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="flex items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200">
                    <Icon className="h-3.5 w-3.5 text-cyan-400" />
                    <span>{step.label}</span>
                  </div>
                  {index < PIPELINE_STEPS.length - 1 && (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-600" />
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
