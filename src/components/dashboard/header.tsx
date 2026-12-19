"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BookOpen, Cpu, Hand, Home, Workflow } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BackendConnectionState, CameraStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface HeaderProps {
  cameraStatus?: CameraStatus;
  backendState?: BackendConnectionState;
}

function getStatusBadge(
  cameraStatus?: CameraStatus,
  backendState?: BackendConnectionState
) {
  if (cameraStatus === "active" && backendState === "connected") {
    return {
      label: "Live · AI Connected",
      variant: "success" as const,
      dotClass: "bg-emerald-400 animate-pulse",
    };
  }
  if (cameraStatus === "active") {
    return {
      label: "Camera Active · Vision Ready",
      variant: "default" as const,
      dotClass: "bg-cyan-400 animate-pulse",
    };
  }
  if (backendState === "connected") {
    return {
      label: "AI Backend Connected",
      variant: "success" as const,
      dotClass: "bg-emerald-400",
    };
  }
  if (backendState === "not_configured") {
    return {
      label: "Vision Ready · Backend Not Connected",
      variant: "warning" as const,
      dotClass: "bg-amber-400",
    };
  }
  if (backendState === "unreachable" || backendState === "error") {
    return {
      label: "Backend Unreachable",
      variant: "destructive" as const,
      dotClass: "bg-red-400",
    };
  }
  return {
    label: "Demo Ready",
    variant: "secondary" as const,
    dotClass: "bg-cyan-400",
  };
}

export function Header({ cameraStatus, backendState }: HeaderProps) {
  const pathname = usePathname();
  const status = getStatusBadge(cameraStatus, backendState);

  const navLinks = [
    { href: "/", label: "Home", icon: Home, active: pathname === "/" },
    {
      href: "/about",
      label: "About",
      icon: BookOpen,
      active: pathname === "/about",
    },
    {
      href: "/about#how-it-works",
      label: "How It Works",
      icon: Workflow,
      active: false,
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060b16]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3.5">
          <Link
            href="/"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 transition-colors hover:bg-cyan-500/20"
            aria-label="Arabic Sign Language Recognition Home"
          >
            <Hand className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                Arabic Sign Language Recognition
              </h1>
              <Badge variant="secondary" className="hidden sm:inline-flex">
                <Cpu className="h-3 w-3 text-cyan-400" />
                MediaPipe + MLP / LSTM
              </Badge>
            </div>
            <p className="text-xs text-slate-400">
              Real-Time AI-Powered Sign Detection
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Primary navigation" className="flex items-center gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                    item.active
                      ? "bg-slate-800 text-cyan-300 border border-slate-700"
                      : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Badge variant={status.variant} className="gap-2 py-1">
            <span className={cn("h-2 w-2 rounded-full", status.dotClass)} />
            <Activity className="h-3 w-3 opacity-75" />
            <span>{status.label}</span>
          </Badge>
        </div>
      </div>
    </header>
  );
}
