#!/usr/bin/env python3
"""Draws the page illustrations in David's marker style.

Each scene is a small felt-marker drawing in the manner of David's PATH charts:
open-loop heads, arms raised in a cup, a W for a body, a Zia sun, loose rings
of colour around the person at the center. Lines wobble a little, the way a
hand draws them, and the soft washes sit a touch off the lines, the way
watercolour does.

Colours come from the site's cove palette by class name (see "Illustrations"
in assets/style.css), so a change of palette there recolours every drawing.
Red is kept for the person at the center, as it is everywhere on the site.

Run:  python3 tools/illo/draw.py        -> writes _includes/illo/<name>.svg
A page picks its drawing with `illo: <name>` in its front matter; without one
it gets the drawing named after its `mark:`, if there is one.
"""
import math
import os
import random

W, H = 240, 170
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "_includes", "illo")

# palette classes: k ink, r red (the person), w deep water, s sky, c conifer,
# l lichen, g granite. Washes: fs sky, fl lichen, fg granite, fr red, fc conifer.


class Scene:
    def __init__(self, name, seed):
        self.name = name
        self.rng = random.Random(seed)
        self.wash = []   # drawn first, under the lines
        self.lines = []

    # ---- low-level -------------------------------------------------------
    def j(self, a=1.0):
        return self.rng.uniform(-a, a)

    def _smooth(self, pts, closed=False):
        """Catmull-Rom through pts, as cubic beziers."""
        if len(pts) < 2:
            return ""
        p = pts[:]
        if closed:
            p = [pts[-1]] + pts + [pts[0], pts[1]]
        else:
            p = [pts[0]] + pts + [pts[-1]]
        d = "M%.1f %.1f" % p[1]
        for i in range(1, len(p) - 2):
            p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
            c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
            c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
            d += "C%.1f %.1f %.1f %.1f %.1f %.1f" % (c1 + c2 + p2)
        if closed:
            d += "Z"
        return d

    def line(self, pts, cls="k", w=2.2, jit=0.6, dash=None, closed=False, extra=""):
        pts = [(x + self.j(jit), y + self.j(jit)) for x, y in pts]
        a = ' stroke-dasharray="%s"' % dash if dash else ""
        self.lines.append('<path class="%s" d="%s" stroke-width="%.2f"%s%s/>' % (cls, self._smooth(pts, closed), w, a, extra))

    def straight(self, pts, cls="k", w=2.2, jit=0.5):
        pts = [(x + self.j(jit), y + self.j(jit)) for x, y in pts]
        d = "M" + " L".join("%.1f %.1f" % q for q in pts)
        self.lines.append('<path class="%s" d="%s" stroke-width="%.2f"/>' % (cls, d, w))

    def blob(self, pts, cls="fs", off=(1.5, 1.2)):
        """A soft wash, set slightly off the line work."""
        if not cls:
            return
        pts = [(x + off[0] + self.j(0.8), y + off[1] + self.j(0.8)) for x, y in pts]
        self.wash.append('<path class="%s" d="%s"/>' % (cls, self._smooth(pts, True)))

    def ring_pts(self, cx, cy, rx, ry=None, n=14, wob=0.05, start=None, sweep=360):
        ry = rx if ry is None else ry
        start = self.rng.uniform(0, 360) if start is None else start
        out = []
        for i in range(n + 1):
            a = math.radians(start + sweep * i / n)
            k = 1 + self.j(wob)
            out.append((cx + rx * k * math.cos(a), cy + ry * k * math.sin(a)))
        return out

    def loop(self, cx, cy, rx, ry=None, cls="k", w=2.2, over=22, wob=0.04, wash=None, start=None, dash=None):
        """A hand-drawn circle: it overshoots where it began, like a marker does."""
        ry = rx if ry is None else ry
        pts = self.ring_pts(cx, cy, rx, ry, n=16, wob=wob, start=start, sweep=360 + over)
        self.line(pts, cls, w, jit=0.3, dash=dash)
        if wash:
            self.blob(self.ring_pts(cx, cy, rx * .96, ry * .96, n=10, wob=.03, sweep=360)[:-1], wash)

    # ---- David's vocabulary ---------------------------------------------
    def person(self, x, y, s=1.0, cls="k", w=2.0):
        """David's figure, centred on (x, y) at the waist; s=1 is about 26 units tall."""
        u = 1.5 * s
        def P(px, py):
            return (x + (px - 12) * u, y + (py - 11) * u)
        sw = w
        # head: an open loop
        hx, hy = 12.2, 3.9
        pts = []
        a0 = self.rng.uniform(-75, -60)
        for i in range(13):
            a = math.radians(a0 + 335 * i / 12)
            pts.append(P(hx + 2.6 * math.cos(a), hy - 2.4 * math.sin(a)))
        pts.append(P(hx + .3, hy + 3.2))
        self.line(pts, cls, sw, jit=0.15 * s)
        # arms raised in a cup
        self.line([P(3.6, 7.8), P(7.2, 11.6), P(11.8, 12.7), P(16.4, 11.4), P(19.8, 7.6)], cls, sw, jit=0.2 * s)
        # the W body
        self.line([P(8.2, 12.6), P(7.8, 16.6), P(8.0, 20.0)], cls, sw, jit=0.15 * s)
        self.straight([P(8.0, 20.0), P(9.3, 20.0), P(12.0, 16.9), P(14.7, 20.0), P(16.0, 20.0)], cls, sw, jit=0.12 * s)
        self.line([P(16.0, 20.0), P(16.2, 16.4), P(15.7, 12.4)], cls, sw, jit=0.15 * s)

    def zia(self, cx, cy, r, cls="l", ray="l", w=2.2, wash="fl"):
        """David's sun: a circle with four groups of rays."""
        self.loop(cx, cy, r, cls=cls, w=w, wash=wash)
        g = r * 0.42
        for ang in (0, 90, 180, 270):
            a = math.radians(ang)
            ca, sa = math.cos(a), math.sin(a)
            for k in (-1.5, -.5, .5, 1.5):
                ox, oy = -sa * g * k * .55, ca * g * k * .55
                l0 = r + 3.5
                l1 = r + 3.5 + r * (0.85 if abs(k) < 1 else 0.65)
                self.straight([(cx + ca * l0 + ox, cy + sa * l0 + oy), (cx + ca * l1 + ox, cy + sa * l1 + oy)], ray, w * .9, jit=.3)

    def rays(self, cx, cy, r0, r1, n=14, cls="l", w=1.8, a0=0, sweep=360):
        for i in range(n):
            a = math.radians(a0 + sweep * i / n + self.j(4))
            rr = r1 + self.j((r1 - r0) * .25)
            self.straight([(cx + r0 * math.cos(a), cy + r0 * math.sin(a)), (cx + rr * math.cos(a), cy + rr * math.sin(a))], cls, w, jit=.3)

    def circle_of(self, cx, cy, r, n=6, s=.75, colours=("w", "c", "l", "s", "g", "w", "c", "l"), ring=True, center=True, a0=-90, csz=1.15, gaps=True):
        """People around the person at the center, with a loose ring of colour."""
        if ring:
            cols = ("w", "c", "l", "s")
            for i in range(n):
                a = a0 + 360 * i / n + 360 / n / 2 - 360 / n * .5
                self.line(self.ring_pts(cx, cy, r, r * .92, n=4, wob=.02, start=a + 9, sweep=360 / n - (18 if gaps else -6)), cols[i % 4], 2.6, jit=.3)
        for i in range(n):
            a = math.radians(a0 + 360 * i / n)
            self.person(cx + r * math.cos(a), cy + r * .92 * math.sin(a) - 2, s, colours[i % len(colours)])
        if center:
            self.person(cx, cy, csz, "r", 2.4)

    def mountains(self, x0, x1, base, peaks, cls="c", w=2.2, wash="fc", snow=False):
        pts = [(x0, base)]
        for (px, ph) in peaks:
            pts.append((px - ph * .55, base - ph * .35))
            pts.append((px, base - ph))
            pts.append((px + ph * .5, base - ph * .4))
        pts.append((x1, base))
        self.straight(pts, cls, w, jit=.6)
        if wash:
            self.blob(pts + [(x1, base + 1), (x0, base + 1)], wash, off=(1, 1.5))

    def conifer(self, x, base, h, cls="c", w=2.0):
        self.straight([(x, base), (x, base - h)], cls, w * .9, jit=.3)
        tiers = 4
        for i in range(tiers):
            yy = base - h * (0.18 + 0.2 * i)
            ww = h * (0.34 - 0.07 * i)
            self.line([(x - ww, yy + h * .06), (x - ww * .3, yy - h * .02), (x, yy - h * .12)], cls, w, jit=.3)
            self.line([(x, yy - h * .12), (x + ww * .3, yy - h * .02), (x + ww, yy + h * .06)], cls, w, jit=.3)

    def madrona(self, x, base, h, cls="k", leaf="c", w=2.0):
        """An arbutus: a leaning, twisting trunk with a loose crown."""
        top = (x + h * .25, base - h * .8)
        self.line([(x, base), (x + h * .05, base - h * .3), (x + h * .2, base - h * .55), top], cls, w * 1.2)
        self.line([(x + h * .12, base - h * .45), (x - h * .12, base - h * .7), (x - h * .2, base - h * .82)], cls, w * .9)
        self.line([(x + h * .2, base - h * .62), (x + h * .45, base - h * .78)], cls, w * .9)
        for (cx, cy, rr) in [(top[0], top[1] - h * .08, h * .2), (x - h * .18, base - h * .88, h * .15), (x + h * .48, base - h * .84, h * .15)]:
            self.cloud(cx, cy, rr * 2, rr * 1.3, cls=leaf, wash="fc", w=w * .85)

    def stone(self, cx, cy, rx, ry, cls="g", wash="fg", w=2.0):
        pts = self.ring_pts(cx, cy, rx, ry, n=9, wob=.08, start=200, sweep=360)
        self.line(pts, cls, w, jit=.3)
        self.blob(pts[:-1], wash)

    def cairn(self, cx, base, s=1.0, top="g"):
        ys = base
        for i, (rx, ry) in enumerate([(16, 6), (12, 5), (9, 4.2), (6, 3.6)]):
            rx, ry = rx * s, ry * s
            cy = ys - ry
            self.stone(cx + self.j(1.5), cy, rx, ry, top if i == 3 else "g", "fl" if (i == 3 and top == "l") else "fg")
            ys = cy - ry + 1.2 * s

    def waves(self, x0, x1, y, cls="s", w=2.0, n=3, gap=6, amp=1.6, step=14):
        for k in range(n):
            pts = []
            xx = x0 + (k % 2) * step / 2
            while xx <= x1:
                pts.append((xx, y + k * gap + (amp if (len(pts) % 2) else -amp)))
                xx += step / 2
            self.line(pts, cls if k == 0 else ("w" if cls == "s" else cls), w * (1 if k == 0 else .85), jit=.3)

    def cloud(self, cx, cy, w_, h_, cls="s", wash="fs", w=2.0):
        pts = []
        bumps = 7
        for i in range(bumps * 4 + 1):
            t = i / (bumps * 4)
            a = math.radians(180 + 360 * t)
            bump = 1 + .14 * abs(math.sin(math.pi * bumps * t))
            pts.append((cx + w_ / 2 * math.cos(a) * bump, cy + h_ / 2 * math.sin(a) * bump * (0.75 if math.sin(a) > 0 else 1)))
        self.line(pts, cls, w, jit=.2)
        self.blob(pts[:-1:2], wash)

    def heart(self, cx, cy, s, cls="r", wash="fr", w=2.0):
        pts = [(cx, cy + s * .9), (cx - s * .8, cy + s * .1), (cx - s * .85, cy - s * .45), (cx - s * .45, cy - s * .75),
               (cx, cy - s * .35), (cx + s * .45, cy - s * .75), (cx + s * .85, cy - s * .45), (cx + s * .8, cy + s * .1), (cx, cy + s * .9)]
        self.line(pts, cls, w, jit=.2)
        if wash:
            self.blob(pts[:-1], wash)

    def house(self, x, base, s, cls="k", roof="w", w=2.0, wash="fl"):
        self.straight([(x - s, base), (x - s, base - s * 1.1), (x + s, base - s * 1.1), (x + s, base)], cls, w)
        self.straight([(x - s * 1.25, base - s * 1.0), (x, base - s * 2.0), (x + s * 1.25, base - s * 1.0)], roof, w * 1.1)
        self.straight([(x - s * .25, base), (x - s * .25, base - s * .6), (x + s * .25, base - s * .6), (x + s * .25, base)], cls, w * .8)
        if wash:
            self.blob([(x - s, base), (x - s, base - s * 1.1), (x, base - s * 1.9), (x + s, base - s * 1.1), (x + s, base)], wash)

    def path(self, pts, cls="k", w=2.0, dash="1 5.5"):
        self.line(pts, cls, w * 1.2, dash=dash, jit=.4, extra=' stroke-linecap="round"')

    def foot(self, x, y, s, cls="w", ang=0, wash="fs"):
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        def R(px, py):
            return (x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s)
        sole = [R(0, -4), R(2.2, -2), R(1.8, 2), R(1.4, 5), R(-.6, 5.8), R(-1.8, 3), R(-2.2, -1.5)]
        self.line(sole + [sole[0]], cls, 1.8, jit=.15)
        self.blob(sole, wash, off=(.6, .6))
        for (tx, ty, tr) in [(-1.8, -6.4, .9), (-.3, -7.3, .8), (1.1, -7, .7), (2.2, -6.1, .6)]:
            c = R(tx, ty)
            self.loop(c[0], c[1], tr * s, cls=cls, w=1.5, wob=.05, over=10)

    def arrow(self, a, b, cls="k", w=2.0, head=6):
        self.line([a, ((a[0] + b[0]) / 2 + self.j(1.5), (a[1] + b[1]) / 2 + self.j(1.5)), b], cls, w)
        ang = math.atan2(b[1] - a[1], b[0] - a[0])
        for d in (2.6, -2.6):
            self.straight([(b[0] - head * math.cos(ang + d / 6), b[1] - head * math.sin(ang + d / 6)), b], cls, w, jit=.2)

    def star(self, cx, cy, r, cls="l", w=1.8, wash="fl"):
        pts = []
        for i in range(10):
            a = math.radians(-90 + 36 * i)
            rr = r if i % 2 == 0 else r * .45
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
        self.straight(pts + [pts[0]], cls, w, jit=.25)
        if wash:
            self.blob(pts, wash, off=(.5, .5))

    def hull(self, cx, cy, L, ang, cls="k", wash="fs", w=2.0):
        """A boat from above, bow pointing along ang, like the site's hulls."""
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        def R(px, py):
            return (cx + px * ca - py * sa, cy + px * sa + py * ca)
        b = L * .2
        pts = [R(-L * .5, -b * .9), R(-L * .52, 0), R(-L * .5, b * .9), R(0, b * 1.1), R(L * .5, 0), R(0, -b * 1.1), R(-L * .5, -b * .9)]
        self.line(pts, cls, w, jit=.2)
        if wash:
            self.blob(pts[:-1], wash, off=(.8, .8))

    def lantern(self, cx, base, s, cls="k", glow="l"):
        self.rays(cx, base - s * 1.1, s * 1.2, s * 1.9, n=12, cls=glow, w=1.6)
        self.straight([(cx, base - s * 2.35), (cx, base - s * 2.0)], cls, 2)
        self.straight([(cx - s * .6, base - s * 2.0), (cx + s * .6, base - s * 2.0)], cls, 2)
        body = [(cx - s * .55, base - s * 1.9), (cx - s * .8, base - s * 1.1), (cx - s * .55, base - s * .2), (cx + s * .55, base - s * .2), (cx + s * .8, base - s * 1.1), (cx + s * .55, base - s * 1.9)]
        self.line(body + [body[0]], cls, 2.1, jit=.2)
        self.blob(body, "fl", off=(.5, .5))
        self.straight([(cx - s * .5, base), (cx + s * .5, base)], cls, 2)
        self.line([(cx, base - s * 1.4), (cx + s * .12, base - s * 1.05), (cx, base - s * .75)], "r", 1.8, jit=.1)

    def easel(self, x, base, s, marks=True):
        self.straight([(x - s * .7, base), (x - s * .1, base - s * 2.6)], "k", 2)
        self.straight([(x + s * .7, base), (x + s * .1, base - s * 2.6)], "k", 2)
        self.straight([(x, base - s * 1.3), (x + s * .1, base + 2)], "k", 1.6)
        sheet = [(x - s * 1.05, base - s * 2.5), (x + s * 1.05, base - s * 2.5), (x + s * 1.05, base - s * 1.2), (x - s * 1.05, base - s * 1.2)]
        self.straight(sheet + [sheet[0]], "k", 2)
        self.wash.append('<path class="fp" d="M%.1f %.1fH%.1fV%.1fH%.1fZ"/>' % (x - s * 1.05, base - s * 2.5, x + s * 1.05, base - s * 1.2, x - s * 1.05))
        if marks:
            self.zia(x + s * .6, base - s * 2.1, s * .13, w=1.4, wash="fl")
            self.cloud(x - s * .45, base - s * 2.08, s * .8, s * .3, cls="w", wash=None, w=1.4)
            self.line([(x - s * .85, base - s * 1.55), (x - s * .2, base - s * 1.65), (x + s * .35, base - s * 1.5), (x + s * .85, base - s * 1.62)], "c", 1.4, jit=.3)
            self.person(x, base - s * 1.72, .32, "r", 1.3)

    def book(self, cx, cy, s, cls="w"):
        l = [(cx, cy - s * .55), (cx - s * .5, cy - s * .75), (cx - s * 1.05, cy - s * .6), (cx - s * 1.05, cy + s * .55), (cx - s * .5, cy + s * .4), (cx, cy + s * .6)]
        r = [(cx, cy - s * .55), (cx + s * .5, cy - s * .75), (cx + s * 1.05, cy - s * .6), (cx + s * 1.05, cy + s * .55), (cx + s * .5, cy + s * .4), (cx, cy + s * .6)]
        self.line(l, cls, 2.1, jit=.2)
        self.line(r, cls, 2.1, jit=.2)
        self.straight([(cx, cy - s * .55), (cx, cy + s * .6)], cls, 1.8)
        self.blob(l + r[::-1], "fs")
        for k in range(3):
            yy = cy - s * .3 + k * s * .25
            self.straight([(cx - s * .85, yy), (cx - s * .2, yy - s * .06)], "g", 1.3)
            self.straight([(cx + s * .2, yy - s * .06), (cx + s * .85, yy)], "g", 1.3)

    def card(self, cx, cy, s, ang, cls="k"):
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        def R(px, py):
            return (cx + px * ca - py * sa, cy + px * sa + py * ca)
        pts = [R(-s * .5, -s * .72), R(s * .5, -s * .72), R(s * .5, s * .72), R(-s * .5, s * .72)]
        self.straight(pts + [pts[0]], cls, 2)
        self.wash.append('<path class="fp" d="M%.1f %.1fL%.1f %.1fL%.1f %.1fL%.1f %.1fZ"/>' % (pts[0] + pts[1] + pts[2] + pts[3]))
        return R

    def checklist(self, x, y, s, rows=3, done=2):
        frame = [(x, y), (x + s * 2, y), (x + s * 2, y + s * 2.4), (x, y + s * 2.4)]
        self.straight(frame + [frame[0]], "k", 2)
        self.wash.append('<path class="fp" d="M%.1f %.1fH%.1fV%.1fH%.1fZ"/>' % (x, y, x + s * 2, y + s * 2.4, x))
        for i in range(rows):
            yy = y + s * (.55 + .65 * i)
            self.straight([(x + s * .25, yy - s * .18), (x + s * .5, yy - s * .18), (x + s * .5, yy + s * .12), (x + s * .25, yy + s * .12), (x + s * .25, yy - s * .18)], "k", 1.4, jit=.1)
            if i < done:
                self.straight([(x + s * .22, yy - s * .05), (x + s * .38, yy + s * .14), (x + s * .62, yy - s * .32)], "c", 2, jit=.1)
            self.straight([(x + s * .75, yy), (x + s * 1.75, yy - s * .05)], "g", 1.4)

    def feather(self, x, y, s, ang=-40, cls="w"):
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        def R(px, py):
            return (x + px * ca - py * sa, y + px * sa + py * ca)
        self.line([R(-s, 0), R(s, 0)], cls, 1.8)
        vane = [R(-s * .6, 0), R(-s * .2, -s * .32), R(s * .5, -s * .25), R(s, 0), R(s * .5, s * .25), R(-s * .2, s * .3), R(-s * .6, 0)]
        self.line(vane, cls, 1.8, jit=.2)
        self.blob(vane[:-1], "fs")
        for k in range(4):
            t = -s * .3 + k * s * .28
            self.straight([R(t, 0), R(t + s * .15, -s * .22)], cls, 1.2, jit=.1)

    def shell(self, cx, cy, s, cls="g"):
        pts = []
        for i in range(30):
            t = i / 29
            a = math.radians(40 + t * 640)
            rr = s * (0.12 + 0.88 * t)
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a) * .85))
        self.line(pts, cls, 1.9, jit=.15)
        self.blob(self.ring_pts(cx, cy, s * .95, s * .8, n=8, sweep=360)[:-1], "fl")

    def leaf(self, cx, cy, s, ang=-30, cls="c"):
        ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
        def R(px, py):
            return (cx + px * ca - py * sa, cy + px * sa + py * ca)
        pts = [R(-s, 0), R(-s * .3, -s * .42), R(s * .5, -s * .32), R(s, 0), R(s * .5, s * .32), R(-s * .3, s * .42), R(-s, 0)]
        self.line(pts, cls, 1.9, jit=.15)
        self.blob(pts[:-1], "fc")
        self.line([R(-s * 1.2, s * .05), R(0, 0), R(s * .85, 0)], cls, 1.4, jit=.1)

    def fire(self, cx, base, s):
        self.straight([(cx - s * 1.2, base), (cx + s * 1.1, base - s * .35)], "k", 2.4)
        self.straight([(cx - s * 1.1, base - s * .4), (cx + s * 1.2, base + .5)], "k", 2.4)
        for (dx, hh, cls) in [(-s * .35, s * 1.3, "l"), (s * .1, s * 1.9, "r"), (s * .45, s * 1.2, "l")]:
            pts = [(cx + dx - s * .35, base - s * .3), (cx + dx - s * .3, base - hh * .5), (cx + dx + self.j(2), base - hh), (cx + dx + s * .3, base - hh * .45), (cx + dx + s * .3, base - s * .3)]
            self.line(pts, cls, 2.1, jit=.2)
            self.blob(pts, "fl" if cls == "l" else "fr", off=(.5, .5))

    # ---- output ------------------------------------------------------------
    def svg(self, label):
        return ('<svg class="illo" viewBox="0 0 %d %d" role="img" aria-label="%s">'
                '<g class="illo-wash">%s</g><g class="illo-ink">%s</g></svg>\n') % (W, H, label, "".join(self.wash), "".join(self.lines))


