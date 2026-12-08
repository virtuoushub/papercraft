import { mix, rng, shape, tracePath } from 'papercraft/lib/paperkit-2d.js';

export const C = {
  stock: '#f4e9ce',
  page: '#cccac7',
  path: '#e0cdb4',
  canal: '#547c89',
  foam: '#a8c7bd',
  berry: '#963e59',
  plum: '#583651',
  gold: '#e2ad50',
  moss: '#788452',
  ink: '#332b43',
  shade: '#656286',
  clay: '#b57c68'
};

export function oval(g, x, y, rx, ry, turn = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}

export function board(base, accent, motif = 'slats') {
  return (P) => {
    const { x0, y0, w, h } = P.box;
    P.gradient(mix(base, C.stock, 0.28), base, 0.62);
    P.parts(
      (g, ink) => {
        const rect = (x, y, a, b) => g.fillRect(x0 + x * w, y0 + y * h, a * w, b * h);
        const dot = (x, y, r) => oval(g, x0 + x * w, y0 + y * h, r * w, r * h);
        g.fillStyle = ink(mix(base, C.ink, 0.48));
        rect(0, 0.08, 1, 0.78);
        const n = motif === 'roof' ? 7 : 5;
        for (let i = 0; i < n; i++) {
          g.fillStyle = ink(mix(base, C.stock, (i % 3) * 0.1));
          rect(0, 0.11 + (i * 0.73) / n, 1, 0.64 / n);
        }
        if (motif === 'window') {
          g.fillStyle = ink(C.ink);
          rect(0.13, 0.12, 0.27, 0.64);
          rect(0.53, 0.35, 0.35, 0.41);
          g.fillStyle = ink(accent);
          rect(0.19, 0.29, 0.15, 0.36);
          rect(0.59, 0.42, 0.23, 0.27);
          g.fillStyle = ink(C.plum, 'print');
          rect(0.69, 0.42, 0.036, 0.27);
        } else {
          g.fillStyle = ink(accent);
          rect(0.11, 0.16, 0.055, 0.66);
          rect(0.83, 0.16, 0.055, 0.66);
          g.fillStyle = ink(C.stock, 'print');
          for (const x of [0.14, 0.86]) for (const y of [0.28, 0.64]) dot(x, y, 0.023);
        }
      },
      { depth: 0.64 }
    );
    if (motif === 'window') P.glow((g) => g.fillRect(x0 + 0.6 * w, y0 + 0.44 * h, 0.2 * w, 0.22 * h));
  };
}

