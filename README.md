# CV Scoreboard Extraction System

**Computer Vision Engineer Assessment — Round 1 | FOG Technologies**

A production-quality system that automatically detects, extracts, and structures scoreboard data from cricket/bowling video using Computer Vision and OCR.

---

## 1. Project Overview

Scoreboards in live cricket broadcasts contain real-time match data — runs, wickets, overs — that is visually rendered over the video feed. This system automates the extraction of that data using a multi-stage Computer Vision pipeline, making the information available as structured JSON and CSV output without any manual transcription.

---

## 2. Objective

> Extract scoreboard information automatically from `bowling_scoreboard.mp4` using Computer Vision, OCR, and temporal validation. Produce structured JSON and CSV output. Expose the pipeline via a REST API. Visualize results in a React dashboard.

---

## 3. Architecture

```
User Browser (React + Vite)
        |
        | REST API (Axios)
        v
Node.js + Express  (MVC Architecture)
        |
        | child_process.spawn()
        v
Python CV Pipeline
        |
   ┌────┴─────────────────┐
   v                      v
OpenCV              EasyOCR
   |                      |
Frame Sampling      Text Recognition
Scoreboard Detect   Post-Processing
Image Preprocess    Temporal Validation
        |
        v
  JSON / CSV / Annotated MP4
        |
        v
  Express REST API
        |
        v
  React Dashboard
```

---

## 4. Technology Stack

| Layer | Technology | Reason |
|---|---|---|
| Frontend | React 18 + Vite | Fast HMR, component model |
| Routing | React Router v6 | Multi-page SPA |
| HTTP Client | Axios | Clean promise-based API |
| Icons | Lucide React | Professional icon set |
| Backend | Node.js + Express | Lightweight REST API |
| File Upload | Multer | Multipart video upload |
| Job Management | In-memory Map | No DB required |
| CV Engine | Python + OpenCV | Industry-standard CV library |
| OCR | EasyOCR | Excellent accuracy on low-res text |
| Data | NumPy, Pandas | Array operations, CSV output |

---

## 5. Why No Database?

This project **does not require a database** because:

- The assessment focuses on **video-based Computer Vision processing**, not data persistence.
- Extracted results are generated as **JSON and CSV files** rather than stored in a database.
- Processing jobs are tracked in an **in-memory store** (JavaScript `Map`) on the backend, which is sufficient for the stateless nature of this pipeline.
- No user accounts, authentication, or CRUD operations are required.

---

## 6. Computer Vision Pipeline (8 Stages)

### Stage 1 — Video Loading
OpenCV opens the video and reads:
- Resolution (e.g., 1920x1080)
- FPS (e.g., 30)
- Duration (e.g., 42.5s)
- Total frame count

### Stage 2 — Frame Sampling
Instead of processing every frame (expensive), the pipeline samples **3 frames per second** (configurable via `FRAME_SAMPLE_RATE` in `main.py`). This balances speed vs. OCR accuracy.

### Stage 3 — Scoreboard Detection
A multi-strategy detector (see `scoreboard_detector.py`):
- **Strategy A**: ROI hint scoring — scores candidate regions by bright pixel density in known scoreboard positions (bottom-left, top-left, full-width strips)
- **Strategy B**: Edge + contour detection — finds wide, flat rectangular regions characteristic of overlay graphics
- **Calibration**: The first 10 frames are used to find a stable bounding box via median aggregation

### Stage 4 — Scoreboard Cropping
The detected bounding box `(x, y, w, h)` is used to crop the scoreboard region from each frame. Representative crops are saved to `output/extracted_frames/`.

### Stage 5 — Image Preprocessing
Three preprocessing variants are tried per crop:
1. **Adaptive threshold** — handles uneven lighting
2. **Otsu threshold** — global optimal threshold
3. **Inverted adaptive** — for white text on dark backgrounds

Each variant is upscaled (3x) and CLAHE-enhanced before thresholding.

### Stage 6 — OCR
**EasyOCR** processes all three preprocessed variants. The variant with the highest mean confidence is selected. EasyOCR returns bounding boxes, text strings, and per-detection confidence scores.

### Stage 7 — OCR Post-Processing
`data_parser.py` applies:
- **Character corrections** in numeric context: `O→0`, `I→1`, `S→5`, `B→8`, etc.
- **Regex pattern matching** for cricket fields:
  - Score: `\b(\d{1,3})\s*/\s*(\d{1,2})\b` → e.g., `145/4`
  - Overs: `\b(\d{1,3})[.,]([0-5])\b` → e.g., `18.2`
  - Run rate: `\b(\d{1,2}[.,]\d{2})\b`
- **Field validation**: balls must be 0–5, wickets 0–10

### Stage 8 — Temporal Validation
`temporal_validator.py` groups frames by consistent score reading and uses **weighted majority voting** to resolve the final value for each scoreboard state change. Confidence is boosted by agreement across multiple frames.

---

## 7. Installation

### Prerequisites
- **Node.js** v18+ — https://nodejs.org
- **Python** 3.9+ — https://python.org
- **pip** (included with Python)

### Step 1: Clone / Extract Project

```bash
cd scoreboard-cv-assessment
```

### Step 2: Install Node.js dependencies

