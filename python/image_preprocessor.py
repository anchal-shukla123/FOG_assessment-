"""
image_preprocessor.py
Stage 5 – Image Preprocessing

Applies a preprocessing pipeline to scoreboard crops to maximize OCR accuracy.
Only the operations that improve results for the specific video are applied.
"""

import cv2
import numpy as np
import logging

logger = logging.getLogger(__name__)


class ImagePreprocessor:
    """
    Preprocesses a scoreboard crop to produce an image that is optimal for OCR.

    Pipeline:
        1. Upscale if the crop is too small
        2. Convert to grayscale
        3. Denoise (median filter)
        4. Contrast enhancement (CLAHE)
        5. Adaptive thresholding  OR  Otsu thresholding
        6. Morphological cleanup
    """

    def __init__(
        self,
        target_height: int = 80,
        upscale_factor: float = 2.5,
        use_adaptive_threshold: bool = True,
    ):
        """
        :param target_height:          Minimum pixel height for the crop.
        :param upscale_factor:         Scale factor applied when crop is too small.
        :param use_adaptive_threshold: Use adaptive (True) or Otsu (False) threshold.
        """
        self.target_height = target_height
        self.upscale_factor = upscale_factor
        self.use_adaptive = use_adaptive_threshold

    def preprocess(self, crop: np.ndarray) -> np.ndarray:
        """
        Run the full preprocessing pipeline on a scoreboard crop.
        Returns a binary (thresholded) grayscale image ready for OCR.
        """
        if crop is None or crop.size == 0:
            raise ValueError("Empty crop provided to preprocessor.")

        img = crop.copy()

        # Step 1 – Upscale small crops
        img = self._upscale(img)

        # Step 2 – Grayscale
        if len(img.shape) == 3:
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        else:
            gray = img.copy()

        # Step 3 – Denoise
        denoised = cv2.medianBlur(gray, 3)

        # Step 4 – CLAHE contrast enhancement
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(denoised)

        # Step 5 – Thresholding
        if self.use_adaptive:
            binary = cv2.adaptiveThreshold(
                enhanced,
                255,
                cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                cv2.THRESH_BINARY,
                blockSize=15,
                C=8,
            )
        else:
            _, binary = cv2.threshold(
                enhanced, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU
            )

        # Step 6 – Morphological opening to remove small noise specks
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
        cleaned = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel)

        return cleaned

    def preprocess_for_display(self, crop: np.ndarray) -> np.ndarray:
        """
        Return a BGR version of the preprocessed image, suitable for saving
        as a visual artifact (e.g., into output/extracted_frames/).
        """
        binary = self.preprocess(crop)
        return cv2.cvtColor(binary, cv2.COLOR_GRAY2BGR)

    def preprocess_multiple(self, crop: np.ndarray) -> list:
        """
        Return a list of differently preprocessed versions of the same crop.
        Useful for trying multiple strategies and picking the best OCR result.
        """
        results = []

        # Version A – adaptive threshold (default)
        self.use_adaptive = True
        results.append(("adaptive", self.preprocess(crop)))

        # Version B – Otsu threshold
        self.use_adaptive = False
        results.append(("otsu", self.preprocess(crop)))

        # Version C – inverted adaptive (light text on dark background)
        self.use_adaptive = True
        adaptive = self.preprocess(crop)
        results.append(("adaptive_inverted", cv2.bitwise_not(adaptive)))

        # Reset
        self.use_adaptive = True
        return results

    # ── Private helpers ───────────────────────────────────────────────────────

    def _upscale(self, img: np.ndarray) -> np.ndarray:
        """Upscale the image if it is too small for reliable OCR."""
        h, w = img.shape[:2]

        if h < self.target_height:
            scale = self.upscale_factor
            new_w = int(w * scale)
            new_h = int(h * scale)
            img = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_CUBIC)
            logger.debug("Upscaled crop from %dx%d to %dx%d", w, h, new_w, new_h)

        return img
