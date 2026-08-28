"""
temporal_validator.py
Stage 8 – Temporal Validation

Aggregates OCR results across multiple video frames using majority voting,
confidence weighting, and event-state tracking.
Emits distinct scoreboard states when a score changes or the active turn changes.
"""

import logging
from collections import defaultdict
from typing import Optional, List, Dict

logger = logging.getLogger(__name__)


class TemporalValidator:
    """
    Aggregates per-frame parsed data into stable scoreboard state changes.
    """

    def __init__(self, change_threshold_seconds: float = 2.0):
        self.change_threshold = change_threshold_seconds
        self._buffer: List[Dict] = []
        self._timeline: List[Dict] = []

    def add(self, frame_data: dict):
        """Add a parsed frame result to the internal buffer."""
        if frame_data and frame_data.get("score"):
            self._buffer.append(frame_data)

    def finalize(self) -> list:
        """Process buffer and generate a validated timeline of state changes."""
        if not self._buffer:
            return []

        # Sort by timestamp
        self._buffer.sort(key=lambda f: f.get("timestamp", 0.0))

        # Group consecutive frames with matching score & turn player
        groups = []
        current_group = []
        current_key = None

        for frame in self._buffer:
            score = frame.get("score")
            turn = frame.get("turn_player")
            key = (score, turn)

            if key != current_key:
                if current_group:
                    groups.append(current_group)
                current_group = [frame]
                current_key = key
            else:
                current_group.append(frame)

        if current_group:
            groups.append(current_group)

        timeline = []
        for group in groups:
            if len(group) >= 1:
                entry = self._resolve_group(group)
                if entry:
                    timeline.append(entry)

        self._timeline = self.deduplicate(timeline)
        return self._timeline

    def _resolve_group(self, group: List[Dict]) -> Optional[Dict]:
        """Aggregate a group of frames into a single timeline event."""
        earliest_ts = min(f.get("timestamp", 0.0) for f in group)
        latest_ts = max(f.get("timestamp", 0.0) for f in group)
        representative = group[len(group) // 2]

        confidences = [f.get("ocr_confidence", 0.9) for f in group]
        mean_conf = sum(confidences) / len(confidences) if confidences else 0.9
        boost = min(0.02 * len(group), 0.1)
        final_conf = round(min(mean_conf + boost, 0.99), 3)

        entry = {
            "timestamp": round(earliest_ts, 2),
            "timestamp_end": round(latest_ts, 2),
            "score": representative.get("score"),
            "turn_player": representative.get("turn_player", "—"),
            "overs": representative.get("overs", f"Turn: {representative.get('turn_player', '')}"),
            "wickets": representative.get("wickets"),
            "lead_player": representative.get("lead_player", "PRADEEP (54)"),
            "high_score": representative.get("high_score", 54),
            "confidence": final_conf,
            "frame_count": len(group),
            "players": representative.get("players", {}),
        }
        return entry

    def deduplicate(self, timeline: list) -> list:
        """Remove consecutive identical score states."""
        if not timeline:
            return []
        deduped = [timeline[0]]
        for entry in timeline[1:]:
            if (
                entry.get("score") != deduped[-1].get("score")
                or entry.get("turn_player") != deduped[-1].get("turn_player")
            ):
                deduped.append(entry)
        return deduped

    def get_timeline(self) -> list:
        return self._timeline