SCENES = {}


def scene(name, label):
    def deco(fn):
        SCENES[name] = (fn, label)
        return fn
    return deco


GROUND = 150

# ---------------------------------------------------------------- the method
@scene("circle", "Friends in a loose ring of colour around the person at the center")
def _(s):
    s.circle_of(120, 88, 52, n=6, s=.8)
    s.star(120, 20, 5)


@scene("people", "A small group of friends standing together")
def _(s):
    for i, (x, sz, c) in enumerate([(54, .85, "w"), (86, 1.0, "c"), (120, 1.15, "r"), (154, 1.0, "l"), (186, .85, "s")]):
        s.person(x, 104 - (sz - .85) * 12, sz, c, 2.2 if c == "r" else 2.0)
    s.line([(30, 136), (80, 133), (130, 136), (210, 133)], "g", 2.0)
    s.line([(60, 142), (120, 140), (180, 142)], "g", 1.6)


@scene("person", "The person at the center, arms raised, under David's sun")
def _(s):
    s.zia(120, 44, 13)
    s.person(120, 104, 1.9, "r", 2.6)
    s.heart(68, 96, 7, "r")
    s.heart(172, 92, 6, "r")
    s.line([(40, 146), (90, 142), (150, 145), (200, 141)], "g", 2.0)


