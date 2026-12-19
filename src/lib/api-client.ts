import type {
  BackendHealthResult,
  ModelAvailability,
  PredictRequest,
  PredictResponse,
} from "./types";

const HEALTH_TIMEOUT_MS = 4000;
const PREDICT_TIMEOUT_MS = 8000;

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
}

export function isBackendConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}

function createTimeoutSignal(
  timeoutMs: number,
  externalSignal?: AbortSignal
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("Request timed out")), timeoutMs);

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", onExternalAbort);
    },
  };
}

function parseModelAvailability(data: Record<string, unknown>): ModelAvailability {
  const modelsObj =
    typeof data.models === "object" && data.models !== null
      ? (data.models as Record<string, unknown>)
      : null;

  const letters =
    typeof modelsObj?.letters === "boolean"
      ? modelsObj.letters
      : typeof data.letters_available === "boolean"
        ? data.letters_available
        : null;

  const words =
    typeof modelsObj?.words === "boolean"
      ? modelsObj.words
      : typeof data.words_available === "boolean"
        ? data.words_available
        : null;

  return { letters, words };
}

export async function checkBackendHealth(
  externalSignal?: AbortSignal
): Promise<BackendHealthResult> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return {
      state: "not_configured",
      message:
        "AI Backend Not Connected. Set NEXT_PUBLIC_API_URL to enable live Python inference.",
      models: { letters: null, words: null },
    };
  }

  const { signal, cleanup } = createTimeoutSignal(HEALTH_TIMEOUT_MS, externalSignal);

  try {
    const response = await fetch(`${baseUrl}/health`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      signal,
    });

    if (response.status === 404) {
      return {
        state: "connected",
        message: "Backend URL configured (/health not implemented; ready for /predict).",
        models: { letters: null, words: null },
      };
    }

    if (!response.ok) {
      return {
        state: "error",
        message: `Backend health check returned HTTP ${response.status}.`,
        models: { letters: null, words: null },
      };
    }

    const data = (await response.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const models = parseModelAvailability(data);

    return {
      state: "connected",
      message:
        typeof data.message === "string" && data.message
          ? data.message
          : "Python inference backend connected.",
      models,
    };
  } catch (error) {
    if (externalSignal?.aborted) {
      throw error;
    }
    return {
      state: "unreachable",
      message:
        error instanceof Error
          ? `Cannot reach inference backend: ${error.message}`
          : "Cannot reach inference backend.",
      models: { letters: null, words: null },
    };
  } finally {
    cleanup();
  }
}

export interface PredictCallResult {
  response: PredictResponse | null;
  notConfigured?: boolean;
  networkError?: boolean;
  errorMessage?: string;
}

export async function predictSign(
  payload: PredictRequest,
  externalSignal?: AbortSignal
): Promise<PredictCallResult> {
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return {
      response: null,
      notConfigured: true,
      errorMessage:
        "AI Backend Not Connected. Live predictions require the Python inference backend.",
    };
  }

  const { signal, cleanup } = createTimeoutSignal(
    PREDICT_TIMEOUT_MS,
    externalSignal
  );

  try {
    const response = await fetch(`${baseUrl}/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify(payload),
      signal,
    });

    const data = (await response.json().catch(() => null)) as
      | PredictResponse
      | null;

    if (!response.ok) {
      return {
        response: data,
        errorMessage:
          data?.message || `Inference request failed with HTTP ${response.status}.`,
      };
    }

    if (!data) {
      return {
        response: null,
        errorMessage: "Backend returned an empty or invalid JSON response.",
      };
    }

    return { response: data };
  } catch (error) {
    if (externalSignal?.aborted) {
      return { response: null };
    }
    return {
      response: null,
      networkError: true,
      errorMessage:
        error instanceof Error
          ? `Backend connection error: ${error.message}`
          : "Backend connection error.",
    };
  } finally {
    cleanup();
  }
}

export async function resetBackendSequence(): Promise<void> {
  if (!isBackendConfigured()) return;
  await predictSign({ mode: "reset", features: [] }).catch(() => undefined);
}
