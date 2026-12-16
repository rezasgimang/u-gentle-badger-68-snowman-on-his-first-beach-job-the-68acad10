// "First Shift, Totally Not Melting" — a snowman on his first day as a
// beach ice-cream seller, beaming and giving a thumbs-up while he melts.
// One frozen moment: the top scoop is sliding off his cone mid-air, a drip
// hangs off his carrot nose, one coal eye is sliding down his face, and a
// glossy puddle is already spreading at his feet — and he is PROUD of it.
// Every pixel is computed here from shapes, gradients and seeded dust —
// no image assets, no network. Writes one 1024x1024 PNG.
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---- tunable knobs (candidate variants tweak these) ----
const SLIDE = 28;          // how far the top scoop has slid off the cone, px
const SLIDE_TILT = 0.42;   // its tilt as it goes
const DRIP = 1.0;          // melt-drip length multiplier
const PUDDLE = 1.0;        // puddle spread multiplier
const SUN_GLOW = 1.0;      // golden sun glow strength

const S = 1024, SS = 2, BS = S * SS;
const px = new Float32Array(BS * BS * 3);

type C = [number, number, number];
const rgb = (h: string): C => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const lerp = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

let s = 16122026;
const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

function dab(x: number, y: number, c: C, a: number) {
  if (x < 0 || y < 0 || x >= BS || y >= BS || a <= 0) return;
  const i = (y * BS + x) * 3, k = Math.min(1, a);
  px[i] = px[i] * (1 - k) + c[0] * k;
  px[i + 1] = px[i + 1] * (1 - k) + c[1] * k;
  px[i + 2] = px[i + 2] * (1 - k) + c[2] * k;
}

const rot = (x: number, y: number, cx: number, cy: number, a: number): [number, number] => {
  const dx = x - cx, dy = y - cy, co = Math.cos(a), si = Math.sin(a);
  return [cx + dx * co - dy * si, cy + dx * si + dy * co];
};

function fill(pts: [number, number][], col: C | ((t: number) => C), alpha = 1) {
  const P = pts.map(([x, y]) => [x * SS, y * SS] as [number, number]);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const xa = Math.max(0, Math.floor(x0)), xb = Math.min(BS - 1, Math.ceil(x1));
  const ya = Math.max(0, Math.floor(y0)), yb = Math.min(BS - 1, Math.ceil(y1));
  for (let y = ya; y <= yb; y++) {
    const xs: number[] = [];
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, yi] = P[i], [xj, yj] = P[j];
      if ((yi > y) !== (yj > y)) xs.push(xi + ((y - yi) / (yj - yi)) * (xj - xi));
    }
    xs.sort((a, b) => a - b);
    const t = (y - y0) / Math.max(1, y1 - y0);
    const c = typeof col === "function" ? col(t) : col;
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const from = Math.max(xa, Math.ceil(xs[k])), to = Math.min(xb, Math.floor(xs[k + 1]));
      for (let x = from; x <= to; x++) dab(x, y, c, alpha);
    }
  }
}

function oval(cx: number, cy: number, rx: number, ry: number, tilt = 0, n = 64): [number, number][] {
  const out: [number, number][] = [], co = Math.cos(tilt), si = Math.sin(tilt);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
    out.push([cx + ex * co - ey * si, cy + ex * si + ey * co]);
  }
  return out;
}

function blob(pts: [number, number][], tight = 0.22): [number, number][] {
  const out: [number, number][] = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1: [number, number] = [p1[0] + (p2[0] - p0[0]) * tight, p1[1] + (p2[1] - p0[1]) * tight];
    const c2: [number, number] = [p2[0] - (p3[0] - p1[0]) * tight, p2[1] - (p3[1] - p1[1]) * tight];
    for (let k = 0; k < 14; k++) {
      const t = k / 14, u = 1 - t;
      out.push([
        u ** 3 * p1[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * p2[0],
        u ** 3 * p1[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * p2[1],
      ]);
    }
  }
  return out;
}

function line(pts: [number, number][], w: number, col: C, alpha = 1) {
  const r = (w / 2) * SS;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const steps = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) * SS / 2));
    for (let k = 0; k <= steps; k++) {
      const cx = (ax + (bx - ax) * (k / steps)) * SS, cy = (ay + (by - ay) * (k / steps)) * SS;
      for (let y = Math.floor(cy - r); y <= cy + r; y++)
        for (let x = Math.floor(cx - r); x <= cx + r; x++)
          if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) dab(x, y, col, alpha);
    }
  }
}
const arcPts = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 48): [number, number][] => {
  const p: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  return p;
};
const vgrad = (top: string, bot: string) => (t: number) => lerp(rgb(top), rgb(bot), t);