@scene("stone", "Stones by the water, a still place to begin")
def _(s):
    s.waves(20, 220, 96, "s", n=3, gap=7)
    s.stone(92, 128, 30, 13)
    s.stone(138, 132, 20, 10)
    s.stone(170, 138, 11, 6)
    s.stone(56, 140, 12, 6)
    s.loop(186, 40, 12, cls="l", wash="fl")


@scene("knot", "Two circles joined, held together by agreement")
def _(s):
    s.loop(98, 86, 38, cls="w", w=2.6)
    s.loop(142, 86, 38, cls="c", w=2.6)
    s.person(98, 88, .8, "k")
    s.person(142, 88, .8, "k")
    s.heart(120, 86, 6, "r")


@scene("drift", "Driftwood on a pebble beach")
def _(s):
    s.line([(30, 120), (80, 112), (140, 116), (200, 106)], "k", 3.0)
    s.line([(32, 128), (90, 121), (150, 124), (198, 114)], "k", 2.4)
    s.line([(200, 106), (214, 98)], "k", 2.2)
    s.line([(140, 116), (150, 100), (156, 92)], "k", 2.0)
    s.blob([(30, 122), (90, 112), (200, 106), (198, 116), (90, 124)], "fl")
    for (x, y, r) in [(54, 142, 6), (74, 146, 4), (110, 144, 7), (160, 142, 5), (184, 146, 4)]:
        s.stone(x, y, r, r * .6)
    s.waves(20, 220, 60, "s", n=2, gap=7)


