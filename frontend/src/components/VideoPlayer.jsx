import React, { useRef } from "react";
import { Play, Pause, Volume2, Maximize } from "lucide-react";

function VideoPlayer({ src, title = "Video Preview" }) {
  const videoRef = useRef(null);

  if (!src) return null;

  return (
    <div className="video-player-wrapper">
      <video
        ref={videoRef}
        src={src}
        controls
        style={{
          width: "100%",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--color-border)",
          backgroundColor: "#000",
          maxHeight: "360px",
          objectFit: "contain",
        }}
        aria-label={title}
      >
        Your browser does not support the video tag.
      </video>
    </div>
  );
}

export default VideoPlayer;
