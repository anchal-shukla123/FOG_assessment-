/**
 * api.js
 * Axios-based API service for communicating with the Node.js backend.
 */

import axios from "axios";

const API_BASE = "/api";

const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

/**
 * Upload a video file to the backend.
 * @param {File} file
 * @param {Function} onUploadProgress
 * @returns {Promise<{ jobId: string, filename: string, size: number }>}
 */
export async function uploadVideo(file, onUploadProgress) {
  const formData = new FormData();
  formData.append("video", file);

  const response = await apiClient.post("/video/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (event) => {
      if (onUploadProgress && event.total) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onUploadProgress(percent);
      }
    },
  });

  return response.data;
}

/**
 * Start processing a previously uploaded video job.
 * @param {string} jobId
 * @returns {Promise<Object>}
 */
export async function processVideo(jobId) {
  const response = await apiClient.post("/video/process", { jobId });
  return response.data;
}

/**
 * Poll the status of a processing job.
 * @param {string} jobId
 * @returns {Promise<{ status: string, error: string|null }>}
 */
export async function getJobStatus(jobId) {
  const response = await apiClient.get(`/video/status/${jobId}`);
  return response.data;
}

/**
 * Fetch the full extraction results for a completed job.
 * @param {string} jobId
 * @returns {Promise<Object>}
 */
export async function getResults(jobId) {
  const response = await apiClient.get(`/video/results/${jobId}`);
  return response.data;
}

/**
 * Get the download URL for the JSON output.
 * @param {string} jobId
 * @returns {string}
 */
export function getJsonDownloadUrl(jobId) {
  return `${API_BASE}/video/download/${jobId}/json`;
}

/**
 * Get the download URL for the CSV output.
 * @param {string} jobId
 * @returns {string}
 */
export function getCsvDownloadUrl(jobId) {
  return `${API_BASE}/video/download/${jobId}/csv`;
}

/**
 * Get the URL for streaming the processed (annotated) video.
 * @param {string} jobId
 * @returns {string}
 */
export function getProcessedVideoUrl(jobId) {
  return `${API_BASE}/video/processed/${jobId}`;
}

export default apiClient;