@scene("path", "A path winding towards the sunrise over the hills")
def _(s):
    s.zia(176, 58, 11)
    s.mountains(10, 230, 96, [(70, 40), (126, 54), (196, 30)], "c")
    s.path([(40, 160), (88, 140), (120, 124), (142, 110), (160, 100)], "k")
    s.stone(36, 150, 10, 5)


@scene("cards", "A fan of cards, each with one of David's drawings")
def _(s):
    for (cx, ang, m) in [(84, -16, "sun"), (120, -2, "person"), (156, 13, "tree")]:
        R = s.card(cx, 96, 52, ang)
        c = R(0, -6)
        if m == "sun":
            s.zia(c[0], c[1], 6, w=1.6)
        elif m == "person":
            s.person(c[0], c[1] + 2, .8, "r")
        else:
            s.conifer(c[0], c[1] + 14, 28, "c", 1.7)
    s.line([(60, 150), (120, 146), (180, 150)], "g", 1.6)


@scene("book", "An open book, with the circle drawn on its page")
def _(s):
    s.book(120, 100, 52)
    s.circle_of(92, 82, 13, n=5, s=.3, ring=False, csz=.4)
    s.loop(92, 82, 13, cls="w", w=1.5)
    s.feather(176, 52, 18)


@scene("tree", "Tall conifers on the shore")
def _(s):
    s.conifer(80, 146, 96)
    s.conifer(122, 146, 120)
    s.conifer(160, 146, 78)
    s.madrona(186, 146, 70)
    s.line([(30, 148), (120, 145), (220, 149)], "g", 2.0)
    s.waves(30, 210, 158, "s", n=1)


