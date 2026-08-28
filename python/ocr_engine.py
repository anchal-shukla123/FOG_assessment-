"""
ocr_engine.py
Stage 6 – OCR

Fast, robust text recognition using EasyOCR with automatic
resolution normalization for high throughput on CPU.
"""

import logging
import cv2
import numpy as np
from typing import Optional, List, Dict

logger = logging.getLogger(__name__)

_easyocr_reader = None


def _get_reader():
    global _easyocr_reader
    if _easyocr_reader is None:
        import easyocr
        _easyocr_reader = easyocr.Reader(["en"], gpu=False, verbose=False)
    return _easyocr_reader


class OCREngine:
    """
    Wraps EasyOCR with image scaling optimizations for fast processing.
    """

    def __init__(self, use_gpu: bool = False, max_width: int = 800):
        self.use_gpu = use_gpu
        self.max_width = max_width

    def recognize(self, image: np.ndarray) -> dict:
        if image is None or image.size == 0:
            return self._empty_result("Empty image provided.")

        h, w = image.shape[:2]
        scale = 1.0

        # Downscale for ultra-fast CRAFT inference
        if w > self.max_width:
            scale = self.max_width / w
            target_w = self.max_width
            target_h = int(h * scale)
            processed_img = cv2.resize(image, (target_w, target_h), interpolation=cv2.INTER_AREA)
        else:
            processed_img = image

        try:
            reader = _get_reader()
            results = reader.readtext(
                processed_img,
                detail=1,
                paragraph=False,
                low_text=0.3,
                text_threshold=0.5,
                canvas_size=800,
                mag_ratio=1.0,
            )
        except Exception as exc:
            logger.error("EasyOCR error: %s", exc)
            return self._empty_result(str(exc))

        if not results:
            return self._empty_result("No text detected.")

        lines = []
        confidences = []
        raw_parts = []

        for (bbox_pts, text, conf) in results:
            text = text.strip()
            if not text:
                continue

            # Scale bounding box back to original coordinates
            if scale != 1.0:
                orig_bbox = [[int(pt[0] / scale), int(pt[1] / scale)] for pt in bbox_pts]
            else:
                orig_bbox = [[int(pt[0]), int(pt[1])] for pt in bbox_pts]

            lines.append({
                "text": text,
                "confidence": round(float(conf), 3),
                "bbox": orig_bbox,
            })
            confidences.append(float(conf))
            raw_parts.append(text)

        mean_conf = round(float(np.mean(confidences)), 3) if confidences else 0.0
        raw_text = " ".join(raw_parts)

        return {
            "raw_text": raw_text,
            "lines": lines,
            "confidence": mean_conf,
            "error": None,
        }

    @staticmethod
    def _empty_result(error_msg: str) -> dict:
        return {
            "raw_text": "",
            "lines": [],
            "confidence": 0.0,
            "error": error_msg,
        }