// ============ background: bright beach, big sun upper right ============
for (let y = 0; y < BS; y++) for (let x = 0; x < BS; x++) {
  const lx = x / SS, ly = y / SS;
  let c: C;
  if (ly < 430) { // sky
    c = lerp(rgb("#6fc3e8"), rgb("#d8f2fb"), ly / 430);
  } else if (ly < 560) { // sea
    c = lerp(rgb("#27b3a4"), rgb("#157f96"), (ly - 430) / 130);
  } else { // sand
    c = lerp(rgb("#f9e0a2"), rgb("#e9bd72"), (ly - 560) / 464);
  }
  const gx = lx - 838, gy = ly - 148;
  const glow = Math.max(0, 1 - Math.hypot(gx, gy) / 620);
  c = lerp(c, rgb("#ffd98a"), glow * glow * 0.5 * SUN_GLOW);
  const i = (y * BS + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
// sun disc + halo
fill(oval(838, 148, 150, 150), rgb("#ffe9a8"), 0.35);
fill(oval(838, 148, 96, 96), rgb("#fff3c4"));
fill(oval(838, 148, 74, 74), rgb("#fffbe0"));
// sun rays (short, soft)
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2 + 0.2;
  line([[838 + Math.cos(a) * 108, 148 + Math.sin(a) * 108], [838 + Math.cos(a) * 138, 148 + Math.sin(a) * 138]], 10, rgb("#fff3c4"), 0.5);
}
// sea sparkle + wave lines
for (let i = 0; i < 60; i++) {
  const x = rnd() * 1024, y = 440 + rnd() * 110;
  fill(oval(x, y, 3 + rnd() * 10, 2 + rnd() * 4), rgb("#eafcff"), 0.25 + rnd() * 0.4);
}
for (const wy of [462, 500, 538]) {
  const pts: [number, number][] = [];
  for (let x = 0; x <= 1024; x += 32) pts.push([x, wy + Math.sin(x / 90 + wy) * 7]);
  line(pts, 5, rgb("#bfeef2"), 0.55);
}
// sand speckles
for (let i = 0; i < 260; i++) {
  const x = rnd() * 1024, y = 580 + rnd() * 430;
  fill(oval(x, y, 2 + rnd() * 5, 2 + rnd() * 4), rgb(rnd() < 0.5 ? "#d9a860" : "#fff0c0"), 0.3 + rnd() * 0.35);
}
// soft ground shadow under the snowman
fill(oval(512, 972, 300, 42), rgb("#8a6a35"), 0.35);

// ============ ice-cream cart, left edge, cropped (the "beach job") ============
// cart body
fill(blob([[0, 700], [118, 690], [250, 700], [262, 1000], [0, 1000]]), vgrad("#fdf3e0", "#e8cfa0"));
fill(blob([[0, 700], [118, 690], [250, 700], [252, 742], [0, 742]]), rgb("#e4572e")); // red trim
// striped awning above the cart
for (let i = 0; i < 6; i++) {
  const x0 = i * 46, x1 = x0 + 46;
  fill([[x0, 612], [x1, 612], [x1 + 12, 668], [x0 + 12, 668]], rgb(i % 2 ? "#fdf3e0" : "#e4572e"));
}
line([[0, 668], [268, 668]], 5, rgb("#b23a1d"));
// three tubs of ice cream on the cart
const tub = (cx: number, col: string) => {
  fill(oval(cx, 676, 34, 12), rgb(col));
  fill(blob([[cx - 34, 676], [cx + 34, 676], [cx + 30, 716], [cx - 30, 716]]), rgb("#ffffff"), 0.9);
  fill(oval(cx, 676, 26, 8), rgb(col), 0.95);
};
tub(52, "#ff8fb3"); tub(140, "#8fe0b0"); tub(224, "#c89b6a");

// ============ the puddle (already spreading at his feet) ============
fill(oval(512, 988, 330 * PUDDLE, 52), rgb("#a8d8ee"), 0.95);
fill(oval(760, 1000, 150 * PUDDLE, 34), rgb("#a8d8ee"), 0.9);
fill(oval(300, 1002, 120 * PUDDLE, 28), rgb("#a8d8ee"), 0.9);
fill(oval(470, 980, 200, 18), rgb("#e8f6ff"), 0.8); // glossy streak
fill(oval(760, 994, 90, 10), rgb("#e8f6ff"), 0.7);

// ============ snowman body: slumped bottom ball, tilted middle ============
const snow = vgrad("#ffffff", "#dceef7");
const snowShade = vgrad("#f4fbff", "#c3dcee");
// bottom ball, slumped wide, sagging to the right into the puddle
fill(blob([[512, 700], [700, 716], [756, 800], [742, 920], [660, 968], [512, 978], [360, 968], [282, 920], [268, 800], [324, 716]]), snow);
// cool shade on the lower right of the bottom ball
fill(blob([[640, 800], [756, 800], [742, 920], [660, 968], [560, 960], [600, 860]]), rgb("#bcd9ea"), 0.5);
// middle ball, tilted a touch, leaning on the slump
fill(blob([[512, 520], [660, 536], [700, 640], [668, 760], [512, 786], [356, 760], [324, 640], [364, 536]]), snowShade);
// melt stream running down the middle ball
fill(blob([[560, 560], [584, 566], [576, 660], [592, 720], [566, 726], [556, 660], [544, 600]]), rgb("#bfe3f4"), 0.85);
fill(oval(580, 728, 10, 16), rgb("#bfe3f4"), 0.9); // drip at the end of the stream

// ============ striped beach-seller apron ============
fill(blob([[512, 600], [640, 616], [664, 760], [640, 880], [512, 900], [384, 880], [360, 760], [384, 616]]), rgb("#fdf3e0"));
for (let i = 0; i < 7; i++) { // red vertical stripes
  const x = 400 + i * 36;
  fill([[x, 620], [x + 18, 620], [x + 18, 880], [x, 880]], rgb("#e4572e"), 0.85);
}
// apron pocket with a tiny spoon
fill(blob([[472, 760], [552, 760], [544, 830], [480, 830]]), rgb("#e4572e"), 0.9);
line([[512, 762], [512, 826]], 5, rgb("#fdf3e0"), 0.8);
fill(oval(512, 756, 10, 7), rgb("#c9c9c9"));
// coal buttons, one sliding loose
fill(oval(512, 650, 13, 13), rgb("#222222"));
fill(oval(528, 706, 13, 13), rgb("#222222"));
fill(oval(560, 758, 11, 11), rgb("#222222"), 0.9);

// ============ stick arms: left thumbs-up, right holds the cone ============
// left arm up high, thumb up — the proud thumbs-up
line([[368, 640], [300, 540], [252, 452]], 20, rgb("#7a4a22"));
line([[368, 640], [300, 540], [252, 452]], 12, rgb("#8a5a30"));
// twig hand: round fist + thumb sticking straight up
fill(oval(250, 448, 30, 28), rgb("#8a5a30"));
fill(oval(228, 440, 14, 12), rgb("#8a5a30")); // curled fingers bump
fill(oval(272, 442, 14, 12), rgb("#8a5a30"));
line([[254, 428], [258, 384]], 16, rgb("#8a5a30")); // the thumb
fill(oval(258, 380, 12, 15), rgb("#8a5a30"));
fill(oval(262, 372, 6, 7), rgb("#c9a06a"), 0.9); // thumb tip highlight
// right arm reaching out to the cone
line([[656, 650], [730, 580], [788, 540]], 20, rgb("#7a4a22"));
line([[656, 650], [730, 580], [788, 540]], 12, rgb("#8a5a30"));
fill(oval(792, 536, 24, 22), rgb("#8a5a30")); // hand gripping the cone

// ============ the cone: triple scoop, top one sliding off mid-air ============
// waffle cone (held up at the right)
fill(blob([[752, 560], [836, 560], [812, 660], [776, 660]]), vgrad("#e8b96f", "#b57e35"));
line([[766, 580], [822, 620]], 5, rgb("#b57e35"), 0.8);
line([[822, 580], [766, 620]], 5, rgb("#b57e35"), 0.8);
line([[760, 600], [828, 600]], 4, rgb("#b57e35"), 0.6);
// bottom scoop: cream, already dripping over the cone rim
fill(oval(794, 540, 62, 52), rgb("#fff3d6"));
fill(blob([[748, 566], [840, 566], [830, 600], [812, 592], [794, 612], [776, 592], [758, 600]]), rgb("#fff3d6"), 0.95);
// middle scoop: mint
fill(oval(794, 476, 56, 48), rgb("#8fe0b0"));
fill(oval(794, 476, 56, 48), rgb("#ffffff"), 0.12);
fill(oval(770, 452, 20, 12, -0.4), rgb("#d8ffe9"), 0.8); // gloss
// top scoop: strawberry pink, slid off to the right and tilting (THE moment)
const TX = 794 + SLIDE, TY = 414 - 26;
fill(oval(TX, TY, 52, 44, SLIDE_TILT), rgb("#ff8fb3"));
fill(oval(TX - 10, TY - 12, 18, 10, SLIDE_TILT), rgb("#ffc2d4"), 0.85); // gloss
// pink drips falling from the sliding scoop
fill(oval(TX + 26, TY + 40, 7, 12 * DRIP), rgb("#ff8fb3"));
fill(oval(TX + 40, TY + 62, 5, 9 * DRIP), rgb("#ff8fb3"), 0.9);
fill(oval(TX - 30, TY + 34, 6, 10 * DRIP), rgb("#ff8fb3"), 0.9);
// a pink blob that already fell, mid-air below the cone
fill(oval(884, 700, 16, 20), rgb("#ff8fb3"), 0.95);
fill(oval(884, 726, 6, 10), rgb("#ff8fb3"), 0.9);
// cherry on the sliding scoop, about to go too
fill(oval(TX - 6, TY - 46, 12, 11), rgb("#e83a4e"));
line([[TX - 6, TY - 56], [TX + 4, TY - 68]], 4, rgb("#3f7a3a"));

// ============ head (the face is the centre of the frame) ============
fill(oval(512, 400, 152, 148), snow);
fill(oval(512, 400, 152, 148), rgb("#ffffff"), 0.25);
// warm sunlit rim on the right side of the head
fill(oval(600, 380, 90, 110, 0.3), rgb("#ffe9a8"), 0.22);
// ---- eyes: right wide and bright, left coal eye SLIDING down his face ----
fill(oval(576, 372, 26, 30), rgb("#222222")); // right eye
fill(oval(586, 362, 9, 11), rgb("#ffffff")); // highlight
fill(oval(586, 362, 9, 11), rgb("#ffffff"), 0.95);
line(arcPts(576, 366, 34, 38, Math.PI * 1.1, Math.PI * 1.9), 7, rgb("#c9a06a")); // brow
// left eye, slipped: melt trail + the coal dot lower than it should be
fill(blob([[440, 372], [462, 372], [458, 420], [442, 420]]), rgb("#9db8c9"), 0.7); // melt streak
fill(oval(450, 428, 22, 24), rgb("#222222")); // slipped coal eye
fill(oval(458, 420, 7, 8), rgb("#ffffff"), 0.9); // its highlight, still brave
// ---- drooping carrot nose, with a drip hanging off its tip ----
fill(blob([[512, 408], [548, 430], [600, 470], [556, 486], [512, 452]]), vgrad("#ff9f2e", "#e06a12"));
fill(oval(604, 472, 6, 10 * DRIP), rgb("#bfe3f4"), 0.95); // melt drip on the nose tip
fill(oval(604, 486 + 8 * DRIP, 4, 7 * DRIP), rgb("#bfe3f4"), 0.9);
// ---- big proud smile ----
line(arcPts(512, 452, 62, 44, Math.PI * 0.12, Math.PI * 0.88), 11, rgb("#3a2a1a"));
for (let i = 0; i < 5; i++) { // coal-dot smile beads
  const a = Math.PI * (0.2 + i * 0.15);
  fill(oval(512 + Math.cos(a) * 62, 452 + Math.sin(a) * 44, 7, 7), rgb("#3a2a1a"));
}
// blush, sun-kissed
fill(oval(396, 452, 30, 16, 0.25), rgb("#ffb3a0"), 0.55);
fill(oval(628, 452, 30, 16, -0.25), rgb("#ffb3a0"), 0.55);

// ============ straw boater hat, tilted, dripping off the brim ============
const hatPts: [number, number][] = [
  [512, 252], [640, 258], [684, 292], [668, 306], [512, 316], [356, 306], [340, 292], [384, 258],
].map(([x, y]) => rot(x, y, 512, 290, -0.1));
fill(blob(hatPts), vgrad("#f2d38a", "#d9ac55")); // brim
fill(blob([[452, 262], [572, 262], [566, 196], [458, 196]].map(([x, y]) => rot(x, y, 512, 290, -0.1))), vgrad("#f7dd9e", "#dfb45e")); // crown
fill(blob([[452, 246], [572, 246], [570, 266], [454, 266]].map(([x, y]) => rot(x, y, 512, 290, -0.1))), rgb("#e4572e")); // hat band
// melt drip falling off the hat brim
fill(oval(664, 318, 6, 12 * DRIP), rgb("#bfe3f4"), 0.95);
fill(oval(664, 336 + 8 * DRIP, 4, 8 * DRIP), rgb("#bfe3f4"), 0.9);
// a drip off the left brim too
fill(oval(356, 312, 5, 10 * DRIP), rgb("#bfe3f4"), 0.9);

// ============ sparkles: gloss on scoops, sun glints on the puddle ============
const star = (cx: number, cy: number, r: number, col: string, a = 0.9) => {
  fill([[cx, cy - r], [cx + r * 0.22, cy - r * 0.22], [cx + r, cy], [cx + r * 0.22, cy + r * 0.22],
        [cx, cy + r], [cx - r * 0.22, cy + r * 0.22], [cx - r, cy], [cx - r * 0.22, cy - r * 0.22]], rgb(col), a);
};
star(830, 380, 18, "#ffffff");
star(770, 500, 14, "#ffffff");
star(470, 970, 16, "#ffffff", 0.8);
star(740, 990, 12, "#ffffff", 0.7);
star(900, 220, 16, "#fffbe0");
// floating melt motes / sea spray catching the light
for (let i = 0; i < 46; i++) {
  const x = 120 + rnd() * 784, y = 100 + rnd() * 700;
  fill(oval(x, y, 2 + rnd() * 6, 2 + rnd() * 5), rgb("#ffffff"), 0.3 + rnd() * 0.5);
}

// ============ downsample + hand-encoded PNG ============
const raw = Buffer.alloc(S * (1 + S * 3));
for (let y = 0; y < S; y++) {
  raw[y * (1 + S * 3)] = 0;
  for (let x = 0; x < S; x++) {
    for (let ch = 0; ch < 3; ch++) {
      let sum = 0;
      for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++)
        sum += px[((y * SS + dy) * BS + x * SS + dx) * 3 + ch];
      raw[y * (1 + S * 3) + 1 + x * 3 + ch] = Math.round(sum / (SS * SS));
    }
  }
}
const table = new Int32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c; }
const crc = (b: Buffer) => {
  let c = 0xffffffff;
  for (const byte of b) c = table[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crcB = Buffer.alloc(4); crcB.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, crcB]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 2;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote ${join(outDir, "entry.png")} (${S}x${S}, ${png.length} bytes)`);