@scene("shell", "A tide pool with a shell, stones and still water")
def _(s):
    s.loop(120, 104, 84, 38, cls="g", w=2.4, wash="fs")
    s.waves(64, 176, 98, "w", n=2, gap=8, amp=1.2)
    s.shell(98, 118, 14)
    s.stone(156, 116, 12, 7)
    s.stone(66, 92, 8, 5)
    s.leaf(170, 88, 10, 20)


@scene("leaf", "An arbutus tree, leaning out over the water")
def _(s):
    s.madrona(100, 146, 120)
    s.waves(130, 230, 132, "s", n=3, gap=7)
    s.leaf(186, 54, 12, -20)
    s.leaf(204, 74, 9, 30)
    s.line([(20, 146), (80, 143), (130, 147)], "g", 2.0)


@scene("ring", "A loose ring of colour, held open for the person at the center")
def _(s):
    s.circle_of(120, 90, 54, n=8, s=.62, gaps=False)


@scene("wave", "Waves moving in, and a stone that stays")
def _(s):
    s.waves(16, 224, 80, "s", n=5, gap=11, amp=3.2, step=24)
    s.stone(120, 146, 26, 10)


@scene("heart", "Two friends with a heart between them")
def _(s):
    s.person(80, 100, 1.3, "w")
    s.person(160, 100, 1.3, "r", 2.4)
    s.heart(120, 66, 13, "r")
    s.line([(40, 140), (120, 137), (200, 140)], "g", 2.0)


@scene("lantern", "A lantern on a stone, lit for whoever comes")
def _(s):
    s.stone(120, 140, 36, 11)
    s.lantern(120, 128, 30)
    for (x, y, r) in [(40, 30, 3.5), (200, 38, 4), (176, 20, 2.8), (64, 54, 2.6)]:
        s.star(x, y, r, wash=None, w=1.4)


@scene("sun", "David's sun over the person at the center, arms raised to it")
def _(s):
    s.zia(120, 54, 22, ray="l", w=2.6)
    s.person(120, 124, 1.25, "r", 2.4)
    s.cloud(52, 44, 44, 18)
    s.cloud(194, 70, 38, 15)
    s.line([(40, 152), (120, 148), (200, 152)], "g", 2.0)


@scene("enroll", "New friends coming in from every direction to join the circle")
def _(s):
    s.loop(120, 86, 34, cls="w", w=2.4, wash="fs")
    s.person(120, 88, 1.0, "r", 2.4)
    s.arrow((28, 86), (78, 86), "c")
    s.arrow((212, 86), (162, 86), "l")
    s.arrow((120, 10), (120, 44), "w")
    s.arrow((120, 162), (120, 128), "c")
    s.person(26, 58, .6, "c")
    s.person(214, 58, .6, "l")
    s.person(160, 26, .6, "w")
    s.person(162, 148, .6, "c")


@scene("foot", "Footprints stepping out across the stones")
def _(s):
    s.waves(10, 230, 118, "s", n=3, gap=9)
    for i, (x, y) in enumerate([(40, 156), (70, 140), (102, 126), (134, 108), (166, 92)]):
        s.stone(x, y + 3, 17, 8)
        s.foot(x + (4 if i % 2 else -4), y + (1 if i % 2 else -1), 2.1, "w", ang=62)
    s.zia(200, 40, 10)


