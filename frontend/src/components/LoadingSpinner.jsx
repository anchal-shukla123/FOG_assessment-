import React from "react";
import { Loader } from "lucide-react";

function LoadingSpinner({ size = 24, label = "Loading..." }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        padding: "48px",
        color: "var(--color-text-secondary)",
      }}
    >
      <Loader
        size={size}
        style={{ animation: "spin 1s linear infinite", color: "var(--color-accent)" }}
      />
      <span style={{ fontSize: "0.85rem" }}>{label}</span>
    </div>
  );
}

export default LoadingSpinner;