```bash
# Backend
cd backend
npm install
cd ..

# Frontend
cd frontend
npm install
cd ..
```

### Step 3: Set up Python environment

```bash
cd python

# Create virtual environment (recommended)
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (Linux/macOS)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

> **Note**: EasyOCR will download language model files (~200MB) on first run. Ensure you have an internet connection.

### Step 4: Configure environment

```bash
cd backend
copy .env.example .env
```

Edit `.env` if needed:
```env
PORT=5000
PYTHON_PATH=python        # or full path: C:\Python312\python.exe
NODE_ENV=development
OUTPUT_DIR=../output
```

### Step 5: Place input video

Copy `bowling_scoreboard.mp4` into the `input/` directory:
```
scoreboard-cv-assessment/
└── input/
    └── bowling_scoreboard.mp4
```

---

## 8. Running the Project

Open **two terminals**:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Server starts on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# App opens on http://localhost:5173
```

Then open your browser at **http://localhost:5173**.

---

## 9. API Documentation

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/video/upload` | Upload video (multipart, field: `video`) |
| `POST` | `/api/video/process` | Start processing `{ jobId }` |
| `GET` | `/api/video/status/:jobId` | Get job status |
| `GET` | `/api/video/results/:jobId` | Get full extraction results |
| `GET` | `/api/video/download/:jobId/json` | Download JSON |
| `GET` | `/api/video/download/:jobId/csv` | Download CSV |
| `GET` | `/api/video/processed/:jobId` | Stream processed video |

### Sample Response — Results

```json
{
  "success": true,
  "processing_time_seconds": 38.4,
  "video": {
    "filename": "bowling_scoreboard.mp4",
    "duration": 42.5,
    "fps": 30,
    "width": 1920,
    "height": 1080,
    "total_frames": 1275,
    "codec": "avc1"
  },
  "detections": [
    {
      "timestamp": 12.5,
      "timestamp_end": 18.2,
      "score": "145/4",
      "overs": "18.1",
      "wickets": 4,
      "confidence": 0.94,
      "frame_count": 18
    },
    {
      "timestamp": 24.7,
      "timestamp_end": 30.1,
      "score": "146/4",
      "overs": "18.2",
      "wickets": 4,
      "confidence": 0.91,
      "frame_count": 16
    }
  ]
}
```

---

## 10. Output Files

After processing, the following are generated in `output/<jobId>/`:

| File | Description |
|---|---|
| `scoreboard_data.json` | Full structured results |
| `scoreboard_data.csv` | Tabular results |
| `detected_scoreboard.mp4` | Annotated video with detection overlay |
| `extracted_frames/` | Representative scoreboard crops |

---

## 11. Project Structure

```
scoreboard-cv-assessment/
├── frontend/               # React + Vite
│   └── src/
│       ├── components/     # Reusable UI components
│       ├── pages/          # Home and Results pages
│       ├── services/       # Axios API client
│       ├── styles/         # External CSS files only
│       └── utils/          # Formatters
├── backend/                # Node.js + Express (MVC)
│   ├── controllers/        # Route handlers
│   ├── routes/             # Express routers
│   ├── services/           # Business logic
│   ├── models/             # Schema definitions (no DB)
│   ├── middleware/         # Error handling
│   ├── utils/              # File and response utilities
│   └── config/             # Environment config
├── python/                 # CV Pipeline
│   ├── main.py             # Pipeline entry point
│   ├── video_processor.py  # Stage 1+2: Load + Sample
│   ├── scoreboard_detector.py  # Stage 3+4: Detect + Crop
│   ├── image_preprocessor.py  # Stage 5: Preprocess
│   ├── ocr_engine.py       # Stage 6: OCR
│   ├── data_parser.py      # Stage 7: Post-process
│   ├── temporal_validator.py  # Stage 8: Validate
│   └── requirements.txt
├── input/                  # Place bowling_scoreboard.mp4 here
├── output/                 # Generated outputs
├── .gitignore
└── README.md
```

---

## 12. Limitations

- **OCR accuracy depends on video quality**: Heavily compressed, blurred, or low-resolution scoreboards may produce lower-confidence results.
- **Scoreboard position**: The detector is tuned for overlay-style scoreboards at predictable screen positions. Unusual layouts may require ROI tuning.
- **EasyOCR model download**: First run requires internet access to download the English model (~200MB).
- **Processing time**: A 40-second video at 3 fps takes approximately 30–90 seconds depending on hardware and OCR engine initialization.
- **GPU**: EasyOCR is configured for CPU. Set `gpu=True` in `ocr_engine.py` for faster processing on CUDA-capable hardware.

---

## 13. Future Improvements

- **Trained scoreboard detector**: Fine-tune a YOLOv8 model specifically on cricket broadcast scoreboards for pixel-precise localization.
- **Real-time processing**: WebSocket-based streaming of OCR results as the video processes.
- **Multi-camera support**: Handle multiple camera angles and scoreboard positions simultaneously.
- **Player tracking**: Extend OCR to extract batsman and bowler statistics.
- **GPU acceleration**: CUDA-based EasyOCR and OpenCV DNN for 10x processing speed.
- **Score change alerts**: Emit events when the score changes for live dashboard updates.
