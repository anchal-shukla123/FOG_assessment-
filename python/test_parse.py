import cv2
import easyocr
import numpy as np

def test_parse():
    cap = cv2.VideoCapture('input/bowling_scoreboard.mp4')
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    reader = easyocr.Reader(['en'], gpu=False, verbose=False)

    for sec in [5.0, 30.0]:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(sec * fps))
        ret, frame = cap.read()
        if not ret: continue
        
        crop = frame[0:850, 0:1920]
        res = reader.readtext(crop)
        
        print(f"\n=== TIMESTAMP: {sec}s ===")
        boxes = []
        for bbox, text, conf in res:
            if conf > 0.35:
                ymin = int(min(p[1] for p in bbox))
                xmin = int(min(p[0] for p in bbox))
                ymax = int(max(p[1] for p in bbox))
                xmax = int(max(p[0] for p in bbox))
                boxes.append({'ymin': ymin, 'xmin': xmin, 'ymax': ymax, 'xmax': xmax, 'text': text.strip(), 'conf': conf})
        
        # Sort by ymin
        boxes.sort(key=lambda b: (b['ymin'] // 40, b['xmin']))
        for b in boxes:
            print(f"y={b['ymin']:3d}..{b['ymax']:3d}, x={b['xmin']:4d}..{b['xmax']:4d} | conf={b['conf']:.2f} | '{b['text']}'")

    cap.release()

if __name__ == '__main__':
    test_parse()
