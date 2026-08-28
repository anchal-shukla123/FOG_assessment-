import React, { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  Video,
  ScanLine,
  Cpu,
  FileText,
  BarChart2,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import VideoUploader from "../components/VideoUploader.jsx";
import VideoPlayer from "../components/VideoPlayer.jsx";
import ProcessingStatus from "../components/ProcessingStatus.jsx";
import { uploadVideo, processVideo, getJobStatus } from "../services/api.js";
import "../styles/Home.css";

const PIPELINE_STAGES = [
  { label: "Load Video", icon: Video },
  { label: "Detect Scoreboard", icon: ScanLine },
  { label: "Crop ROI", icon: Eye },
  { label: "Preprocess", icon: Cpu },
  { label: "OCR", icon: FileText },
  { label: "Validate", icon: BarChart2 },
];

const POLL_INTERVAL_MS = 2000;

function Home() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(null);
  const [jobId, setJobId] = useState(null);
  const [jobStatus, setJobStatus] = useState(null);
  const [processingStage, setProcessingStage] = useState(0);
  const [error, setError] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const pollRef = useRef(null);

  function handleFileSelect(file) {
    setSelectedFile(file);
    setError(null);
    setJobId(null);
    setJobStatus(null);

    // Create a local preview URL
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }
    if (file) {
      setVideoPreviewUrl(URL.createObjectURL(file));
    } else {
      setVideoPreviewUrl(null);
    }
  }

  const startPolling = useCallback((jId) => {
    if (pollRef.current) clearInterval(pollRef.current);

    pollRef.current = setInterval(async () => {
      try {
        const statusData = await getJobStatus(jId);
        const status = statusData.status;

        setJobStatus(status);

        // Advance stage indicator
        setProcessingStage((prev) => Math.min(prev + 1, 5));

        if (status === "completed") {
          clearInterval(pollRef.current);
          navigate(`/results/${jId}`);
        } else if (status === "failed") {
          clearInterval(pollRef.current);
          setError(statusData.error || "Processing failed. Please try again.");
        }
      } catch (err) {
        clearInterval(pollRef.current);
        setError("Lost connection to server. Please check backend is running.");
        setJobStatus("failed");
      }
    }, POLL_INTERVAL_MS);
  }, [navigate]);

  async function handleProcess() {
    if (!selectedFile) return;
    setError(null);
    setIsUploading(true);
    setProcessingStage(0);
    setJobStatus("pending");

    try {
      // Step 1: Upload
      const uploadResult = await uploadVideo(selectedFile, setUploadProgress);
      const jId = uploadResult.jobId;
      setJobId(jId);
      setIsUploading(false);

      // Step 2: Start processing
      await processVideo(jId);
      setJobStatus("processing");
      setProcessingStage(1);

      // Step 3: Poll for status
      startPolling(jId);
    } catch (err) {
      setIsUploading(false);
      setJobStatus("failed");
      const msg = err.response?.data?.message || err.message || "An unexpected error occurred.";
      setError(msg);
    }
  }

  const isProcessing = isUploading || jobStatus === "processing" || jobStatus === "pending";

  return (
    <div className="home-page">
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="home-hero">
        <div className="home-hero-eyebrow">
          <Eye size={14} />
          Computer Vision Pipeline
        </div>
        <h1 className="home-hero-title">
          Scoreboard <span>Extraction</span> System
        </h1>
        <p className="home-hero-description">
          Upload a cricket video and the CV pipeline automatically detects the scoreboard,
          runs OCR across multiple frames, validates results with temporal aggregation,
          and produces structured JSON and CSV output.
        </p>

        {/* Pipeline stages */}
        <div className="pipeline-stages">
          {PIPELINE_STAGES.map((stage, i) => (
            <React.Fragment key={stage.label}>
              <div className="pipeline-stage-chip">
                <stage.icon size={12} className="pipeline-stage-icon" />
                {stage.label}
              </div>
              {i < PIPELINE_STAGES.length - 1 && (
                <ChevronRight size={14} className="pipeline-arrow" />
              )}
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* ── Main content ──────────────────────────────────────────── */}
      <div className="home-content-grid">
        {/* Left: Upload */}
        <div className="card">
          <div className="card-title">
            <Video size={18} className="card-title-icon" />
            Video Upload
          </div>

          <VideoUploader
            selectedFile={selectedFile}
            onFileSelect={handleFileSelect}
            onProcess={handleProcess}
            isProcessing={isProcessing}
          />

          {isUploading && (
            <div style={{ marginTop: "12px", fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
              Uploading... {uploadProgress}%
            </div>
          )}

          {error && (
            <div
              style={{
                marginTop: "12px",
                display: "flex",
                alignItems: "flex-start",
                gap: "8px",
                color: "var(--color-danger)",
                fontSize: "0.82rem",
                background: "var(--color-danger-dim)",
                border: "1px solid rgba(239,68,68,0.25)",
                borderRadius: "var(--radius-md)",
                padding: "12px",
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: "1px" }} />
              {error}
            </div>
          )}
        </div>

        {/* Right: Video preview / Status */}
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-md)" }}>
          {videoPreviewUrl && (
            <div className="card">
              <div className="card-title">
                <Eye size={18} className="card-title-icon" />
                Video Preview
              </div>
              <VideoPlayer src={videoPreviewUrl} title="Input video" />
            </div>
          )}

          {jobStatus && (
            <ProcessingStatus
              status={jobStatus}
              jobId={jobId}
              processingStage={processingStage}
              errorMessage={error}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default Home;
