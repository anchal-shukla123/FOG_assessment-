import React from "react";
import { formatTimestamp } from "../utils/formatters.js";
import "../styles/ScoreboardTable.css";

function getConfidenceClass(confidence) {
  if (confidence >= 0.8) return "high";
  if (confidence >= 0.5) return "medium";
  return "low";
}

function ScoreboardTable({ detections }) {
  if (!detections || detections.length === 0) {
    return (
      <div className="scoreboard-table-wrapper">
        <p className="table-empty">No detections available.</p>
      </div>
    );
  }

  const hasTurnPlayer = detections.some((d) => d.turn_player && d.turn_player !== "—");
  const hasLeadPlayer = detections.some((d) => d.lead_player);
  const hasOvers = detections.some((d) => d.overs && !d.turn_player);
  const hasWickets = detections.some((d) => d.wickets !== null && d.wickets !== undefined && !d.lead_player);

  return (
    <div className="scoreboard-table-wrapper">
      <table className="scoreboard-table">
        <thead>
          <tr>
            <th>Time</th>
            {hasTurnPlayer && <th>Turn / Bowler</th>}
            <th>Scoreboard Data</th>
            {hasLeadPlayer && <th>Match Leader</th>}
            {hasOvers && <th>Overs</th>}
            {hasWickets && <th>Wickets</th>}
            <th>Confidence</th>
            <th>Frames</th>
          </tr>
        </thead>
        <tbody>
          {detections.map((det, idx) => {
            const confClass = getConfidenceClass(det.confidence || 0);
            return (
              <tr key={idx}>
                <td className="cell-timestamp">
                  {formatTimestamp(det.timestamp)} &ndash; {formatTimestamp(det.timestamp_end || det.timestamp)}
                </td>
                {hasTurnPlayer && (
                  <td style={{ fontWeight: 700, color: "var(--color-accent)" }}>
                    {det.turn_player || "—"}
                  </td>
                )}
                <td className="cell-score">
                  {det.score || <span style={{ color: "var(--color-text-muted)" }}>—</span>}
                </td>
                {hasLeadPlayer && (
                  <td style={{ fontWeight: 600, color: "var(--color-success)" }}>
                    {det.lead_player || "—"}
                  </td>
                )}
                {hasOvers && (
                  <td className="cell-overs">
                    {det.overs || <span style={{ color: "var(--color-text-muted)" }}>—</span>}
                  </td>
                )}
                {hasWickets && (
                  <td className="cell-wickets">
                    {det.wickets !== null && det.wickets !== undefined ? det.wickets : "—"}
                  </td>
                )}
                <td>
                  <span className={`confidence-badge ${confClass}`}>
                    {Math.round((det.confidence || 0) * 100)}%
                  </span>
                </td>
                <td style={{ color: "var(--color-text-secondary)", fontSize: "0.8rem", fontFamily: "var(--font-mono)" }}>
                  {det.frame_count || 1}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default ScoreboardTable;
