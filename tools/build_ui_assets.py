"""Builds the chat (profile) guardian layers and the chrome VANTA AI lettering from the reference.
Requires the same models as build_guardian_assets.py. Usage: python tools/build_ui_assets.py
"""
import os
import cv2
import numpy as np
from PIL import Image, ImageFilter
from build_guardian_assets import OUT, SRC, depth, upscale

PROFILE_BOX = (480, 525, 625, 745)
TITLE_BOX = (98, 530, 380, 573)
UI_OUT = os.path.join(os.path.dirname(OUT), "ui")


def profile():
    ref = cv2.imread(os.path.join(SRC, "ref.png"))
    x0, y0, x1, y1 = PROFILE_BOX
    up = upscale(ref[y0:y1, x0:x1])
    rgb = cv2.cvtColor(up, cv2.COLOR_BGR2RGB)
    h, w = rgb.shape[:2]
    d = depth(rgb)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    ell = ((xx - w * 0.46) / (w * 0.52)) ** 2 + ((yy - h * 0.47) / (h * 0.5)) ** 2
    ellipse = np.clip((1.1 - ell) / 0.3, 0, 1)
    dm = np.clip((d - 0.3) / 0.25, 0, 1)
    alpha = np.clip(cv2.GaussianBlur((ellipse * dm).astype(np.float32), (0, 0), 5) * 1.4, 0, 1)
    hsv = cv2.cvtColor(up, cv2.COLOR_BGR2HSV).astype(np.float32)
    glow = np.clip((hsv[..., 2] / 255 - 0.62) / 0.3, 0, 1) * np.clip(hsv[..., 1] / 255 * 1.3, 0, 1)
    glow = cv2.GaussianBlur(glow, (0, 0), 1.5) * alpha
    eyes_zone = np.zeros_like(glow)
    for ex, ey, r in ((0.47, 0.53, 0.12), (0.86, 0.65, 0.08)):
        eyes_zone = np.maximum(eyes_zone, np.exp(-(((xx - w * ex) / (w * r)) ** 2 + ((yy - h * ey) / (h * r * 0.6)) ** 2)))
    eyes = np.clip(glow * eyes_zone * 1.8, 0, 1)
    inside = alpha > 0.5
    lo, hi = np.percentile(d[inside], 2), np.percentile(d[inside], 99.5)
    dn = np.clip((d - lo) / (hi - lo + 1e-6), 0, 1) * 0.8 + 0.2
    Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)])).save(os.path.join(OUT, "profile_color.webp"), quality=92, method=6)
    Image.fromarray((dn * alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)).save(os.path.join(OUT, "profile_depth.png"))
    Image.fromarray(np.dstack([(glow * 255).astype(np.uint8), (eyes * 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])).save(os.path.join(OUT, "profile_masks.png"))
    print("profile", w, h)


def title():
    ref = cv2.imread(os.path.join(SRC, "ref.png"))
    x0, y0, x1, y1 = TITLE_BOX
    up = upscale(ref[y0:y1, x0:x1])
    rgb = cv2.cvtColor(up, cv2.COLOR_BGR2RGB).astype(np.float32) / 255
    lum = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    sat = rgb.max(-1) - rgb.min(-1)
    alpha = np.clip((lum - 0.28) / 0.35, 0, 1) * np.clip(1.4 - sat * 0.9, 0, 1)
    alpha = np.maximum(alpha, np.clip((lum - 0.5) / 0.2, 0, 1))
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.8)
    os.makedirs(UI_OUT, exist_ok=True)
    out = np.dstack([(rgb * 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
    Image.fromarray(out).save(os.path.join(UI_OUT, "title_vanta_ai.webp"), quality=95, method=6)
    print("title", out.shape)


if __name__ == "__main__":
    profile()
    title()
