# Arabic Sign Language Recognition — Next.js Frontend

Real-time **Arabic Sign Language (ArSL) Recognition** web application built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, and in-browser MediaPipe Hand Landmarker (`@mediapipe/tasks-vision`).

Designed for Vercel deployment as a modern university demo, this frontend replaces the original Google Colab notebook interface (`google.colab.kernel.invokeFunction`) with a decoupled REST API adapter ready to connect to your Python FastAPI inference backend.

---

## 1. Project Overview

The application captures live webcam video in the browser, extracts 21-point 3D hand landmarks for up to 2 hands using MediaPipe, draws a mirrored skeleton overlay, builds the exact feature vectors expected by the trained models, and sends them to a Python inference backend:

- **Letters Recognition (MLP):** Extracts 63 raw `(x, y, z)` features from one detected hand (`21 × 3`) and sends them every `400 ms` (the Python backend applies `normalize_landmarks`).
- **Words Recognition (LSTM):** Sorts up to 2 detected hands left-to-right by wrist `x` coordinate, centers each hand around the wrist (`landmark[0]`), scales by palm size (`distance(landmark[0], landmark[9]) + 1e-6`), pads to `126` features (`2 × 63`), and streams frames every `220 ms` for sequence classification.

When no Python backend is configured or reachable, webcam capture and MediaPipe landmark visualization continue working locally in the browser while the UI clearly reports **AI Backend Not Connected** without fabricating predictions.

---

## 2. Technologies Used

- **Next.js (App Router)** & **React**
- **TypeScript**
- **Tailwind CSS** & **shadcn/ui** (Radix UI primitives + `class-variance-authority`)
- **Lucide React** icons
- **@mediapipe/tasks-vision** (in-browser `HandLandmarker` with GPU delegate & automatic CPU fallback)

---

## 3. Installation Instructions

```bash
npm install
```

> **Note on MediaPipe WASM:** By default, the app attempts to load MediaPipe WASM assets from `/wasm` (served from `public/wasm/` if copied during setup) and automatically falls back to the official jsDelivr `@mediapipe/tasks-vision/wasm` CDN if local assets are not present.

---

## 4. Local Development Instructions

1. Copy the example environment file:

   ```bash
   cp .env.example .env.local
   ```

2. Optionally set `NEXT_PUBLIC_API_URL` in `.env.local` if your Python FastAPI backend is running. Leave it blank to test webcam + MediaPipe hand detection standalone.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000` in Chrome/Edge/Firefox and click **Start Camera**.

---

## 5. Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Optional (required for live ML predictions) | Base URL of your Python FastAPI inference server (no trailing slash), e.g. `https://your-backend.example.com`. |
| `NEXT_PUBLIC_MEDIAPIPE_MODEL_URL` | Optional | Custom URL for `hand_landmarker.task`. Defaults to Google's official float16 `hand_landmarker.task`. |
| `NEXT_PUBLIC_MEDIAPIPE_WASM_URL` | Optional | Custom base URL for MediaPipe WASM files. Defaults to `/wasm` with jsDelivr fallback. |

---

## 6. Vercel Deployment Instructions

1. Push this `frontend` directory (or repository) to GitHub, GitLab, or Bitbucket.
2. Import the project in **Vercel**.
   - If the Next.js app lives in a subfolder (e.g., `frontend`), set **Root Directory** to `frontend`.
3. Add environment variables in **Vercel Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_API_URL` = your deployed Python backend HTTPS URL (optional for landmark-only demo).
4. Deploy. Vercel serves the site over **HTTPS**, which is required by browsers for `navigator.mediaDevices.getUserMedia()` webcam access.

---

## 7. Python Backend Integration Instructions

Your Python FastAPI backend should enable CORS for your Vercel domain (and `http://localhost:3000` for local dev) and expose `POST /predict` (plus an optional `GET /health`).

### Expected Request (`POST /predict`)

**Letters or Words inference:**

```json
{
  "mode": "letters",
  "features": [0.1, 0.2, 0.3]
}
```

- `mode === "letters"`: `features` has length `63`.
- `mode === "words"`: `features` has length `126`.
- `mode === "reset"`: `features` is `[]` (sent when stopping camera or switching modes to clear the LSTM frame buffer).

### Expected Responses

**Successful Prediction (`letters` or `words`):**

```json
{
  "ok": true,
  "found": true,
  "predicted": true,
  "mode": "letters",
  "label_ar": "أ",
  "label_en": "Alif",
  "confidence": 0.95,
  "top": [
    { "ar": "أ", "score": 0.95 },
    { "ar": "ب", "score": 0.03 },
    { "ar": "ت", "score": 0.01 }
  ]
}
```

**Word Frame Collection in Progress (`mode: "words"`):**

```json
{
  "ok": true,
  "found": true,
  "predicted": false,
  "mode": "words",
  "frames": 12,
  "total_frames": 30,
  "message": "Collecting frames…"
}
```

**No Hand Detected / Model Unavailable / Error:**

```json
{
  "ok": true,
  "found": false,
  "predicted": false,
  "message": "No hand detected."
}
```

```json
{
  "ok": false,
  "model_available": false,
  "message": "Words (LSTM) model is not loaded."
}
```

**Optional Health Endpoint (`GET /health`):**

```json
{
  "ok": true,
  "models": {
    "letters": true,
    "words": true
  }
}
```

---

## 8. Current Limitations

- **External ML Backend Required for Predictions:** Vercel serverless functions are not suitable for running heavy TensorFlow/Keras LSTM & MLP inference directly in this frontend repo; live classification requires deploying the Python backend separately and setting `NEXT_PUBLIC_API_URL`.
- **HTTPS Required for Webcam:** Browsers block `getUserMedia` on non-HTTPS origins (except `localhost`).
- **Lighting & Framing:** MediaPipe Hand Landmarker accuracy depends on adequate lighting and keeping hands clearly inside the camera frame.
- **Word Sequence State:** Because the LSTM model buffers sequential frames across requests, a single stateful backend worker (or session-scoped buffer) is expected during live demo use.
