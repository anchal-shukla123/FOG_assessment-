"""
video_processor.py
Stage 1 – Video Loading
Stage 2 – Frame Sampling

Opens the video, reads metadata, and yields sampled frames
for downstream scoreboard detection and OCR.
"""

import cv2
import numpy as np
import os
import logging

logger = logging.getLogger(__name__)


class VideoProcessor:
    """Loads a video file, extracts metadata, and provides sampled frames."""

    def __init__(self, video_path: str, sample_rate: float = 3.0):
        """
        :param video_path:  Absolute path to the input video file.
        :param sample_rate: Number of frames to sample per second.
        """
        if not os.path.isfile(video_path):
            raise FileNotFoundError(f"Video file not found: {video_path}")

        self.video_path = video_path
        self.sample_rate = sample_rate
        self._cap = cv2.VideoCapture(video_path)

        if not self._cap.isOpened():
            raise RuntimeError(f"OpenCV could not open video: {video_path}")

        # ── Metadata ────────────────────────────────────────────────────────
        self.fps = self._cap.get(cv2.CAP_PROP_FPS) or 30.0
        self.total_frames = int(self._cap.get(cv2.CAP_PROP_FRAME_COUNT))
        self.width = int(self._cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        self.height = int(self._cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        self.duration = self.total_frames / self.fps if self.fps > 0 else 0.0
        self.codec = self._get_codec()

        logger.info(
            "Video loaded: %s | %.2f s | %d x %d | %.2f fps | %d frames",
            os.path.basename(video_path),
            self.duration,
            self.width,
            self.height,
            self.fps,
            self.total_frames,
        )

    # ── Public API ──────────────────────────────────────────────────────────

    def get_metadata(self) -> dict:
        """Return a dictionary of video metadata."""
        return {
            "path": self.video_path,
            "filename": os.path.basename(self.video_path),
            "duration": round(self.duration, 3),
            "fps": round(self.fps, 3),
            "width": self.width,
            "height": self.height,
            "total_frames": self.total_frames,
            "codec": self.codec,
        }

    def get_sampled_frames(self):
        """
        Generator that yields (frame_index, timestamp_seconds, frame_bgr)
        for each sampled frame according to self.sample_rate.
        """
        if self.fps <= 0:
            logger.warning("Invalid FPS detected; defaulting to 30.")
            effective_fps = 30.0
        else:
            effective_fps = self.fps

        # Interval between sampled frames (in frame units)
        step = max(1, int(round(effective_fps / self.sample_rate)))

        self._cap.set(cv2.CAP_PROP_POS_FRAMES, 0)

        frame_idx = 0
        while True:
            ret, frame = self._cap.read()
            if not ret:
                break

            if frame_idx % step == 0:
                timestamp = frame_idx / effective_fps
                yield frame_idx, round(timestamp, 3), frame

            frame_idx += 1

    def get_frame_at(self, second: float) -> np.ndarray | None:
        """Return a single frame at the given timestamp (seconds)."""
        target_idx = int(second * self.fps)
        self._cap.set(cv2.CAP_PROP_POS_FRAMES, target_idx)
        ret, frame = self._cap.read()
        return frame if ret else None

    def get_all_frames(self):
        """Generator that yields every frame. Use sparingly on long videos."""
        self._cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
        frame_idx = 0
        while True:
            ret, frame = self._cap.read()
            if not ret:
                break
            timestamp = frame_idx / max(self.fps, 1.0)
            yield frame_idx, round(timestamp, 3), frame
            frame_idx += 1

    def release(self):
        """Release the underlying VideoCapture object."""
        if self._cap.isOpened():
            self._cap.release()

    # ── Private helpers ─────────────────────────────────────────────────────

    def _get_codec(self) -> str:
        """Decode the fourcc integer to a human-readable codec string."""
        try:
            fourcc_int = int(self._cap.get(cv2.CAP_PROP_FOURCC))
            chars = [
                chr((fourcc_int >> (8 * i)) & 0xFF) for i in range(4)
            ]
            return "".join(chars).strip()
        except Exception:
            return "unknown"

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.release()
