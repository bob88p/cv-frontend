export type RecognitionMode = "letters" | "words";

export type PredictRequestMode = RecognitionMode | "reset";

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface TopPrediction {
  ar: string;
  en?: string;
  score: number;
}

export interface PredictRequest {
  mode: PredictRequestMode;
  features: number[];
}

export interface PredictResponse {
  ok: boolean;
  found?: boolean;
  predicted?: boolean;
  mode?: PredictRequestMode;
  label_ar?: string;
  label_en?: string;
  confidence?: number;
  top?: TopPrediction[];
  frames?: number;
  total_frames?: number;
  model_available?: boolean;
  message?: string;
}

export interface ModelAvailability {
  letters: boolean | null;
  words: boolean | null;
}

export type BackendConnectionState =
  | "not_configured"
  | "checking"
  | "connected"
  | "unreachable"
  | "error";

export interface BackendHealthResult {
  state: BackendConnectionState;
  message: string;
  models: ModelAvailability;
}

export type CameraStatus =
  | "off"
  | "starting"
  | "active"
  | "permission_denied"
  | "unsupported"
  | "error";

export type LandmarkerStatus = "idle" | "loading" | "ready" | "error";

export type DelegateType = "GPU" | "CPU" | null;

export type InferenceStatus =
  | "idle"
  | "not_connected"
  | "waiting_for_hand"
  | "collecting"
  | "connected"
  | "model_unavailable"
  | "error";

export interface PredictionState {
  status: InferenceStatus;
  mode: RecognitionMode;
  labelAr: string | null;
  labelEn: string | null;
  confidence: number | null;
  top: TopPrediction[];
  frames: number | null;
  totalFrames: number | null;
  message: string;
  lastUpdatedAt: number | null;
}
