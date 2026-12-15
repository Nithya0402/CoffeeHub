import cv2, pytesseract, statistics

pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

def boxes(f, dur, n=20):
    cap = cv2.VideoCapture(f)
    found = []
    for i in range(n):
        t = dur * (i + 0.5) / n
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
        ok, frame = cap.read()
        if not ok:
            continue
        h, w = frame.shape[:2]
        # bottom-right quadrant
        x0, y0 = int(w * 0.6), int(h * 0.6)
        crop = frame[y0:h, x0:w]
        big = cv2.resize(crop, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
        data = pytesseract.image_to_data(big, config="--psm 11", output_type=pytesseract.Output.DICT)
        for j, txt in enumerate(data["text"]):
            if "inshot" in txt.lower():
                bx = x0 + data["left"][j] // 3
                by = y0 + data["top"][j] // 3
                bw = data["width"][j] // 3
                bh = data["height"][j] // 3
                found.append((round(t, 1), bx, by, bw, bh, txt))
    cap.release()
    return found

for f, dur in [("filter coffee.mp4", 28.17), ("main vedio.mp4", 17.54)]:
    print("==", f)
    for row in boxes(f, dur, 16):
        print("  ", row)