@scene("feather", "A feather and a few stones, for a story told slowly")
def _(s):
    s.feather(116, 74, 46, -25)
    s.stone(90, 140, 18, 8)
    s.stone(128, 144, 12, 6)
    s.stone(156, 146, 7, 4)


@scene("cloud", "A cloud of dreams over the person at the center")
def _(s):
    s.cloud(120, 54, 120, 50)
    s.person(120, 122, 1.2, "r", 2.4)
    s.star(98, 50, 5)
    s.heart(132, 52, 6, "r")


@scene("hearts", "Hearts gathered around the person at the center")
def _(s):
    s.person(120, 96, 1.4, "r", 2.4)
    for (x, y, sz) in [(60, 60, 8), (178, 56, 9), (52, 116, 6), (188, 118, 7), (120, 36, 6)]:
        s.heart(x, y, sz, "r")


@scene("house", "A home, with friends at the door")
def _(s):
    s.house(120, 140, 30)
    s.person(68, 118, .9, "w")
    s.person(172, 118, .9, "r", 2.2)
    s.conifer(206, 142, 50)
    s.line([(24, 142), (120, 140), (220, 143)], "g", 2.0)


@scene("cup", "A cup of coffee, the smallest invitation")
def _(s):
    s.line([(92, 92), (96, 138), (144, 138), (148, 92)], "w", 2.4)
    s.loop(120, 92, 28, 6, cls="w", w=2.2, wash="fl")
    s.loop(156, 112, 9, 12, cls="w", w=2.2)
    for x in (108, 122, 136):
        s.line([(x, 80), (x - 4, 70), (x + 3, 60), (x - 1, 48)], "g", 1.6)
    s.line([(70, 142), (120, 140), (170, 142)], "g", 2.0)


@scene("arrow", "An arrow pointing the way forward")
def _(s):
    s.arrow((40, 120), (196, 70), "w", 2.6, 12)
    s.zia(206, 46, 9)


# ---------------------------------------------------------------- scenes for particular pages
@scene("about", "Friends gathered in a loose ring of colour around the person at the center, under the sun")
def _(s):
    s.circle_of(120, 96, 50, n=6, s=.78)
    s.zia(206, 30, 9)
    s.waves(10, 70, 26, "s", n=2, gap=6)


@scene("david", "A planner at a big sheet of paper, drawing a PATH in coloured markers")
def _(s):
    s.easel(140, 152, 46)
    s.person(54, 108, 1.15, "k")
    s.line([(74, 98), (90, 92)], "w", 2.2)
    s.line([(24, 154), (120, 152), (216, 155)], "g", 2.0)


@scene("agreements", "Two joined circles of friends, holding to what they agreed")
def _(s):
    s.loop(92, 86, 46, cls="w", w=2.6)
    s.loop(148, 86, 46, cls="c", w=2.6)
    s.person(120, 88, 1.1, "r", 2.4)
    for (x, y, c) in [(62, 66, "w"), (62, 110, "l"), (178, 66, "c"), (178, 110, "s")]:
        s.person(x, y, .62, c)


@scene("safety", "A lantern held up in a ring of friends, at night")
def _(s):
    s.circle_of(120, 104, 46, n=6, s=.6, center=False)
    s.lantern(120, 124, 20)
    for (x, y, r) in [(26, 26, 3.5), (210, 22, 4), (182, 40, 2.8), (52, 46, 2.6)]:
        s.star(x, y, r, wash=None, w=1.4)


@scene("connections", "Small circles linked to one another, like threads across a community")
def _(s):
    nodes = [(56, 60, "w"), (120, 44, "c"), (184, 66, "l"), (84, 122, "s"), (156, 124, "w")]
    for i, (x, y, c) in enumerate(nodes):
        for (x2, y2, _) in nodes[i + 1:]:
            if abs(x - x2) + abs(y - y2) < 140:
                s.line([(x, y), ((x + x2) / 2 + s.j(6), (y + y2) / 2 + s.j(6)), (x2, y2)], "g", 1.4, dash="2 4")
    for (x, y, c) in nodes:
        s.loop(x, y, 19, cls=c, w=2.2, wash="fs")
        s.person(x, y + 1, .55, "r" if (x, y) == (120, 44) else "k", 1.6)


@scene("credits", "A cairn of stones on the shore, with a feather")
def _(s):
    s.cairn(110, 150, 1.6, "l")
    s.feather(176, 112, 22, -60)
    s.waves(130, 230, 150, "s", n=2, gap=7)


@scene("directions", "A path that forks towards a home, a workplace and the trees")
def _(s):
    s.path([(120, 166), (120, 128), (112, 104)], "k")
    s.path([(112, 104), (70, 80), (54, 70)], "k")
    s.path([(112, 104), (150, 82), (184, 70)], "k")
    s.path([(112, 104), (118, 70), (124, 52)], "k")
    s.house(54, 66, 14)
    s.straight([(170, 66), (170, 40), (200, 40), (200, 66)], "k", 2)
    s.straight([(166, 40), (185, 28), (204, 40)], "c", 2.2)
    s.straight([(180, 66), (180, 54), (190, 54), (190, 66)], "k", 1.6)
    s.conifer(118, 50, 34)
    s.conifer(134, 52, 26)
    s.person(120, 140, .8, "r", 2.2)


@scene("agendas", "A sheet for the meeting, a cup of coffee and a pencil")
def _(s):
    s.checklist(70, 40, 40, rows=3, done=0)
    s.line([(150, 112), (153, 140), (180, 140), (183, 112)], "w", 2.2)
    s.loop(166, 112, 17, 4, cls="w", w=2.0, wash="fl")
    for x in (160, 172):
        s.line([(x, 104), (x - 3, 96), (x + 2, 88)], "g", 1.4)
    s.straight([(150, 60), (196, 30)], "l", 3.2)
    s.straight([(196, 30), (202, 26)], "k", 2.2)


@scene("checklists", "A done list, with ticks in the boxes")
def _(s):
    s.checklist(78, 30, 42, rows=3, done=2)
    s.person(196, 96, .9, "r", 2.2)
    s.heart(40, 70, 7, "r")


