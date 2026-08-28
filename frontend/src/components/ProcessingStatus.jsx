import React from "react";
import {
  CheckCircle,
  Loader,
  XCircle,
  Clock,
  Film,
  ScanLine,
  Cpu,
  FileText,
  ShieldCheck,
  BarChart2,
} from "lucide-react";
import "../styles/ProcessingStatus.css";

const STAGES = [
  { id: "upload",    label: "Preparing video",       icon: Film },
  { id: "detect",   label: "Detecting scoreboard",   icon: ScanLine },
  { id: "extract",  label: "Extracting frames",       icon: Cpu },
  { id: "ocr",      label: "Running OCR",             icon: FileText },
  { id: "validate", label: "Validating results",      icon: ShieldCheck },
  { id: "output",   label: "Generating output",       icon: BarChart2 },
];

function getStageState(index, processingStage, status) {
  if (status === "completed") return "done";
  if (status === "failed") return index === 0 ? "done" : "pending";
  if (index < processingStage) return "done";
  if (index === processingStage) return "active";
  return "pending";
}

function ProcessingStatus({ status, jobId, processingStage = 0, errorMessage }) {
  const isPending = status === "pending";
  const isProcessing = status === "processing";
  const isCompleted = status === "completed";
  const isFailed = status === "failed";

  function getStatusMeta() {
    if (isProcessing) return { label: "Processing video", icon: Loader, variant: "processing" };
    if (isCompleted) return { label: "Extraction complete", icon: CheckCircle, variant: "completed" };
    if (isFailed) return { label: "Processing failed", icon: XCircle, variant: "failed" };
    return { label: "Waiting to start", icon: Clock, variant: "processing" };
  }

  const { label, icon: StatusIcon, variant } = getStatusMeta();

  return (
    <div className="processing-status">
      <div className="status-header">
        <div className={`status-icon-wrapper ${variant}`}>
          <StatusIcon size={22} className={isProcessing ? "spin" : ""} />
        </div>
        <div>
          <div className="status-title">{label}</div>
          {jobId && (
            <div className="status-subtitle">Job ID: {jobId.slice(0, 8)}...</div>
          )}
          {isFailed && errorMessage && (
            <div className="status-subtitle" style={{ color: "var(--color-danger)" }}>
              {errorMessage}
            </div>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {(isProcessing || isPending) && (
        <div className="progress-bar-track">
          <div className="progress-bar-fill indeterminate" />
        </div>
      )}

      {isCompleted && (
        <div className="progress-bar-track">
          <div className="progress-bar-fill" style={{ width: "100%" }} />
        </div>
      )}

      {/* Stage list */}
      <div className="stage-list">
        {STAGES.map((stage, index) => {
          const stageState = getStageState(index, processingStage, status);
          const StageIcon = stage.icon;
          return (
            <div key={stage.id} className={`stage-item ${stageState}`}>
              <div className="stage-item-icon">
                {stageState === "done" ? (
                  <CheckCircle size={16} color="var(--color-success)" />
                ) : stageState === "active" ? (
                  <Loader size={16} className="spin" color="var(--color-accent)" />
                ) : (
                  <StageIcon size={16} />
                )}
              </div>
              <span className="stage-item-label">{stage.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ProcessingStatus;