// Six families of shoreline dressings, each with its own cut and one of six seeded prints.
export function dressing(kind, variant) {
  const r = rng(4201 + kind * 23 + variant);
  const w = [2.5, 1.6, 1.32, 1.15, 1.37, 1.7][kind] * (0.88 + 0.24 * r());
  const h = [1.35, 2.4, 2.1, 1.05, 1.82, 1.44][kind] * (0.88 + 0.24 * r());
  const skew = (r() - 0.5) * 0.22;
  const cuts = [
    [
      [0, 0],
      [0.04, 0.46],
      [0.23, 0.85],
      [0.52, 1],
      [0.81, 0.88],
      [0.98, 0.46],
      [1, 0]
    ],
    [
      [0.22, 0],
      [0, 0.58],
      [0.12, 0.72],
      [0.39, 0.42],
      [0.41, 0.91],
      [0.56, 1],
      [0.67, 0.91],
      [0.64, 0.49],
      [0.89, 0.77],
      [1, 0.66],
      [0.78, 0]
    ],
    [
      [0.36, 0],
      [0.35, 0.45],
      [0.08, 0.52],
      [0, 0.72],
      [0.21, 0.92],
      [0.43, 0.87],
      [0.57, 1],
      [0.86, 0.93],
      [1, 0.75],
      [0.91, 0.55],
      [0.64, 0.43],
      [0.63, 0]
    ],
    [
      [0, 0],
      [0, 0.77],
      [0.17, 1],
      [0.77, 1],
      [1, 0.69],
      [1, 0]
    ],
    [
      [0.24, 0],
      [0.29, 0.57],
      [0.11, 0.71],
      [0.23, 0.91],
      [0.52, 1],
      [0.87, 0.91],
      [1, 0.72],
      [0.71, 0.54],
      [0.75, 0]
    ],
    [
      [0, 0],
      [0.04, 0.47],
      [0.26, 0.89],
      [0.52, 1],
      [0.8, 0.97],
      [0.95, 0.71],
      [1, 0]
    ]
  ];
  const pts = cuts[kind].map(([u, v]) => [(u - 0.5 + skew * v) * w, v * h]);
  const base = [C.shade, C.moss, C.berry, C.clay, C.plum, C.moss][kind];
  const accent = [C.foam, C.gold, C.stock, C.gold, C.gold, C.berry][kind];
  const paint =
    kind === 3 || kind === 4
      ? board(base, accent)
      : (P) => {
          const { x0, y0, w, h } = P.box;
          const tone = mix(base, C.stock, 0.035 * variant);
          P.gradient(mix(tone, C.stock, 0.23), tone, 0.72);
          P.parts(
            (g, ink) => {
              g.fillStyle = ink(mix(base, C.ink, 0.35));
              oval(g, x0 + w * 0.65, y0 + h * 0.42, w * 0.57, h * 0.35, 0.34);
              g.fillStyle = ink(mix(tone, C.stock, 0.32));
              oval(g, x0 + w * 0.43, y0 + h * 0.51, w * 0.44, h * 0.17, 0.42);
              g.fillStyle = ink(accent);
              for (let i = 0; i < 5; i++) {
                const x = 0.19 + i * 0.15,
                  y = 0.29 + Math.sin(x * 2.9) * 0.29 + 0.025 * variant;
                oval(
                  g,
                  x0 + x * w,
                  y0 + y * h,
                  w * 0.066,
                  h * (kind === 1 ? 0.18 : 0.059),
                  kind === 0 ? 0.32 : x - 0.5
                );
              }
              g.fillStyle = ink(C.stock, 'print');
              oval(g, x0 + w * 0.53, y0 + h * 0.62, w * 0.055, h * 0.034);
            },
            { depth: 0.53 }
          );
        };
  return { pts, paint, cross: kind === 2, sway: kind === 1 || kind === 2 ? 0.025 : 0 };
}

const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => polar(r, a + ((b - a) * i) / n));
export const wheelCut = Array.from({ length: 40 }, (_, i) => polar(i % 5 < 2 ? 3.34 : 3.09, (i * Math.PI) / 20));
export const wheelHoles = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  return [...arc(2.49, a + 0.092, a + 0.69, 5), ...arc(1.02, a + 0.59, a + 0.19, 4)];
});
export const wheelPaint = (P) => {
  P.gradient(C.berry, C.plum, 0.65);
  P.parts(
    (g, ink) => {
      g.fillStyle = ink(C.clay);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        tracePath(g, [...arc(3.01, a + 0.04, a + 0.72, 5), ...arc(2.58, a + 0.72, a + 0.04, 5)]);
        g.fill();
      }
      g.fillStyle = ink(C.gold);
      oval(g, 0, 0, 0.82, 0.82);
      for (let i = 0; i < 8; i++) {
        const [x, y] = polar(2.8, (i * Math.PI) / 4 + 0.37);
        oval(g, x, y, 0.12, 0.12);
      }
      g.fillStyle = ink(C.ink);
      oval(g, 0, 0, 0.42, 0.42);
      g.fillStyle = ink(C.stock, 'print');
      oval(g, 0, 0, 0.18, 0.18);
    },
    { depth: 0.82 }
  );
};

export const rect = shape.rect;
