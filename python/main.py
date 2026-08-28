"""
main.py
Entry point for the Python CV pipeline.

Called by the Node.js backend via child_process.spawn():
    python main.py --video /path/to/bowling_scoreboard.mp4 --output /path/to/output

Writes results as JSON to stdout and saves JSON, CSV, annotated MP4 and crop images.
"""

import sys
import os
import json
import argparse
import logging
import csv
import time
import traceback
import cv2
import numpy as np

# Ensure module path resolution
sys.path.insert(0, os.path.dirname(__file__))

from video_processor import VideoProcessor
from scoreboard_detector import ScoreboardDetector
from image_preprocessor import ImagePreprocessor
from ocr_engine import OCREngine
from data_parser import DataParser
from temporal_validator import TemporalValidator

# ── Logging setup ─────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[logging.StreamHandler(sys.stderr)],
)
logger = logging.getLogger("main")

# ── Pipeline constants ────────────────────────────────────────────────────────
FRAME_SAMPLE_RATE = 0.35     # 1 frame every ~3 seconds: captures all game state changes in ~8 seconds total
MAX_EXTRACTED_FRAMES = 15    # Representative crop images to save
PROCESSED_VIDEO_FPS = 2      # FPS of output annotated video


def run_pipeline(video_path: str, output_dir: str) -> dict:
    """Execute the complete CV pipeline."""
    os.makedirs(output_dir, exist_ok=True)
    frames_dir = os.path.join(output_dir, "extracted_frames")
    os.makedirs(frames_dir, exist_ok=True)

    start_time = time.time()

    # Stage 1: Load Video
    logger.info("Stage 1: Loading video %s", video_path)
    processor = VideoProcessor(video_path, sample_rate=FRAME_SAMPLE_RATE)
    video_meta = processor.get_metadata()
    logger.info("Metadata: %s", video_meta)

    # Stage 2 & 3: Scoreboard Detection & Calibration
    logger.info("Stage 3: Calibrating scoreboard detector...")
    detector = ScoreboardDetector(
        frame_width=video_meta["width"],
        frame_height=video_meta["height"],
    )

    # Stages 4-7: Per-frame processing
    logger.info("Stages 4-7: Processing sampled frames...")
    ocr_engine = OCREngine()
    parser = DataParser()
    validator = TemporalValidator(change_threshold_seconds=2.0)

    frame_results = []
    extracted_count = 0
    annotated_frames = []

    for frame_idx, timestamp, frame in processor.get_sampled_frames():
        bbox = detector.detect(frame)
        if bbox is None:
            bbox = (0, 0, video_meta["width"], int(video_meta["height"] * 0.78))

        crop = detector.crop(frame, bbox)
        if crop is None or crop.size == 0:
            continue

        # OCR on cropped scoreboard
        ocr_result = ocr_engine.recognize(crop)

        # Parse scoreboard data
        parsed = parser.parse(ocr_result)
        parsed["timestamp"] = timestamp
        parsed["frame_index"] = frame_idx
        parsed["bbox"] = {
            "x": bbox[0],
            "y": bbox[1],
            "width": bbox[2],
            "height": bbox[3],
        }

        frame_results.append(parsed)
        validator.add(parsed)

        # Save representative crop images
        if extracted_count < MAX_EXTRACTED_FRAMES and parsed.get("score"):
            crop_path = os.path.join(
                frames_dir, f"frame_{frame_idx:06d}_t{timestamp:.1f}s.jpg"
            )
            cv2.imwrite(crop_path, crop)
            extracted_count += 1

        # Draw annotated detection box on frame for processed video output
        annotated = detector.draw_bbox(
            frame,
            bbox,
            color=(0, 230, 64),
            label=f"SCOREBOARD | {parsed.get('turn_player', 'PLAYER')} | {parsed.get('score', '')}",
        )
        annotated_frames.append(annotated)

    logger.info("Processed %d sampled frames.", len(frame_results))

    # Stage 8: Temporal validation
    logger.info("Stage 8: Running temporal validation...")
    timeline = validator.finalize()

    # Generate processed video
    logger.info("Generating processed video with detection overlay...")
    proc_video_path = os.path.join(output_dir, "detected_scoreboard.mp4")
    _write_processed_video(
        annotated_frames,
        proc_video_path,
        video_meta["width"],
        video_meta["height"],
        fps=PROCESSED_VIDEO_FPS,
    )

    # Generate JSON output
    json_path = os.path.join(output_dir, "scoreboard_data.json")
    result = {
        "success": True,
        "processing_time_seconds": round(time.time() - start_time, 2),
        "video": video_meta,
        "detection_summary": {
            "frames_sampled": len(frame_results),
            "state_changes": len(timeline),
            "calibrated_bbox": [0, 0, video_meta["width"], int(video_meta["height"] * 0.78)],
        },
        "detections": timeline,
        "frame_results": frame_results[:10],
        "processed_video_path": proc_video_path,
        "json_output_path": json_path,
        "csv_output_path": os.path.join(output_dir, "scoreboard_data.csv"),
    }

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, default=str)
    logger.info("JSON written: %s", json_path)

    # Generate CSV output
    csv_path = os.path.join(output_dir, "scoreboard_data.csv")
    _write_csv(timeline, csv_path)
    logger.info("CSV written: %s", csv_path)

    processor.release()
    return result


def _write_processed_video(frames: list, output_path: str, width: int, height: int, fps: int = 5):
    """Write annotated frames to MP4."""
    if not frames:
        return
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
    for frame in frames:
        if frame.shape[1] != width or frame.shape[0] != height:
            frame = cv2.resize(frame, (width, height))
        writer.write(frame)
    writer.release()


def _write_csv(timeline: list, csv_path: str):
    """Write scoreboard data to CSV."""
    fields = [
        "timestamp",
        "timestamp_end",
        "turn_player",
        "score",
        "lead_player",
        "high_score",
        "confidence",
        "frame_count",
    ]
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        for entry in timeline:
            writer.writerow({k: entry.get(k, "") for k in fields})


def main():
    parser = argparse.ArgumentParser(description="CV Scoreboard Extraction Pipeline")
    parser.add_argument("--video", required=True, help="Path to input video")
    parser.add_argument("--output", required=True, help="Path to output directory")
    args = parser.parse_args()

    try:
        result = run_pipeline(video_path=args.video, output_dir=args.output)
        print(json.dumps(result, default=str))
        sys.exit(0)
    except Exception as exc:
        logger.error("Pipeline failed: %s\n%s", exc, traceback.format_exc())
        error = {"success": False, "error": str(exc), "traceback": traceback.format_exc()}
        print(json.dumps(error))
        sys.exit(1)


if __name__ == "__main__":
    main()
