import React from "react";
import { Target, Award, UserCheck } from "lucide-react";

function ScoreboardPreview({ detections }) {
  if (!detections || detections.length === 0) return null;

  const best = detections.reduce(
    (prev, curr) => (curr.confidence > prev.confidence ? curr : prev),
    detections[0]
  );

  const avgConf = detections.reduce((sum, d) => sum + (d.confidence || 0), 0) / detections.length;

  return (
    <div
      style={{
        background: "var(--color-surface-2)",
        border: "1px solid rgba(0,212,255,0.2)",
        borderRadius: "var(--radius-md)",
        padding: "var(--spacing-lg)",
        display: "flex",
        alignItems: "center",
        gap: "var(--spacing-lg)",
        flexWrap: "wrap",
      }}
    >
      <div
        style={{
          width: "48px",
          height: "48px",
          borderRadius: "var(--radius-md)",
          background: "var(--color-success-dim)",
          border: "1px solid rgba(34,197,94,0.25)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--color-success)",
          flexShrink: 0,
        }}
      >
        <Target size={24} />
      </div>
      <div style={{ flex: 1, minWidth: "220px" }}>
        <div
          style={{
            fontSize: "0.72rem",
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "var(--color-text-secondary)",
            marginBottom: "4px",
          }}
        >
          Extracted Scoreboard Status
        </div>
        <div
          style={{
            fontSize: "1.25rem",
            fontWeight: 800,
            fontFamily: "var(--font-mono)",
            color: "var(--color-accent)",
          }}
        >
          {best.score || "—"}
        </div>
        {best.lead_player && (
          <div style={{ fontSize: "0.85rem", color: "var(--color-success)", marginTop: "4px", fontWeight: 600 }}>
            Leader: {best.lead_player}
          </div>
        )}
      </div>
      <div style={{ textAlign: "right" }}>
        <div style={{ fontSize: "0.72rem", color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          Avg Confidence
        </div>
        <div
          style={{
            fontSize: "1.3rem",
            fontWeight: 800,
            fontFamily: "var(--font-mono)",
            color: Math.round(avgConf * 100) >= 80 ? "var(--color-success)" : "var(--color-warning)",
          }}
        >
          {Math.round(avgConf * 100)}%
        </div>
      </div>
    </div>
  );
}

export default ScoreboardPreview;
