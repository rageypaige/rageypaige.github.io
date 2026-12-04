# Draws the hand-drawn airplane window for the WestJet tile on the homepage.
# Run: python3 tools/wj-window.py > window.svg, then paste the <svg class="wj-draw"> into index.html.
# Builds the hand-drawn WestJet window as SVG (viewBox 1092 x 662, the tile's own shape).
import math, random, sys

def rrect_pts(x, y, w, h, r, n=110):
    """points around a rounded rectangle, clockwise from the top middle"""
    per = []
    segs = [('l', x + r, y, x + w - r, y), ('a', x + w - r, y + r, -90, 0), ('l', x + w, y + r, x + w, y + h - r),
            ('a', x + w - r, y + h - r, 0, 90), ('l', x + w - r, y + h, x + r, y + h), ('a', x + r, y + h - r, 90, 180),
            ('l', x, y + h - r, x, y + r), ('a', x + r, y + r, 180, 270)]
    lens = [math.hypot(s[3] - s[1], s[4] - s[2]) if s[0] == 'l' else r * math.pi / 2 for s in segs]
    L = sum(lens)
    for i in range(n):
        d = L * i / n
        for s, l in zip(segs, lens):
            if d <= l:
                t = d / l
                if s[0] == 'l': per.append((s[1] + (s[3] - s[1]) * t, s[2] + (s[4] - s[2]) * t))
                else:
                    a = math.radians(s[3] + (s[4] - s[3]) * t); per.append((s[1] + r * math.cos(a), s[2] + r * math.sin(a)))
                break
            d -= l
    return per

def wobble(pts, amp, seed, closed=True, overshoot=0):
    rnd = random.Random(seed)
    k = [rnd.uniform(0, 6.28) for _ in range(3)]
    n = len(pts); out = []
    for i, (px, py) in enumerate(pts):
        t = i / n * 6.283
        o = amp * (0.6 * math.sin(2 * t + k[0]) + 0.3 * math.sin(5 * t + k[1]) + 0.15 * math.sin(11 * t + k[2]))
        # offset along the normal
        qx, qy = pts[(i + 1) % n]; rx, ry = pts[i - 1]
        nx, ny = -(qy - ry), (qx - rx); m = math.hypot(nx, ny) or 1
        out.append((px + nx / m * o, py + ny / m * o))
    if closed and overshoot:
        out = out + out[:overshoot]
    return out

