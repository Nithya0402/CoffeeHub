import cv2
import numpy as np

# Configuration
INPUT_VIDEO = "filter coffee.mp4"
OUTPUT_VIDEO = "filter coffee cleaned2.mp4"

# Try different mask positions - bottom-right area
MASK_OPTIONS = [
    {"x_percent": 0.55, "y_percent": 0.65, "w_percent": 0.30, "h_percent": 0.25},  # larger, more left
    {"x_percent": 0.60, "y_percent": 0.60, "w_percent": 0.25, "h_percent": 0.20},  # original
    {"x_percent": 0.65, "y_percent": 0.55, "w_percent": 0.20, "h_percent": 0.25},  # higher, narrower
]

def test_inpaint(method_name, method):
    """Test inpainting with a specific method and mask position."""
    cap = cv2.VideoCapture(INPUT_VIDEO)
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    # Use the middle mask option for testing
    mx = int(width * 0.60)
    my = int(height * 0.60)
    mw = int(width * 0.25)
    mh = int(height * 0.20)
    
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter("test_method.mp4", fourcc, fps, (width, height))
    
    # Test on a few key frames
    test_frames = [0, int(frame_count/4), int(frame_count/2), int(3*frame_count/4), frame_count-1]
    
    for idx, t_idx in enumerate(test_frames):
        cap.set(cv2.CAP_PROP_POS_FRAMES, t_idx)
        ret, frame = cap.read()
        if not ret:
            continue
        
        # Create mask
        mask = np.zeros((height, width), dtype=np.uint8)
        mask[my:my+mh, mx:mw+mx] = 255
        
        # Inpaint
        cleaned = cv2.inpaint(frame, mask, 3, method)
        
        # Check for watermark with OCR
        big = cv2.resize(cleaned, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
        data = pytesseract.image_to_data(big, config="--psm 11", output_type=pytesseract.Output.DICT)
        watermark_found = any("inshot" in txt.lower() for txt in data["text"])
        
        print(f"Frame {t_idx}: method={method_name}, mask=({mx},{my},{mw},{mh}), watermark={'YES' if watermark_found else 'NO'}")
        
        out.write(cleaned)
    
    cap.release()
    out.release()

import pytesseract
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

print("Testing INPAINT_TELEA with original mask:")
test_inpaint("TELEA", cv2.INPAINT_TELEA)

print("\nTesting INPAINT_NS with original mask:")
test_inpaint("NS", cv2.INPAINT_NS)
