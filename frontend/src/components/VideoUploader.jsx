import React, { useRef, useState } from "react";
import { Upload, FileVideo, X, Play, AlertCircle } from "lucide-react";
import { formatBytes } from "../utils/formatters.js";
import "../styles/VideoUploader.css";

const SUPPORTED_FORMATS = [".mp4", ".mov", ".avi"];
const SUPPORTED_MIME = ["video/mp4", "video/quicktime", "video/x-msvideo"];

function VideoUploader({ onFileSelect, onProcess, isProcessing, selectedFile }) {
  const fileInputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [formatError, setFormatError] = useState(null);

  function handleFileValidation(file) {
    setFormatError(null);
    if (!SUPPORTED_MIME.includes(file.type) && !SUPPORTED_FORMATS.some(ext => file.name.toLowerCase().endsWith(ext))) {
      setFormatError(`Unsupported format. Please upload ${SUPPORTED_FORMATS.join(", ")} files.`);
      return false;
    }
    return true;
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (file && handleFileValidation(file)) {
      onFileSelect(file);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && handleFileValidation(file)) {
      onFileSelect(file);
    }
  }

  function handleDragOver(e) {
    e.preventDefault();
    setIsDragOver(true);
  }

  function handleDragLeave() {
    setIsDragOver(false);
  }

  function handleRemove() {
    onFileSelect(null);
    setFormatError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="video-uploader">
      {!selectedFile ? (
        <div
          className={`drop-zone ${isDragOver ? "drop-active" : ""}`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={SUPPORTED_FORMATS.join(",")}
            onChange={handleFileChange}
            style={{ display: "none" }}
          />
          <div className="drop-zone-icon">
            <Upload size={26} />
          </div>
          <div>
            <div className="drop-zone-title">Drop your video here</div>
            <div className="drop-zone-subtitle">or click to browse files</div>
          </div>
          <div className="drop-zone-formats">
            {SUPPORTED_FORMATS.map((fmt) => (
              <span key={fmt} className="format-tag">
                {fmt.replace(".", "")}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="file-info-card">
          <div className="file-info-icon">
            <FileVideo size={22} />
          </div>
          <div className="file-info-details">
            <div className="file-info-name">{selectedFile.name}</div>
            <div className="file-info-size">{formatBytes(selectedFile.size)}</div>
          </div>
          <button className="file-info-remove" onClick={handleRemove} aria-label="Remove file">
            <X size={18} />
          </button>
        </div>
      )}

      {formatError && (
        <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--color-danger)", fontSize: "0.82rem" }}>
          <AlertCircle size={16} />
          {formatError}
        </div>
      )}

      <button
        className="btn-process"
        onClick={onProcess}
        disabled={!selectedFile || isProcessing}
      >
        {isProcessing ? (
          <>
            <span className="spin" style={{ display: "inline-flex" }}>
              <Play size={18} />
            </span>
            Processing...
          </>
        ) : (
          <>
            <Play size={18} />
            Process Video
          </>
        )}
      </button>
    </div>
  );
}

export default VideoUploader;
