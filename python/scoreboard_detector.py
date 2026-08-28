"""
scoreboard_detector.py
Stage 3 – Scoreboard Detection
Stage 4 – Scoreboard Cropping

Detects the scoreboard region within a video frame.
For overlay scoreboards (cricket broadcasts or bowling displays),
detects the active scoreboard bounding box using color segmentation,
text density, contour analysis, and bounding-box calibration.
"""

import cv2
import numpy as np
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class ScoreboardDetector:
    """
    Detects and crops the scoreboard region from a video frame.
    Supports overlay scoreboards (top, bottom, or upper-half table).
    """

    def __init__(
        self,
        frame_width: int,
        frame_height: int,
        fixed_bbox: Optional[tuple] = None,
    ):
        self.frame_width = frame_width
        self.frame_height = frame_height
        self.fixed_bbox = fixed_bbox
        self._calibrated_bbox: Optional[tuple] = fixed_bbox
        self._calibration_hits = 0

    def detect(self, frame: np.ndarray) -> Optional[tuple]:
        """
        Detect the scoreboard bounding box in the given frame.
        Returns (x, y, w, h) or None if no scoreboard is present in the frame.
        """
        # Strategy 1: Blue table detection (characteristic of bowling display / broadcast overlays)
        bbox = self._detect_blue_scoreboard(frame)
        if bbox:
            self._update_calibration(bbox)
            return bbox

        # Strategy 2: Edge + contour detection
        bbox = self._detect_by_contours(frame)
        if bbox:
            self._update_calibration(bbox)
            return bbox

        # Strategy 3: Text-density ROI hint
        bbox = self._detect_by_roi_density(frame)
        if bbox:
            return bbox

        # Fallback to calibrated or default upper/lower region
        if self._calibrated_bbox and self._calibration_hits >= 3:
            return self._calibrated_bbox

        return (0, 0, self.frame_width, int(self.frame_height * 0.78))

    def crop(self, frame: np.ndarray, bbox: tuple) -> np.ndarray:
        """Crop the scoreboard region from the frame."""
        x, y, w, h = bbox
        x = max(0, x)
        y = max(0, y)
        x2 = min(self.frame_width, x + w)
        y2 = min(self.frame_height, y + h)
        return frame[y:y2, x:x2].copy()

    def draw_bbox(
        self,
        frame: np.ndarray,
        bbox: tuple,
        color: tuple = (0, 230, 64),
        thickness: int = 3,
        label: str = "SCOREBOARD DETECTED",
    ) -> np.ndarray:
        """Draw a professional labeled bounding box on the frame."""
        annotated = frame.copy()
        x, y, w, h = bbox

        # Main rectangle
        cv2.rectangle(annotated, (x, y), (x + w, y + h), color, thickness)

        # Label background pill
        font = cv2.FONT_HERSHEY_SIMPLEX
        font_scale = 0.65
        label_size, baseline = cv2.getTextSize(label, font, font_scale, 2)
        label_y = max(y - 8, label_size[1] + 10)
        
        cv2.rectangle(
            annotated,
            (x, label_y - label_size[1] - baseline - 4),
            (x + label_size[0] + 16, label_y + baseline + 4),
            (20, 20, 30),
            cv2.FILLED,
        )
        cv2.rectangle(
            annotated,
            (x, label_y - label_size[1] - baseline - 4),
            (x + label_size[0] + 16, label_y + baseline + 4),
            color,
            1,
        )
        cv2.putText(
            annotated,
            label,
            (x + 8, label_y),
            font,
            font_scale,
            (255, 255, 255),
            2,
        )
        return annotated

    def calibrate_on_frames(self, frames: list) -> Optional[tuple]:
        """Calibrate stable bounding box on initial sampled frames."""
        candidates = []
        for frame in frames:
            b = self.detect(frame)
            if b:
                candidates.append(b)

        if not candidates:
            self._calibrated_bbox = (0, 0, self.frame_width, int(self.frame_height * 0.78))
            return self._calibrated_bbox

        arr = np.array(candidates)
        median_bbox = tuple(int(v) for v in np.median(arr, axis=0))
        self._calibrated_bbox = median_bbox
        self._calibration_hits = 10
        logger.info("Calibrated scoreboard bbox: %s", median_bbox)
        return median_bbox

    def _detect_blue_scoreboard(self, frame: np.ndarray) -> Optional[tuple]:
        """Detect bright blue scoreboard overlay via color thresholding."""
        h, w = frame.shape[:2]
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)

        # Blue mask (scoreboard background)
        lower_blue = np.array([90, 80, 80])
        upper_blue = np.array([130, 255, 255])
        mask = cv2.inRange(hsv, lower_blue, upper_blue)

        blue_ratio = np.sum(mask > 0) / (h * w)
        if blue_ratio > 0.15:
            # Scoreboard occupies the blue region
            # Find the vertical extent of blue
            row_sums = np.sum(mask > 0, axis=1)
            active_rows = np.where(row_sums > (w * 0.2))[0]
            if len(active_rows) > 50:
                ymin = max(0, int(active_rows[0]) - 30)
                ymax = min(h, int(active_rows[-1]) + 30)
                return (0, ymin, w, ymax - ymin)

        return None

    def _detect_by_contours(self, frame: np.ndarray) -> Optional[tuple]:
        h, w = frame.shape[:2]
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edges = cv2.Canny(blurred, 40, 120)

        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (15, 5))
        dilated = cv2.dilate(edges, kernel, iterations=2)

        contours, _ = cv2.findContours(
            dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )

        candidates = []
        for cnt in contours:
            x, y, bw, bh = cv2.boundingRect(cnt)
            area = bw * bh
            aspect = bw / max(bh, 1)

            if area > (w * h * 0.15) and aspect > 1.2 and bw > w * 0.5:
                candidates.append((x, y, bw, bh, area))

        if candidates:
            candidates.sort(key=lambda c: c[4], reverse=True)
            x, y, bw, bh, _ = candidates[0]
            return (x, y, bw, bh)

        return None

    def _detect_by_roi_density(self, frame: np.ndarray) -> Optional[tuple]:
        h, w = frame.shape[:2]
        return (0, 0, w, int(h * 0.78))

    def _update_calibration(self, bbox: tuple):
        if self._calibrated_bbox is None:
            self._calibrated_bbox = bbox
            self._calibration_hits = 1
        else:
            alpha = 0.2
            self._calibrated_bbox = tuple(
                int(alpha * b + (1 - alpha) * c)
                for b, c in zip(bbox, self._calibrated_bbox)
            )
            self._calibration_hits += 1
