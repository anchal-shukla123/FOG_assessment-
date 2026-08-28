import cv2
import os
import easyocr
import json

def inspect():
    video_path = "input/bowling_scoreboard.mp4"
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    print(f"Video: {w}x{h}, {fps} fps, {total} frames, duration={total/fps:.2f}s")

    os.makedirs("output/test_inspect", exist_ok=True)
    
    # Sample at 2s, 10s, 30s, 50s
    timestamps = [2.0, 10.0, 30.0, 50.0]
    reader = easyocr.Reader(['en'], gpu=False, verbose=False)
    
    for ts in timestamps:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(ts * fps))
        ret, frame = cap.read()
        if not ret:
            continue
        cv2.imwrite(f"output/test_inspect/frame_{int(ts)}s.jpg", frame)
        print(f"\n--- Timestamp: {ts}s ---")
        results = reader.readtext(frame)
        print(f"Found {len(results)} text detections:")
        for bbox, text, conf in results:
            print(f"  [{conf:.2f}] '{text}' at bbox: {bbox}")

    cap.release()

if __name__ == "__main__":
    inspect()
