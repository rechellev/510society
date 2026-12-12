#!/usr/bin/env python3
"""Pick each event flyer's signature color and cache it in data/flyer-colors.json.

The build reads that file, so an event page's hero card takes its color from
its own flyer. Run after a sync brings in new flyers:

    python3 scripts/flyer-colors.py

Needs Pillow. Flyers without a cached color fall back to the series color.
"""
import colorsys, glob, json, os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'flyer-colors.json')


def signature(path):
    im = Image.open(path).convert('RGB')
    im.thumbnail((96, 96))
    bins = [[0.0, 0, 0, 0, 0] for _ in range(24)]  # weight, r, g, b, n
    for r, g, b in (im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata()):
        h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
        if s < 0.35 or v < 0.25:
            continue
        if 0.02 < h < 0.13 and s < 0.72:   # skin and wood tones are not the flyer's color
            continue
        w = (s * v) ** 2
        k = int(h * 24) % 24
        bins[k][0] += w
        bins[k][1] += r * w; bins[k][2] += g * w; bins[k][3] += b * w
        bins[k][4] += 1
    best = max(bins, key=lambda x: x[0])
    if best[0] == 0:
        return None
    r, g, b = (int(best[i] / best[0]) for i in (1, 2, 3))
    return '#%02X%02X%02X' % (r, g, b)


def main():
    cache = {}
    if os.path.exists(OUT):
        cache = json.load(open(OUT))
    for f in sorted(glob.glob(os.path.join(ROOT, '*.webp'))):
        name = os.path.basename(f)
        c = signature(f)
        if c:
            cache[name] = c
    json.dump(cache, open(OUT, 'w'), indent=2, sort_keys=True)
    open(OUT, 'a').write('\n')
    print(f'{len(cache)} flyer colors in data/flyer-colors.json')


if __name__ == '__main__':
    main()
