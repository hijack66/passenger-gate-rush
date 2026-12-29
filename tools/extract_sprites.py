"""Extract transparent sprites from magenta-keyed generated sheets.

Usage: python3 tools/extract_sprites.py <sheet.jpg> <out_prefix> [min_area]
Removes the flat #FF00FF background (with soft defringe), splits the sheet into
connected components, and writes each one as a tightly-cropped RGBA PNG, ordered
row-major (top-to-bottom, left-to-right).
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage


def key_magenta(img: Image.Image) -> Image.Image:
    a = np.asarray(img.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # "magenta-ness": high red & blue, low green
    mag = np.minimum(r, b) - g
    alpha = np.clip((200.0 - mag) / 90.0, 0.0, 1.0)  # mag>=200 -> 0, mag<=110 -> 1
    # Despill: pull magenta tint out of semi-transparent edge pixels
    spill = np.clip(np.minimum(r, b) - g - 40, 0, None) * (1 - alpha)
    r2 = np.clip(r - spill * 0.8, 0, 255)
    b2 = np.clip(b - spill * 0.8, 0, 255)
    # Edge pixels toward ink color for clean outlines
    edge = (alpha > 0) & (alpha < 1)
    ink = np.array([27, 31, 62], np.float32)
    out = np.stack([r2, g, b2], -1)
    out[edge] = out[edge] * alpha[edge, None] + ink * (1 - alpha[edge, None])
    rgba = np.dstack([out, alpha * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    # slight alpha erode to kill halos
    al = im.getchannel('A').filter(ImageFilter.MinFilter(3))
    im.putalpha(al)
    return im


def main():
    src, prefix = sys.argv[1], sys.argv[2]
    min_area = int(sys.argv[3]) if len(sys.argv) > 3 else 4000
    im = key_magenta(Image.open(src))
    alpha = np.asarray(im.getchannel('A')) > 24
    # merge nearby parts (e.g. ? marks, cane) with a dilation before labeling
    merged = ndimage.binary_dilation(alpha, iterations=14)
    labels, n = ndimage.label(merged)
    boxes = []
    for i, sl in enumerate(ndimage.find_objects(labels), start=1):
        area = int(((labels[sl] == i) & alpha[sl]).sum())
        if area < min_area:
            continue
        boxes.append(sl)
    h = alpha.shape[0]
    boxes.sort(key=lambda s: (round(((s[0].start + s[0].stop) / 2) / (h / 3)), s[1].start))
    for idx, sl in enumerate(boxes):
        ys, xs = sl
        crop = im.crop((xs.start, ys.start, xs.stop, ys.stop))
        mask = Image.fromarray(((labels[sl] > 0) * 255).astype(np.uint8))
        a = Image.fromarray(np.minimum(np.asarray(crop.getchannel('A')), np.asarray(mask)))
        crop.putalpha(a)
        bbox = crop.getbbox()
        crop = crop.crop(bbox)
        pad = 6
        canvas = Image.new('RGBA', (crop.width + pad * 2, crop.height + pad * 2), (0, 0, 0, 0))
        canvas.alpha_composite(crop, (pad, pad))
        canvas.save(f'{prefix}{idx}.png', optimize=True)
        print(f'{prefix}{idx}.png', canvas.size)


if __name__ == '__main__':
    main()