def path(pts):
    d = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    for i in range(1, len(pts) - 1):
        mx, my = (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2
        d += f'Q{pts[i][0]:.1f} {pts[i][1]:.1f} {mx:.1f} {my:.1f}'
    d += f'L{pts[-1][0]:.1f} {pts[-1][1]:.1f}'
    return d

def sketch_rrect(x, y, w, h, r, seed, amp=2.4, passes=2, sw=2.2, op=(1, .55)):
    out = []
    for p in range(passes):
        pts = rrect_pts(x, y, w, h, r)
        rot = random.Random(seed + p).randint(0, len(pts) - 1)
        pts = pts[rot:] + pts[:rot]
        out.append(f'<path d="{path(wobble(pts, amp, seed * 7 + p, overshoot=6))}" stroke-width="{sw if p == 0 else sw * .7:.2f}" opacity="{op[p]}"/>')
    return ''.join(out)

def sketch_line(x1, y1, x2, y2, seed, amp=1.2, sw=1.6, op=1):
    rnd = random.Random(seed); n = 12
    pts = []
    for i in range(n + 1):
        t = i / n
        o = amp * math.sin(t * 3.1 + rnd.uniform(0, 3)) + rnd.uniform(-.3, .3)
        pts.append((x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + o))
    return f'<path d="{path(pts)}" stroke-width="{sw}" opacity="{op}"/>'

def cloud(cx, cy, w, seed, sw=2):
    """a doodled cloud: flat-ish bottom, three or four bumps on top"""
    rnd = random.Random(seed)
    bumps = rnd.choice([3, 4]); h = w * .42
    x0, x1 = cx - w / 2, cx + w / 2
    d = f'M{x0:.1f} {cy:.1f}'
    xs = [x0 + (x1 - x0) * i / bumps for i in range(bumps + 1)]
    for i in range(bumps):
        a, b = xs[i], xs[i + 1]
        rr = (b - a) / 2 * rnd.uniform(1.05, 1.35)
        lift = h * (0.55 if i in (0, bumps - 1) else rnd.uniform(.8, 1.0))
        d += f'C{a - 4:.1f} {cy - lift:.1f} {b + 4:.1f} {cy - lift:.1f} {b:.1f} {cy - rnd.uniform(0, 4):.1f}'
    d += f'C{x1 + w * .08:.1f} {cy + h * .32:.1f} {x0 - w * .08:.1f} {cy + h * .34:.1f} {x0 + 3:.1f} {cy + 1.5:.1f}'
    return f'<path class="wj-cl" d="{d}" stroke-width="{sw}"/>'

# geometry, in the tile's own 1092 x 662 space
BX, BY, BW, BH, BR = 326, 26, 440, 610, 190          # outer bezel
OX, OY, OW, OH, OR = 368, 70, 356, 522, 150          # window opening
SHIFT = 100                                          # how far the shade lifts

frame = sketch_rrect(BX, BY, BW, BH, BR, 3, amp=2.6) + sketch_rrect(OX, OY, OW, OH, OR, 11, amp=2.2)
# the sky glimpse: a doodled sun low on the horizon, a horizon line, clouds that drift
sun = '<g class="wj-sun">' + f'<circle cx="610" cy="560" r="26" stroke-width="2"/>' + ''.join(
    sketch_line(610 + 36 * math.cos(a), 560 + 36 * math.sin(a), 610 + 50 * math.cos(a), 560 + 50 * math.sin(a), 40 + i, amp=.4, sw=1.8)
    for i, a in enumerate([math.radians(d) for d in (200, 225, 250, 275, 300, 325, 350)])) + '</g>'
clouds = ''.join(f'<g class="wj-c wj-c{i}">{cloud(cx, cy, w, 90 + i)}</g>' for i, (cx, cy, w) in enumerate([(430, 540, 118), (650, 575, 140), (560, 510, 84), (470, 598, 104), (700, 520, 90), (590, 610, 120)]))
horizon = sketch_line(OX - 10, 608, OX + OW + 10, 604, 77, amp=1.5, sw=1.5, op=.5)
# the shade: a panel the colour of the tile, pencil pleats, a doubled bottom edge and a little handle
pleats = ''.join(sketch_line(OX + 14, y, OX + OW - 14, y + random.Random(y).uniform(-2, 2), 200 + y, amp=.9, sw=1.2, op=.22) for y in range(110, 560, 42))
edge = OY + OH - 6
shade = (f'<rect x="{OX - 20}" y="{OY - 30 - SHIFT}" width="{OW + 40}" height="{OH + 30 + SHIFT - 6}" class="wj-panel"/>' + pleats +
         sketch_line(OX - 10, edge - 22, OX + OW + 10, edge - 24, 301, amp=1.4, sw=2.2) +
         sketch_line(OX - 10, edge - 14, OX + OW + 10, edge - 13, 302, amp=1.2, sw=1.4, op=.6) +
         sketch_rrect(546 - 34, edge - 44, 68, 12, 6, 303, amp=.8, passes=1, sw=1.8))

svg = f'''<svg class="wj-draw" viewBox="0 0 1092 662" aria-hidden="true"><defs><clipPath id="wjwin"><rect x="{OX}" y="{OY}" width="{OW}" height="{OH}" rx="{OR}"/></clipPath></defs>
<g clip-path="url(#wjwin)"><g class="wj-skyd">{horizon}{sun}{clouds}</g><g class="wj-shd">{shade}</g></g>
<g class="wj-frame">{frame}</g></svg>'''
sys.stdout.write(svg)
