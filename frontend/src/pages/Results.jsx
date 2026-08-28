import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  Film,
  Table,
  Info,
  ChevronDown,
  ChevronUp,
  Clock,
  BarChart2,
  Target,
  CheckCircle,
  AlertTriangle,
  FileJson,
  FileText,
  Video,
} from "lucide-react";
import LoadingSpinner from "../components/LoadingSpinner.jsx";
import ScoreboardTable from "../components/ScoreboardTable.jsx";
import ScoreboardPreview from "../components/ScoreboardPreview.jsx";
import VideoPlayer from "../components/VideoPlayer.jsx";
import {
  getResults,
  getJsonDownloadUrl,
  getCsvDownloadUrl,
  getProcessedVideoUrl,
} from "../services/api.js";
import { formatDuration, formatTimestamp, formatConfidence } from "../utils/formatters.js";
import "../styles/Results.css";

function Results() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showRawOcr, setShowRawOcr] = useState(false);

  const fetchResults = useCallback(async () => {
    try {
      const response = await getResults(jobId);
      setData(response.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load results.");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  if (loading) {
    return <LoadingSpinner label="Loading extraction results..." />;
  }

  if (error) {
    return (
      <div className="results-page">
        <button className="back-link" onClick={() => navigate("/")}>
          <ArrowLeft size={16} />
          Back to Upload
        </button>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            background: "var(--color-danger-dim)",
            border: "1px solid rgba(239,68,68,0.25)",
            borderRadius: "var(--radius-md)",
            padding: "20px",
            color: "var(--color-danger)",
          }}
        >
          <AlertTriangle size={22} />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { video, detections = [], detection_summary, processing_time_seconds } = data;

  const avgConf =
    detections.length > 0
      ? detections.reduce((s, d) => s + (d.confidence || 0), 0) / detections.length
      : 0;

  // Collect raw OCR lines for display
  const rawOcrLines = (data.frame_results || [])
    .map((f) => f.raw_ocr)
    .filter(Boolean)
    .slice(0, 20);

  const processedVideoUrl = getProcessedVideoUrl(jobId);
  const jsonUrl = getJsonDownloadUrl(jobId);
  const csvUrl = getCsvDownloadUrl(jobId);

  return (
    <div className="results-page">
      {/* ── Page header ──────────────────────────────────────── */}
      <div className="results-header">
        <div>
          <button className="back-link" onClick={() => navigate("/")}>
            <ArrowLeft size={16} />
            Back to Upload
          </button>
          <h1 className="results-title" style={{ marginTop: "8px" }}>
            Extraction Results
          </h1>
          <p className="results-subtitle">
            {video?.filename} &mdash; processed in {processing_time_seconds}s
          </p>
        </div>

        {detections.length > 0 && (
          <div className="detection-badge success">
            <CheckCircle size={16} />
            Scoreboard Detected
          </div>
        )}
      </div>

      {/* ── Stats row ─────────────────────────────────────────── */}
      <div className="stats-row">
        <div className="stat-card">
          <span className="stat-label">State Changes</span>
          <span className="stat-value accent">{detections.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Frames Sampled</span>
          <span className="stat-value">{detection_summary?.frames_sampled || "—"}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Avg Confidence</span>
          <span className={`stat-value ${avgConf >= 0.8 ? "success" : ""}`}>
            {Math.round(avgConf * 100)}%
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Duration</span>
          <span className="stat-value">{formatDuration(video?.duration)}</span>
        </div>
      </div>

      {/* ── Detection preview + Downloads ─────────────────────── */}
      {detections.length > 0 && (
        <div className="section-card">
          <h2 className="section-title">
            <Target size={18} className="section-title-icon" />
            Best Detection
          </h2>
          <ScoreboardPreview detections={detections} />

          <div style={{ marginTop: "16px" }}>
            <h3 className="section-title" style={{ fontSize: "0.85rem" }}>
              <Download size={16} className="section-title-icon" />
              Download Results
            </h3>
            <div className="download-row">
              <a href={jsonUrl} download className="btn-download primary">
                <FileJson size={16} />
                Download JSON
              </a>
              <a href={csvUrl} download className="btn-download">
                <FileText size={16} />
                Download CSV
              </a>
              <a href={processedVideoUrl} download className="btn-download">
                <Video size={16} />
                Download Processed Video
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── Two-column grid: table + video ────────────────────── */}
      <div className="results-grid">
        {/* Scoreboard Table */}
        <div className="section-card" style={{ gridColumn: "1 / -1" }}>
          <h2 className="section-title">
            <Table size={18} className="section-title-icon" />
            Detected Scoreboard States
          </h2>
          <ScoreboardTable detections={detections} />

          {/* Raw OCR collapsible */}
          {rawOcrLines.length > 0 && (
            <div>
              <div
                className="collapsible-header"
                onClick={() => setShowRawOcr((v) => !v)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setShowRawOcr((v) => !v)}
                aria-expanded={showRawOcr}
              >
                <span className="section-title" style={{ marginBottom: 0 }}>
                  <Info size={16} className="section-title-icon" />
                  Raw OCR Output
                </span>
                <span className="collapsible-toggle">
                  {showRawOcr ? (
                    <><ChevronUp size={16} /> Hide</>
                  ) : (
                    <><ChevronDown size={16} /> Show</>
                  )}
                </span>
              </div>
              {showRawOcr && (
                <div className="raw-ocr-block">
                  {rawOcrLines.join("\n")}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Processed Video */}
        <div className="section-card">
          <h2 className="section-title">
            <Film size={18} className="section-title-icon" />
            Processed Video
          </h2>
          <VideoPlayer src={processedVideoUrl} title="Processed video with detection overlay" />
        </div>

        {/* Video Metadata */}
        <div className="section-card">
          <h2 className="section-title">
            <Info size={18} className="section-title-icon" />
            Video Metadata
          </h2>
          <table className="meta-table">
            <tbody>
              <tr>
                <td>Filename</td>
                <td>{video?.filename || "—"}</td>
              </tr>
              <tr>
                <td>Resolution</td>
                <td>
                  {video?.width && video?.height
                    ? `${video.width} x ${video.height}`
                    : "—"}
                </td>
              </tr>
              <tr>
                <td>Frame Rate</td>
                <td>{video?.fps ? `${video.fps} fps` : "—"}</td>
              </tr>
              <tr>
                <td>Duration</td>
                <td>{formatDuration(video?.duration)}</td>
              </tr>
              <tr>
                <td>Total Frames</td>
                <td>{video?.total_frames?.toLocaleString() || "—"}</td>
              </tr>
              <tr>
                <td>Codec</td>
                <td>{video?.codec || "—"}</td>
              </tr>
              <tr>
                <td>Processing Time</td>
                <td>{processing_time_seconds}s</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Results;
