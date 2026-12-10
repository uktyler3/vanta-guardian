"""Builds VANTA guardian layers from the reference image (offline, open-source models only).
Models: EDSR x4 (OpenCV dnn_superres, Apache-2.0) and Depth Anything V2 Small (ONNX, Apache-2.0).
Models (place in tools/assets_src/models/):
  realesrgan_x4plus.onnx  https://huggingface.co/jonathanst29/tinier-upscale-models/resolve/main/realesrgan-x4plus.onnx (BSD-3, preferred)
  EDSR_x4.pb  https://github.com/Saafke/EDSR_Tensorflow/raw/master/models/EDSR_x4.pb
  depth.onnx  https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model.onnx
Usage: pip install -r tools/requirements-assets.txt && python tools/build_guardian_assets.py
"""
import os
import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "assets_src")
OUT = os.path.join(ROOT, "..", "frontend", "public", "assets", "guardian")
ICONS = os.path.join(ROOT, "..", "frontend", "public", "icons")
HEAD_BOX = (120, 585, 380, 965)


def upscale_esrgan(img):
    sess = ort.InferenceSession(os.path.join(SRC, "models", "realesrgan_x4plus.onnx"), providers=["CPUExecutionProvider"])
    x = cv2.cvtColor(img, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
    pad = 8
    x = cv2.copyMakeBorder(x, pad, pad, pad, pad, cv2.BORDER_REFLECT)
    y = sess.run(None, {"input": x.transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
    y = y[pad * 4:-pad * 4, pad * 4:-pad * 4]
    return cv2.cvtColor((np.clip(y, 0, 1) * 255).round().astype(np.uint8), cv2.COLOR_RGB2BGR)


def upscale(img):
    if os.path.exists(os.path.join(SRC, "models", "realesrgan_x4plus.onnx")):
        up = upscale_esrgan(img)
        blur = cv2.GaussianBlur(up, (0, 0), 1.0)
        return cv2.addWeighted(up, 1.2, blur, -0.2, 0)
    sr = cv2.dnn_superres.DnnSuperResImpl_create()
    sr.readModel(os.path.join(SRC, "models", "EDSR_x4.pb"))
    sr.setModel("edsr", 4)
    up = sr.upsample(img)
    blur = cv2.GaussianBlur(up, (0, 0), 1.2)
    return cv2.addWeighted(up, 1.35, blur, -0.35, 0)


def depth(img_rgb):
    sess = ort.InferenceSession(os.path.join(SRC, "models", "depth.onnx"), providers=["CPUExecutionProvider"])
    h, w = img_rgb.shape[:2]
    x = cv2.resize(img_rgb, (518, 518), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    d = sess.run(None, {sess.get_inputs()[0].name: x})[0].squeeze()
    d = cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC)
    d = (d - d.min()) / (d.max() - d.min() + 1e-6)
    return d


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(ICONS, exist_ok=True)
    ref = cv2.imread(os.path.join(SRC, "ref.png"))
    x0, y0, x1, y1 = HEAD_BOX
    crop = ref[y0:y1, x0:x1]
    up = upscale(crop)
    rgb = cv2.cvtColor(up, cv2.COLOR_BGR2RGB)
    h, w = rgb.shape[:2]
    d = depth(rgb)

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = w * 0.5, h * 0.44
    ell = ((xx - cx) / (w * 0.40)) ** 2 + ((yy - cy) / (h * 0.47)) ** 2
    ellipse = np.clip((1.15 - ell) / 0.35, 0, 1)
    dm = np.clip((d - 0.32) / 0.25, 0, 1)
    alpha = cv2.GaussianBlur((ellipse * dm).astype(np.float32), (0, 0), 6)
    alpha = np.clip(alpha * 1.4, 0, 1)

    hsv = cv2.cvtColor(up, cv2.COLOR_BGR2HSV).astype(np.float32)
    v = hsv[..., 2] / 255.0
    s = hsv[..., 1] / 255.0
    glow = np.clip((v - 0.62) / 0.3, 0, 1) * np.clip(s * 1.3, 0, 1)
    glow = cv2.GaussianBlur(glow, (0, 0), 1.5) * alpha
    eye_zone = np.exp(-(((xx - cx) / (w * 0.22)) ** 2 + ((yy - h * 0.49) / (h * 0.06)) ** 2))
    eyes = np.clip(glow * eye_zone * 1.8, 0, 1)

    rgba = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    Image.fromarray(rgba).save(os.path.join(OUT, "head_color.webp"), quality=92, method=6)
    inside = alpha > 0.5
    lo, hi = np.percentile(d[inside], 2), np.percentile(d[inside], 99.5)
    dn = np.clip((d - lo) / (hi - lo + 1e-6), 0, 1) * 0.8 + 0.2
    depth_img = (np.clip(dn * alpha, 0, 1) * 255).astype(np.uint8)
    Image.fromarray(depth_img).filter(ImageFilter.GaussianBlur(2)).save(os.path.join(OUT, "head_depth.png"))
    masks = np.dstack([(glow * 255).astype(np.uint8), (eyes * 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
    Image.fromarray(masks).save(os.path.join(OUT, "head_masks.png"))

    icon_src = Image.fromarray(rgb).crop((int(w * 0.06), int(h * 0.04), int(w * 0.94), int(h * 0.04) + int(w * 0.88)))
    bg = Image.new("RGB", icon_src.size, (3, 0, 10))
    bg.paste(icon_src, (0, 0))
    for size in (512, 192, 180, 32):
        bg.resize((size, size), Image.LANCZOS).save(os.path.join(ICONS, f"icon-{size}.png"))
    print("assets written", w, h)


if __name__ == "__main__":
    main()