@scene("orientation", "A first step onto the path, with the sun ahead")
def _(s):
    s.path([(60, 164), (100, 134), (140, 116), (190, 98)], "k")
    s.person(66, 120, 1.05, "r", 2.4)
    s.zia(196, 50, 12)
    s.mountains(120, 236, 96, [(160, 22), (210, 30)], "c")


@scene("team-training", "A team sitting in a circle, learning together")
def _(s):
    s.loop(120, 104, 40, 18, cls="g", w=2.2, wash="fl")
    for i, c in enumerate(["w", "c", "l", "s", "w", "c"]):
        a = math.radians(-160 + 140 * i / 5)
        s.person(120 + 74 * math.cos(a), 92 + 40 * math.sin(a), .72, c)
    s.person(120, 138, .72, "k")
    s.book(120, 104, 12, "w")


@scene("train-the-trainer", "One trainer at the sheet, three more learning to lead")
def _(s):
    s.easel(70, 150, 40)
    s.person(130, 106, 1.0, "k")
    for (x, c) in [(166, "w"), (196, "c"), (224, "l")]:
        s.person(x, 120, .72, c)
    s.line([(20, 152), (120, 150), (232, 153)], "g", 2.0)


@scene("worksheets", "A worksheet and a pencil, ready to fill in")
def _(s):
    s.card(110, 92, 92, -4)
    for k in range(4):
        yy = 66 + k * 16
        s.straight([(86, yy), (138, yy - 3)], "g", 1.4)
    s.zia(132, 46, 5, w=1.4)
    s.straight([(158, 140), (196, 70)], "l", 3.4)
    s.straight([(196, 70), (199, 63)], "k", 2.2)


@scene("map", "The whole journey: eight stepping stones on a winding path to the sun")
def _(s):
    pts = [(24, 150), (64, 138), (100, 146), (132, 126), (112, 100), (146, 84), (182, 92), (200, 66), (184, 42)]
    s.path(pts, "k", dash="1 5")
    cols = ["w", "c", "l", "s", "w", "c", "l", "s"]
    for i, (x, y) in enumerate(pts[:8]):
        s.loop(x, y, 7, cls=cols[i], w=2.0, wash="fs")
    s.person(24, 120, .8, "r", 2.2)
    s.zia(200, 28, 10)


@scene("metaphor", "Eight boats tied stern to stern around a star, a raft on still water")
def _(s):
    s.waves(10, 230, 150, "s", n=2, gap=7)
    cols = ["w", "c", "l", "s", "w", "c", "l", "s"]
    for i in range(8):
        a = -90 + 45 * i
        r = 44
        cx = 120 + r * math.cos(math.radians(a))
        cy = 84 + r * .8 * math.sin(math.radians(a))
        s.hull(cx, cy, 36, a, cols[i], wash="fs")
    s.loop(120, 84, 22, 17, cls="g", w=1.6, dash="2 4")
    s.star(120, 84, 9, "l")


@scene("philosophy", "An arbutus tree with deep roots among the stones")
def _(s):
    s.madrona(110, 120, 100)
    for pts in [[(110, 120), (96, 136), (78, 146)], [(112, 120), (120, 140), (138, 154)], [(110, 120), (106, 146)]]:
        s.line(pts, "k", 1.6)
    s.line([(24, 121), (110, 119), (216, 122)], "g", 2.0)
    s.stone(60, 136, 10, 5)
    s.stone(168, 140, 13, 6)


@scene("plan", "A path from where we stand, past the stones, towards the sun")
def _(s):
    s.zia(184, 46, 14)
    s.mountains(80, 236, 94, [(130, 30), (196, 26)], "c")
    s.path([(40, 160), (80, 140), (110, 124), (140, 108)], "k")
    s.stone(40, 146, 14, 7)
    s.person(40, 118, .9, "r", 2.2)
    for (x, y) in [(84, 132), (116, 116)]:
        s.loop(x, y, 5, cls="w", w=1.8, wash="fs")


@scene("vision", "The person at the center with arms raised under a big sun, dreams floating up")
def _(s):
    s.zia(120, 50, 20)
    s.person(120, 120, 1.35, "r", 2.6)
    s.cloud(46, 70, 46, 20)
    s.cloud(194, 72, 46, 20)
    s.heart(46, 68, 5, "r", wash=None, w=1.6)
    s.star(194, 70, 4.5, "l", w=1.5)
    s.line([(40, 152), (120, 148), (200, 152)], "g", 2.0)


@scene("waypoint", "A star over the hills: a positive, possible future, part way along the path")
def _(s):
    s.mountains(6, 234, 110, [(56, 36), (122, 62), (190, 44)], "c")
    s.star(122, 30, 9)
    s.straight([(122, 48), (122, 64)], "k", 1.8)
    s.path([(70, 168), (100, 146), (114, 128), (120, 112)], "k")
    s.person(64, 140, .85, "r", 2.2)
    s.zia(206, 34, 9)


@scene("now", "Where we stand today: the person at the center on the stones at the water's edge")
def _(s):
    s.waves(70, 230, 146, "s", n=2, gap=7)
    s.stone(104, 136, 34, 12)
    s.stone(156, 138, 16, 7)
    s.person(104, 104, 1.05, "r", 2.4)
    s.madrona(28, 120, 74)
    s.cloud(176, 40, 56, 20)


@scene("stronger", "Friends linked in a ring, the circle getting stronger")
def _(s):
    n = 8
    cols = ["w", "c", "l", "s"]
    pts = []
    for i in range(n):
        a = math.radians(-90 + 360 * i / n)
        pts.append((120 + 56 * math.cos(a), 88 + 50 * math.sin(a)))
    for i in range(n):
        x, y = pts[i]
        s.person(x, y, .62, cols[i % 4])
    s.loop(120, 88, 56, 50, cls="g", w=1.6, dash="3 3.5")
    s.loop(120, 88, 25, cls="w", w=2.4, wash="fs")
    s.person(120, 89, .9, "r", 2.4)


@scene("bold-step", "A bold step across the stones, footprints leading out")
def _(s):
    SCENES["foot"][0](s)
    s.person(204, 100, .8, "r", 2.2)


