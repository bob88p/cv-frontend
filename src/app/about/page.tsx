import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Camera,
  Cpu,
  Hand,
  HeartHandshake,
  Layers,
  ScanLine,
  Sparkles,
  Type,
} from "lucide-react";
import { Header } from "@/components/dashboard/header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const PIPELINE_STAGES = [
  {
    step: "01",
    title: "Webcam",
    subtitle: "Browser Video Capture",
    description:
      "The browser requests camera permission via WebRTC (getUserMedia) and streams mirrored video frames directly in memory without recording or uploading video.",
    icon: Camera,
  },
  {
    step: "02",
    title: "MediaPipe",
    subtitle: "In-Browser Vision Engine",
    description:
      "MediaPipe Tasks Vision runs locally in WebAssembly/WebGL (GPU with automatic CPU fallback) to locate up to two hands per video frame in real time.",
    icon: Cpu,
  },
  {
    step: "03",
    title: "Hand Landmarks",
    subtitle: "21 Keypoints per Hand",
    description:
      "For each detected hand, MediaPipe outputs 21 3D anatomical coordinates (wrist, knuckles, finger joints, and fingertips) and renders the skeleton overlay.",
    icon: Hand,
  },
  {
    step: "04",
    title: "Feature Extraction",
    subtitle: "63 or 126 Numeric Features",
    description:
      "Letters mode extracts 63 (x, y, z) coordinates from one hand; Words mode orders up to two hands left-to-right and normalizes each hand around the wrist into 126 features.",
    icon: ScanLine,
  },
  {
    step: "05",
    title: "ML Model",
    subtitle: "MLP & LSTM Inference",
    description:
      "Feature vectors are sent over HTTPS JSON to the Python FastAPI backend, where the trained MLP (letters) or LSTM (word sequences) computes class probabilities.",
    icon: Layers,
  },
  {
    step: "06",
    title: "Arabic Prediction",
    subtitle: "Bilingual Output & Confidence",
    description:
      "The dashboard displays the predicted Arabic character or word, its English label, confidence percentage, and top 3 ranked predictions.",
    icon: Sparkles,
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#060b16] text-slate-100">
      <Header />

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        {/* Intro Hero */}
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-[#0b1222] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge variant="default">University AI &amp; Computer Vision Demo</Badge>
            <Button asChild variant="outline" size="sm">
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                Back to Live Camera
              </Link>
            </Button>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            About Arabic Sign Language Recognition
          </h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
            This project translates Arabic Sign Language (ArSL) hand gestures
            into readable Arabic and English text in real time using a standard
            webcam. By extracting lightweight geometric hand landmarks in the
            browser and classifying them with dedicated neural networks, the
            system demonstrates practical, accessible AI communication tools
            without specialized depth hardware.
          </p>
        </section>

        {/* Core Concepts */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card className="border-slate-800 bg-[#0b1222]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-white">
                <HeartHandshake className="h-4 w-4 text-cyan-400" />
                Why This Project Matters
              </CardTitle>
              <CardDescription>
                Bridging everyday communication gaps with accessible AI
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm leading-relaxed text-slate-300">
              <p>
                Arabic Sign Language is the primary language for millions of Deaf
                and hard-of-hearing individuals across the Arab world, yet most
                digital tools and public spaces lack automated sign-to-text
                support.
              </p>
              <p>
                Running hand tracking directly in a web browser lowers the
                barrier to entry: anyone with a laptop or phone camera can test
                real-time Arabic letter and word recognition without installing
                desktop software.
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-[#0b1222]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-white">
                <Hand className="h-4 w-4 text-cyan-400" />
                How MediaPipe Extracts Landmarks
              </CardTitle>
              <CardDescription>
                21 anatomical 3D points per hand at real-time frame rates
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm leading-relaxed text-slate-300">
              <p>
                Instead of sending raw camera images over the network, MediaPipe
                Hand Landmarker locates up to two hands inside each video frame
                and predicts 21 structured 3D coordinates{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-cyan-300">
                  (x, y, z)
                </code>{" "}
                per hand.
              </p>
              <p>
                This reduces an entire video frame to just 63 or 126 compact
                numbers, preserving privacy, lowering bandwidth, and keeping the
                models resilient to lighting and background changes.
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-[#0b1222]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-white">
                <Type className="h-4 w-4 text-cyan-400" />
                How MLP Recognizes Letters
              </CardTitle>
              <CardDescription>
                Single-frame classification over 63 geometric features
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm leading-relaxed text-slate-300">
              <p>
                Arabic alphabet signs are primarily static hand postures. For
                each captured frame, 21 landmarks from a single hand produce a
                63-dimensional vector{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-cyan-300">
                  (21 × 3)
                </code>
                .
              </p>
              <p>
                The Python backend normalizes these coordinates using the
                training pipeline&apos;s{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-cyan-300">
                  normalize_landmarks
                </code>{" "}
                function and passes them through a Multi-Layer Perceptron (MLP)
                to output softmax probabilities across Arabic letters.
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-800 bg-[#0b1222]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-white">
                <Brain className="h-4 w-4 text-cyan-400" />
                How LSTM Recognizes Word Sequences
              </CardTitle>
              <CardDescription>
                Temporal sequence modeling over 126 normalized features
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm leading-relaxed text-slate-300">
              <p>
                Sign language words involve motion across time and often use
                both hands. Up to two detected hands are sorted by wrist
                position, centered at the wrist landmark (index 0), and scaled
                by palm size (distance to landmark 9) to form 126 features per
                frame.
              </p>
              <p>
                The backend buffers incoming frames into a fixed-length temporal
                sequence and feeds the sequence into a Long Short-Term Memory
                (LSTM) network to classify dynamic Arabic sign words.
              </p>
            </CardContent>
          </Card>
        </section>

        {/* How It Works Pipeline Section */}
        <section id="how-it-works" className="scroll-mt-24 space-y-5">
          <div className="space-y-1.5">
            <Badge variant="secondary">System Architecture</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              How It Works
            </h2>
            <p className="max-w-2xl text-sm text-slate-400">
              Follow the six-stage pipeline from live webcam frames to bilingual
              Arabic &amp; English predictions.
            </p>
          </div>

          {/* Pipeline flow bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-[#0b1222] p-4">
            {PIPELINE_STAGES.map((stage, idx) => (
              <div key={stage.step} className="flex items-center gap-2">
                <span className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200">
                  {stage.title}
                </span>
                {idx < PIPELINE_STAGES.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-slate-500" />
                )}
              </div>
            ))}
          </div>

          {/* Detailed stage cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PIPELINE_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <Card
                  key={stage.step}
                  className="border-slate-800 bg-[#0b1222]"
                >
                  <CardHeader className="pb-2">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-400">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        STEP {stage.step}
                      </span>
                    </div>
                    <CardTitle className="text-base text-white">
                      {stage.title}
                    </CardTitle>
                    <CardDescription>{stage.subtitle}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs leading-relaxed text-slate-300">
                      {stage.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-500/30 bg-[#0b152a] p-6">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-white">
              Ready to test real-time hand landmark detection?
            </h3>
            <p className="text-xs text-slate-300">
              Launch the webcam dashboard to inspect live 21-point hand tracking
              and connect your Python inference server.
            </p>
          </div>
          <Button asChild>
            <Link href="/">
              <Camera className="h-4 w-4" />
              Open Live Dashboard
            </Link>
          </Button>
        </section>
      </main>
    </div>
  );
}
