import cv2
import numpy as np
import pytesseract

pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

# Try many mask positions and report which frames have watermark
INPUT_VIDEO = "filter coffee.mp4"

cap = cv2.VideoCapture(INPUT_VIDEO)
fps = cap.get(cv2.CAP_PROP_FPS)
width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

print(f"Testing mask positions across all frames ({frame_count} frames)")

# Define a set of mask positions to try
mask_positions = [
    (0.55, 0.65, 0.30, 0.25),
    (0.60, 0.60, 0.25, 0.20),   # original
    (0.65, 0.55, 0.20, 0.25),
    (0.58, 0.62, 0.28, 0.22),
    (0.57, 0.58, 0.32, 0.28),
    (0.62, 0.68, 0.22, 0.18),
    (0.56, 0.68, 0.30, 0.18),
]

# For each mask position, check a sample of frames
sample_indices = range(0, frame_count, max(1, frame_count//20))  # 20 samples

results = {}

for sp, (xp, yp, wp, hp) in [(i, mask_positions[i % len(mask_positions)]) for i in range(len(mask_positions))]:
    mx = int(width * xp)
    my = int(height * yp)
    mw = int(width * wp)
    mh = int(height * hp)
    mask_watermark_count = 0
    
    for fi in sample_indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, fi)
        ret, frame = cap.read()
        if not ret:
            continue
        mask = np.zeros((height, width), dtype=np.uint8)
        mask[my:my+mh, mx:mw+mx] = 255
        # Don't actually inpaint, just check if this mask region covers watermark text
        # We'll use a simpler check - look at the original frame's OCR in that region
        big = cv2.resize(frame, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
        data = pytesseract.image_to_data(big, config="--psm 11", output_type=pytesseract.Output.DICT)
        for j, txt in enumerate(data["text"]):
            if "inshot" in txt.lower():
                # Check if this text blob is within our mask region (scaled)
                left_scaled = data["left"][j] // 3
                top_scaled = data["top"][j] // 3
                width_scaled = data["width"][j] // 3
                height_scaled = data["height"][j] // 3
                if mx <= left_scaled < mx+mw and my <= top_scaled < my+mh:
                    mask_watermark_count += 1
                    break
    
    results[(xp, yp, wp, hp)] = mask_watermark_count
    print(f"Mask ({xp},{yp},{wp},{hp}) -> watermark in {mask_watermark_count}/{len(sample_indices)} samples")

cap.release()

# Find the best mask
best = min(results.items(), key=lambda x: x[1])
print(f"\nBest mask: {best[0]} with {best[1]} watermark detections")
