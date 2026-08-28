/**
 * pythonService.js
 * Invokes the Python CV pipeline via child_process.spawn().
 * Captures stdout (JSON result) and stderr (log output).
 */

"use strict";

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const config = require("../config/config");

/**
 * Run the Python CV pipeline for a given video file.
 *
 * @param {string} videoPath   - Absolute path to the uploaded video.
 * @param {string} outputDir   - Absolute path to the output directory.
 * @returns {Promise<Object>}  - Resolves with the parsed JSON result from Python.
 */
function runPythonPipeline(videoPath, outputDir) {
  return new Promise((resolve, reject) => {
    const args = [
      config.pythonScript,
      "--video",
      videoPath,
      "--output",
      outputDir,
    ];

    console.log(`[pythonService] Spawning: ${config.pythonPath} ${args.join(" ")}`);

    const child = spawn(config.pythonPath, args, {
      timeout: config.processingTimeoutMs,
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
        PYTHONIOENCODING: "utf-8",
      },
    });

    let stdoutBuffer = "";
    let stderrBuffer = "";

    child.stdout.on("data", (data) => {
      stdoutBuffer += data.toString();
    });

    child.stderr.on("data", (data) => {
      const msg = data.toString();
      stderrBuffer += msg;
      // Relay Python log lines to the Node.js console
      process.stdout.write(`[python] ${msg}`);
    });

    child.on("close", (code) => {
      if (code !== 0) {
        console.error(`[pythonService] Python exited with code ${code}`);
        console.error(`[pythonService] stderr:\n${stderrBuffer}`);

        // Try to parse any JSON the Python script emitted despite the error
        try {
          const parsed = JSON.parse(stdoutBuffer.trim());
          return reject(
            Object.assign(new Error(parsed.error || "Python pipeline failed."), {
              pythonResult: parsed,
            })
          );
        } catch {
          return reject(
            new Error(
              `Python process exited with code ${code}. ` +
                (stderrBuffer.slice(-500) || "No error details available.")
            )
          );
        }
      }

      const jsonFilePath = path.join(outputDir, "scoreboard_data.json");
      if (fs.existsSync(jsonFilePath)) {
        try {
          const fileContent = fs.readFileSync(jsonFilePath, "utf-8");
          const result = JSON.parse(fileContent);
          return resolve(result);
        } catch (fileErr) {
          console.warn(`[pythonService] Failed to read ${jsonFilePath}: ${fileErr.message}`);
        }
      }

      // Fallback: Parse JSON from stdout
      const raw = stdoutBuffer.trim();
      if (!raw) {
        return reject(new Error("Python pipeline produced no output."));
      }

      const jsonStart = raw.indexOf("{");
      const jsonEnd = raw.lastIndexOf("}");
      if (jsonStart === -1 || jsonEnd === -1 || jsonStart >= jsonEnd) {
        return reject(new Error("Python output does not contain valid JSON."));
      }

      try {
        const result = JSON.parse(raw.slice(jsonStart, jsonEnd + 1));
        resolve(result);
      } catch (parseErr) {
        reject(
          new Error(
            `Failed to parse Python JSON output: ${parseErr.message}\nRaw: ${raw.slice(0, 500)}`
          )
        );
      }
    });

    child.on("error", (err) => {
      reject(
        new Error(
          `Failed to start Python process: ${err.message}. ` +
            `Ensure Python is installed and PYTHON_PATH is correct in .env.`
        )
      );
    });
  });
}

module.exports = { runPythonPipeline };
