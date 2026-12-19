import {
  LETTERS_FEATURE_COUNT,
  MAX_HANDS,
  WORDS_FEATURE_COUNT,
} from "./constants";
import type { HandLandmark, RecognitionMode } from "./types";

/**
 * Normalize a single hand's 21 landmarks relative to the wrist (index 0)
 * and scaled by the Euclidean distance to the middle finger MCP (index 9).
 *
 * Preserves the exact preprocessing math used by the trained LSTM words model.
 */
export function normalizeHand(hand: HandLandmark[]): number[] {
  const points = hand.map((point) => [point.x, point.y, point.z]);
  const [ox, oy, oz] = points[0];

  for (const point of points) {
    point[0] -= ox;
    point[1] -= oy;
    point[2] -= oz;
  }

  const ref = points[9];
  const scale =
    Math.sqrt(ref[0] * ref[0] + ref[1] * ref[1] + ref[2] * ref[2]) + 1e-6;

  return points.flatMap((point) => [
    point[0] / scale,
    point[1] / scale,
    point[2] / scale,
  ]);
}

/**
 * Extract model-ready feature vectors from detected MediaPipe hand landmarks.
 *
 * - "letters" (MLP): 63 raw features [x, y, z] for the first detected hand
 *   (Python backend applies the notebook's `normalize_landmarks` function).
 * - "words" (LSTM): 126 normalized features for up to 2 hands sorted by wrist x-coordinate.
 */
export function extractFeatures(
  hands: HandLandmark[][],
  mode: RecognitionMode
): number[] {
  if (mode === "letters") {
    if (!hands.length) {
      return new Array<number>(LETTERS_FEATURE_COUNT).fill(0);
    }
    return hands[0].flatMap((point) => [point.x, point.y, point.z]);
  }

  const out = new Array<number>(WORDS_FEATURE_COUNT).fill(0);
  const ordered = [...hands]
    .sort((a, b) => a[0].x - b[0].x)
    .slice(0, MAX_HANDS);

  ordered.forEach((hand, index) => {
    const normalized = normalizeHand(hand);
    for (let j = 0; j < LETTERS_FEATURE_COUNT; j++) {
      out[index * LETTERS_FEATURE_COUNT + j] = normalized[j];
    }
  });

  return out;
}
