import type { RecognitionMode } from "./types";

/**
 * MediaPipe 21-point hand skeleton connections matching the original Colab implementation.
 */
export const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [0, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [0, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [5, 9],
  [9, 13],
  [13, 17],
];

export const HAND_LANDMARK_COUNT = 21;
export const LETTERS_FEATURE_COUNT = 63;
export const WORDS_FEATURE_COUNT = 126;
export const MAX_HANDS = 2;

export const MODE_INTERVAL_MS: Record<RecognitionMode, number> = {
  letters: 400,
  words: 220,
};

export const MEDIAPIPE_MODEL_URL =
  process.env.NEXT_PUBLIC_MEDIAPIPE_MODEL_URL ||
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export const MEDIAPIPE_MIN_HAND_DETECTION_CONFIDENCE = 0.5;
export const MEDIAPIPE_MIN_HAND_PRESENCE_CONFIDENCE = 0.5;
export const MEDIAPIPE_MIN_TRACKING_CONFIDENCE = 0.5;