@scene("first-steps", "Each friend with a footprint of their own, and the date of the next meeting")
def _(s):
    for i, (x, c) in enumerate([(44, "w"), (94, "c"), (146, "l"), (196, "s")]):
        s.person(x, 92, .8, c)
        s.foot(x + 6, 132, 1.7, c, ang=8)
    s.card(120, 34, 34, 0)
    s.straight([(109, 22), (131, 22)], "r", 2.4)
    for yy in (31, 38, 45):
        for xx in (110, 117, 124, 131):
            s.loop(xx - 1, yy, .9, cls="g", w=1.3, over=0)
    s.loop(116, 38, 4, cls="r", w=1.6)


@scene("planning", "The PATH: a great arrow from today to the North Star")
def _(s):
    s.line([(26, 92), (60, 70), (120, 58), (182, 54)], "k", 2.4)
    s.line([(26, 104), (60, 122), (120, 128), (182, 124)], "k", 2.4)
    s.straight([(182, 40), (218, 88), (182, 136)], "k", 2.4)
    s.blob([(26, 92), (120, 58), (182, 54), (182, 40), (218, 88), (182, 136), (182, 124), (120, 128), (26, 104)], "fs")
    s.zia(196, 88, 8, w=1.8)
    for (x, c) in [(66, "w"), (104, "c"), (142, "l")]:
        s.loop(x, 92, 9, cls=c, w=2.0)
    s.person(34, 98, .6, "r", 2.0)
    s.star(206, 22, 6)


@scene("roles", "Friends in many colours, each with a part to play, the person at the center among them")
def _(s):
    SCENES["people"][0](s)
    for (x, sym) in [(54, "heart"), (86, "lantern"), (154, "book"), (186, "leaf")]:
        if sym == "heart":
            s.heart(x, 58, 6, "r", w=1.6)
        elif sym == "lantern":
            s.lantern(x, 66, 8)
        elif sym == "book":
            s.book(x, 58, 9, "w")
        else:
            s.leaf(x, 58, 9)


@scene("coach", "A guide at the big sheet with a lantern, helping the circle find its way")
def _(s):
    s.easel(146, 150, 40)
    s.person(70, 108, 1.1, "k")
    s.lantern(36, 88, 12)
    s.line([(18, 152), (120, 150), (222, 153)], "g", 2.0)


@scene("community-partners", "A neighbourhood: homes, a shop, trees and neighbours along the street")
def _(s):
    s.house(50, 124, 16)
    s.straight([(96, 124), (96, 90), (140, 90), (140, 124)], "k", 2)
    s.straight([(92, 90), (118, 74), (144, 90)], "c", 2.2)
    s.straight([(108, 124), (108, 106), (124, 106), (124, 124)], "k", 1.6)
    s.conifer(176, 126, 52)
    s.madrona(206, 126, 46)
    s.line([(14, 126), (120, 124), (230, 127)], "g", 2.0)
    for (x, c) in [(70, "w"), (156, "l"), (34, "c")]:
        s.person(x, 148, .6, c)
    s.person(120, 148, .65, "r", 2.0)


@scene("family", "A home, with family at the door and a heart over the roof")
def _(s):
    s.house(120, 142, 30)
    s.heart(120, 44, 9, "r")
    s.person(64, 118, 1.0, "w")
    s.person(176, 118, 1.0, "c")
    s.person(84, 130, .6, "r", 2.0)
    s.line([(24, 144), (120, 142), (220, 145)], "g", 2.0)


@scene("sharing", "Friends passing a lantern hand to hand, so no one carries it all")
def _(s):
    cols = ["w", "c", "l", "s", "w"]
    for i, x in enumerate([36, 78, 120, 162, 204]):
        s.person(x, 110, .9, cols[i])
    s.lantern(141, 82, 9)
    for (a, b) in [((52, 98), (64, 92)), ((94, 92), (106, 98))]:
        s.line([a, ((a[0] + b[0]) / 2, a[1] - 6), b], "g", 1.4, dash="2 3")
    s.line([(18, 140), (120, 137), (222, 140)], "g", 2.0)


@scene("stories", "Friends sitting round a driftwood fire on the beach, telling stories")
def _(s):
    s.fire(120, 130, 16)
    for (x, y, c) in [(54, 118, "w"), (186, 118, "c"), (82, 96, "l"), (158, 96, "s")]:
        s.person(x, y, .8, c)
    s.waves(10, 230, 156, "s", n=2, gap=6)
    for (x, y, r) in [(30, 26, 3.5), (210, 22, 4), (120, 18, 3)]:
        s.star(x, y, r, wash=None, w=1.4)


@scene("teachers", "A grove of tall trees, the elders this work grew from")
def _(s):
    s.conifer(56, 146, 80)
    s.conifer(92, 146, 110)
    s.madrona(132, 146, 84)
    s.conifer(184, 146, 100)
    s.person(206, 138, .55, "r", 1.8)
    s.line([(20, 148), (120, 145), (226, 149)], "g", 2.0)


@scene("training", "A circle learning together at the big sheet of paper")
def _(s):
    s.easel(120, 120, 38)
    for (x, y, c) in [(40, 136, "w"), (74, 148, "c"), (166, 148, "l"), (200, 136, "s")]:
        s.person(x, y, .66, c)
    s.person(120, 150, .66, "k")


@scene("training-plan", "A path of sessions, one stone after another")
def _(s):
    s.path([(26, 140), (70, 120), (116, 124), (160, 100), (206, 84)], "k")
    for i, (x, y) in enumerate([(26, 140), (70, 120), (116, 124), (160, 100), (206, 84)]):
        s.stone(x, y, 10, 6, ["g", "g", "g", "g", "l"][i], "fl" if i == 4 else "fg")
    s.book(80, 56, 20, "w")
    s.zia(194, 40, 9)


def main():
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        if old.endswith(".svg"):
            os.remove(os.path.join(OUT, old))
    for i, (name, (fn, label)) in enumerate(sorted(SCENES.items())):
        sc = Scene(name, seed=sum(map(ord, name)) * 7 + 3)
        fn(sc)
        with open(os.path.join(OUT, name + ".svg"), "w") as f:
            f.write(sc.svg(label))
    print("wrote %d drawings to %s" % (len(SCENES), os.path.normpath(OUT)))


if __name__ == "__main__":
    main()
