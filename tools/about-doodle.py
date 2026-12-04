# Draws the yellow pen doodle (mustache and top hat) over the About portrait.
# Run: python3 tools/about-doodle.py, which rewrites the <svg class="rd-about__doodle"> in about.html.
# Coordinates are the photo's own pixels (1000 x 1250). Each stroke gets a wobble along its length,
# a little overshoot at the ends, and a second, looser pass, so it reads as drawn by hand.
# data-t is when a stroke starts drawing (ms) and data-d how long it takes; js/about.js plays them.
import math, random, re, os

def cubics(d):
    """the points of an 'M x y C ...' path, sampled evenly along each cubic"""
    nums = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', d)]
    x, y = nums[0], nums[1]; pts = [(x, y)]; rest = nums[2:]
    for i in range(0, len(rest), 6):
        x1, y1, x2, y2, x3, y3 = rest[i:i + 6]
        for k in range(1, 15):
            t = k / 14; u = 1 - t
            pts.append((u**3 * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t**3 * x3, u**3 * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t**3 * y3))
        x, y = x3, y3
    return pts

def line(x1, y1, x2, y2, n=10):
    return [(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n) for i in range(n + 1)]

def length(pts):
    return sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts, pts[1:]))

def trim(pts, a=0.0, b=1.0):
    n = len(pts) - 1
    return pts[int(n * a): max(int(n * a) + 2, int(math.ceil(n * b)) + 1)]

def hand(pts, amp, seed, over=(0, 0), shift=0.0):
    """wobble the points along their normal, push them sideways by shift, and run past each end a little"""
    rnd = random.Random(seed); k = [rnd.uniform(0, 6.28) for _ in range(3)]
    n = len(pts); out = []
    for i, (px, py) in enumerate(pts):
        t = i / max(1, n - 1) * 6.283
        o = shift + amp * (0.6 * math.sin(1.3 * t + k[0]) + 0.3 * math.sin(3.7 * t + k[1]) + 0.15 * math.sin(9 * t + k[2]))
        qx, qy = pts[min(n - 1, i + 1)]; rx, ry = pts[max(0, i - 1)]
        nx, ny = -(qy - ry), (qx - rx); m = math.hypot(nx, ny) or 1
        out.append((px + nx / m * o, py + ny / m * o))
    def ext(p, q, d):  # carry on from q away from p by d
        dx, dy = q[0] - p[0], q[1] - p[1]; m = math.hypot(dx, dy) or 1
        return (q[0] + dx / m * d, q[1] + dy / m * d)
    if over[0]: out.insert(0, ext(out[1], out[0], over[0]))
    if over[1]: out.append(ext(out[-2], out[-1], over[1]))
    return out

def d_of(pts):
    d = f'M{pts[0][0]:.1f} {pts[0][1]:.1f}'
    for i in range(1, len(pts) - 1):
        mx, my = (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2
        d += f'Q{pts[i][0]:.1f} {pts[i][1]:.1f} {mx:.1f} {my:.1f}'
    return d + f'L{pts[-1][0]:.1f} {pts[-1][1]:.1f}'

out, clock = [], [900]
def stroke(pts, sw, seed, amp=2.6, over=(0, 0), second=None, speed=1.0, gap=60):
    """one pen stroke, plus an optional looser second pass: second = (shift, start, end) along the stroke"""
    main = hand(pts, amp, seed, over)
    dur = min(760, 180 + length(main) * 1.7) / speed
    out.append(f'<path pathLength="1" stroke-width="{sw}" data-t="{clock[0]:.0f}" data-d="{dur:.0f}" d="{d_of(main)}"/>')
    if second:
        sh, a, b = second
        p2 = hand(trim(pts, a, b), amp * 1.3, seed + 50, (3, 4), sh)
        out.append(f'<path pathLength="1" stroke-width="{sw * .55:.1f}" opacity=".8" data-t="{clock[0] + dur * .55:.0f}" data-d="{dur * .7:.0f}" d="{d_of(p2)}"/>')
    clock[0] += dur + gap

# the mustache: each side swoops out from the middle and curls up, with a second pass under the swoop
L = 'M417 514 C404 505 386 507 372 515 C358 523 344 531 331 525 C320 520 321 506 331 505 C338 505 339 513 334 515'
R = 'M415 514 C428 505 446 507 460 515 C474 523 488 531 501 525 C512 520 511 506 501 505 C494 505 493 513 498 515'
stroke(cubics(L), 6, 3, amp=1.8, second=(-5, 0.02, 0.62))
stroke(cubics(R), 6, 8, amp=1.8, second=(5, 0.02, 0.62), gap=260)

# the top hat, drawn around the middle of its brim, then tipped and set on the head
hat_at = len(out)
crownL = cubics('M-64 -12 C-67 -62 -73 -118 -78 -168')
top = cubics('M-78 -168 C-41 -186 43 -186 80 -168 C44 -152 -40 -152 -78 -168')
crownR = cubics('M80 -168 C75 -118 69 -62 66 -12')
brim = cubics('M-64 -12 C-104 -16 -136 -8 -133 4 C-128 21 -42 29 1 29 C44 29 129 21 134 4 C137 -8 106 -16 70 -11')
stroke(crownL, 4.6, 21, amp=2.2, over=(7, 9), second=(3.5, 0.1, 0.95))
stroke(top, 4.6, 22, amp=2.4, over=(0, 14))
stroke(crownR, 4.6, 23, amp=2.2, over=(9, 8), second=(-3.5, 0.05, 0.9))
stroke(brim, 4.6, 24, amp=2.4, over=(5, 10), second=(3, 0.3, 0.75))
band = cubics('M-68 -42 C-24 -32 24 -32 70 -42')
stroke(band, 4, 25, amp=1.8, over=(4, 6), gap=40)
# quick hatching in the band and a little scribbled shading down the crown's right side
rnd = random.Random(31)
for i, x in enumerate([-50, -26, -2, 22, 46]):
    stroke(line(x + rnd.uniform(-2, 2), -38, x + 8 + rnd.uniform(-2, 2), -16, 6), 3, 40 + i, amp=.8, speed=2.2, gap=10)
for i, (x, y) in enumerate([(46, -150), (52, -122), (56, -94), (60, -66)]):
    stroke(line(x, y, x + 18, y - 14 + rnd.uniform(-2, 2), 6), 2.6, 60 + i, amp=.7, speed=2.4, gap=10)

paths = '\n'.join('                    ' + p for p in out[:hat_at])
hat = '\n'.join('                        ' + p for p in out[hat_at:])
svg = f'''<svg class="rd-about__doodle" viewBox="0 0 1000 1250" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
                    <!-- made by tools/about-doodle.py: the mustache, then a top hat tipped off to the right -->
{paths}
                    <g class="rd-about__hat" transform="translate(510 214) rotate(16) scale(1.2)">
{hat}
                    </g>
                </svg>'''
page = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'about.html')
h = open(page, encoding='utf-8').read()
i = h.index('<svg class="rd-about__doodle"'); j = h.index('</svg>', h.index('</g>', i)) + len('</svg>')
open(page, 'w', encoding='utf-8').write(h[:i] + svg + h[j:])
print(f'{len(out)} strokes, {clock[0] / 1000:.1f}s to draw')
