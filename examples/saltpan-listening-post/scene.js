import { createLife } from 'papercraft/lib/paper-life.js';
import { mix, pathLine, rgba, rng, tracePath } from 'papercraft/lib/paperkit-2d.js';
import { prismFold } from 'papercraft/lib/paperkit-3d.js';
import { createHarness } from 'papercraft/templates/popup-3d/harness.js';

// Seed domains are separate so editing a print cannot move the landmarks or change the life replay.
const SEED = 21741;
const C = {
  salt: '#d9cfb8',
  crust: '#eee2c7',
  sand: '#b99575',
  teal: '#386a6c',
  belly: '#255052',
  pale: '#7b9d8a',
  copper: '#a34f36',
  amber: '#e9ad55',
  slate: '#575971',
  ink: '#392c2e',
  leak: '#965b44'
};
const H = createHarness({
  bounds: { x0: -48, x1: 48, z0: -53, z1: 37 },
  ground: C.salt,
  stock: '#f4efe3',
  view: { yaw: -7, pitch: 49, dist: 44, fov: 27, target: [0, 1.2, -3] },
  testView: { dist: 27, target: [-3, 2.6, -7] },
  focus: [-3, 3, -6],
  light: { key: '#ffe1bc', keyDir: [-0.82, 1.12, 0.62], leak: C.leak, shadowExtent: 34, mapSize: 2048 },
  lens: { haze: C.salt, hazeAmount: 0.065, greenDesat: 0.06 },
  autoOpen: false
});
const track = pathLine([
  [8, 33],
  [4, 14],
  [-0.8, 7],
  [2, 1],
  [5, -7],
  [4, -15],
  [-2, -28],
  [-11, -50]
]);

H.printGround(
  ({ g, ppu, X, Z, rnd, washes, torn, bandOf, line }) => {
    washes(['#d1bca0', '#c9b0a1', '#e8dcc2'], {
      scales: [
        [38, 140, 310, 0.19],
        [150, 35, 95, 0.14]
      ]
    });
    torn(bandOf(track.pts, 1.65), '#bf9d7e', 'rgba(244,226,193,0.55)');
    torn(bandOf(track.pts, 1.19), '#d3b295', 'rgba(238,214,181,0.5)');
    line(track.pts, 0.12, 'rgba(120,77,62,0.25)');
    // Broken polygonal evaporite seams, not a grid. Cluster them outside the survey track.
    for (let i = 0; i < 1350; i++) {
      const x = rnd() * 75 - 37.5,
        z = rnd() * 70 - 45;
      if (track.dist(x, z) < 1.8 || Math.sin(x * 0.47 + z * 0.23) + rnd() < 0.5) continue;
      const w = 0.16 + rnd() * 0.8,
        h = 0.1 + rnd() * 0.42;
      tracePath(g, [
        [X(x - w), Z(z)],
        [X(x - w * 0.28), Z(z - h)],
        [X(x + w * 0.72), Z(z - h * 0.78)],
        [X(x + w), Z(z + h * 0.38)],
        [X(x + w * 0.08), Z(z + h)]
      ]);
      g.fillStyle = rnd() < 0.42 ? rgba(C.crust, 0.57) : rgba(C.sand, 0.16);
      g.fill();
      g.strokeStyle = rgba(C.crust, 0.55);
      g.lineWidth = ppu * 0.032;
      g.stroke();
    }
  },
  { ppu: 18, seed: SEED }
);

const dishCut = [
  [-1.45, 0],
  [-1.07, 0.43],
  [-0.67, 3.32],
  [-1.7, 3.43],
  [-2.85, 3.97],
  [-3.93, 4.74],
  [-4.42, 5.53],
  [-4.13, 5.98],
  [-2.68, 6.14],
  [-1.24, 6.11],
  [-0.83, 6.99],
  [-0.4, 7.3],
  [0.49, 7.38],
  [0.71, 7.04],
  [0.52, 6.84],
  [-0.27, 6.79],
  [-0.56, 6.18],
  [1.22, 6.47],
  [3.28, 6.88],
  [4.1, 6.69],
  [4.16, 6.22],
  [3.65, 5.18],
  [2.61, 4.27],
  [1.29, 3.7],
  [0.62, 3.46],
  [0.93, 0.55],
  [1.37, 0.31],
  [1.35, 0]
];
function plate(g, x, y, rx, ry, turn = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}
function dishPrint(P) {
  P.gradient(C.pale, C.belly, 0.73);
  P.layer((g) => plate(g, -0.17, 5.34, 4.03, 1.03, 0.13), C.crust, { rim: 0.55 });
  P.layer((g) => plate(g, -0.16, 5.36, 3.79, 0.81, 0.13), C.belly, { depth: 0.65 });
  P.layer(
    (g) => {
      g.save();
      g.translate(-0.16, 5.36);
      g.rotate(0.13);
      g.beginPath();
      g.ellipse(0, 0, 3.7, 0.76, 0, 0, Math.PI * 2);
      g.clip();
      for (let i = -3; i <= 3; i++) {
        tracePath(g, [
          [i * 0.98 - 0.07, 1],
          [i * 0.98 + 0.06, 1],
          [i * 0.51 + 0.06, -1],
          [i * 0.51 - 0.07, -1]
        ]);
        g.fill();
      }
      g.restore();
    },
    C.pale,
    { depth: 0.55 }
  );
  P.parts(
    (g, ink) => {
      g.fillStyle = ink(C.ink);
      g.fillRect(-0.62, 0.48, 1.37, 2.43);
      g.fillStyle = ink(C.copper);
      g.fillRect(-0.55, 2.91, 1.2, 0.45);
      g.fillStyle = ink(C.amber);
      g.fillRect(-0.42, 1.14, 0.22, 1.24);
      g.fillRect(-0.06, 6.94, 0.58, 0.21);
      g.fillStyle = ink(C.crust, 'print');
      for (const [x, y] of [
        [-0.37, 0.73],
        [0.45, 0.73],
        [0.45, 2.62],
        [-2.1, 4.02],
        [0.65, 4.05],
        [2.8, 4.62]
      ]) {
        plate(g, x, y, 0.068, 0.068);
      }
    },
    { depth: 0.55 }
  );
}
function strutPrint(P) {
  P.gradient(C.teal, C.ink, 0.7);
  P.layer(
    [
      [-1.55, 0.13],
      [1.38, 0.13],
      [0.75, 0.47],
      [-1.26, 0.47]
    ],
    C.copper,
    { depth: 0.5 }
  );
}
const dish = H.popup(dishCut, dishPrint, {
  x: -3.3,
  z: -7,
  cross: 'half',
  sway: 0,
  res: 1.25,
  second: {
    pts: [
      [-1.65, 0],
      [-1.42, 0.68],
      [-0.58, 3.6],
      [0.4, 4.02],
      [1.64, 0.51],
      [1.72, 0]
    ],
    paint: strutPrint
  }
});
const waves = { near: [], far: [], yard: [] };
const landRng = rng(SEED + 1);
const between = (a, b) => a + landRng() * (b - a);

function park(handle, z, yard = false) {
  waves[yard ? 'yard' : z > -3 ? 'near' : 'far'].push({ handle, z });
}
function raised(x, z, cut, paint, options = {}) {
  park(H.popup(cut, paint, { x, z, ...options }), z, options.yard);
}

const slateRock = (w, h, lean = 0) => [
  [-w * 0.5, 0],
  [-w * 0.42, h * 0.21],
  [-w * 0.32 + lean, h * 0.78],
  [-w * 0.12 + lean, h * 0.97],
  [w * 0.12 + lean, h],
  [w * 0.36 + lean, h * 0.51],
  [w * 0.5, 0]
];
const saltBlade = (w, h, lean = 0) => [
  [-w * 0.5, 0],
  [-w * 0.33, h * 0.44],
  [-w * 0.18 + lean, h * 0.83],
  [w * 0.02 + lean, h],
  [w * 0.19 + lean, h * 0.85],
  [w * 0.46, h * 0.18],
  [w * 0.5, 0]
];
const scrubFan = (w, h, lean = 0) => [
  [-w * 0.4, 0],
  [-w * 0.54, h * 0.53],
  [-w * 0.37, h * 0.68],
  [-w * 0.16, h * 0.42],
  [-w * 0.11 + lean, h * 0.91],
  [w * 0.05 + lean, h],
  [w * 0.17 + lean, h * 0.82],
  [w * 0.17, h * 0.4],
  [w * 0.42, h * 0.66],
  [w * 0.54, h * 0.51],
  [w * 0.37, 0]
];
const routeFlag = (w, h) => [
  [-w * 0.13, 0],
  [-w * 0.13, h * 0.93],
  [w * 0.33, h],
  [w * 0.53, h * 0.85],
  [w * 0.42, h * 0.61],
  [w * 0.13, h * 0.56],
  [w * 0.13, 0]
];
function strata(base, facet, seam) {
  return (P) => {
    const { x0, y0, w, h } = P.box;
    const mark = (u, v) => [x0 + u * w, y0 + v * h];
    P.gradient(mix(base, C.crust, 0.27), base, 0.64);
    P.layer(
      [
        [0.54, 1.01],
        [1.04, 1.03],
        [1.09, -0.07],
        [0.44, -0.03],
        [0.66, 0.37]
      ].map(([x, y]) => mark(x, y)),
      facet,
      { depth: 0.58 }
    );
    P.layer(
      [
        [-0.1, 0.39],
        [0.47, 0.52],
        [1.04, 0.61],
        [1.05, 0.53],
        [0.48, 0.44],
        [-0.08, 0.31]
      ].map(([x, y]) => mark(x, y)),
      seam,
      { depth: 0.42, alpha: 0.82 }
    );
    P.layer(
      [
        [0.2, 0.1],
        [0.47, 0.23],
        [0.56, 0.22],
        [0.41, 0.13],
        [0.26, 0.08]
      ].map(([x, y]) => mark(x, y)),
      mix(base, C.ink, 0.4),
      { depth: 0.41 }
    );
    // Individual mineral inclusions follow the diagonal bed rather than a tiled texture.
    P.layer(
      (g) => {
        for (const [u, v, size] of [
          [0.29, 0.58, 0.045],
          [0.4, 0.63, 0.033],
          [0.49, 0.68, 0.056],
          [0.63, 0.72, 0.035]
        ]) {
          tracePath(g, [
            mark(u - size, v),
            mark(u, v + 1.5 * size),
            mark(u + size, v + size),
            mark(u + size * 0.6, v - size)
          ]);
          g.fill();
        }
      },
      mix(seam, C.crust, 0.59),
      { depth: 0.4, alpha: 0.88 }
    );
  };
}
function equipmentPrint(base, sign, roof = false) {
  return (P) => {
    const { x0, y0, w, h } = P.box;
    P.gradient(mix(base, C.crust, 0.32), base, 0.65);
    P.parts(
      (g, ink) => {
        const rect = (u, v, ww, hh) => g.fillRect(x0 + u * w, y0 + v * h, ww * w, hh * h);
        g.fillStyle = ink(mix(base, C.ink, 0.6));
        rect(0.1, 0.12, 0.8, 0.65);
        g.fillStyle = ink(mix(base, C.crust, 0.26));
        rect(0.15, 0.19, 0.7, 0.53);
        g.fillStyle = ink(sign);
        if (roof) {
          for (let i = 0; i < 5; i++) rect(0.23 + i * 0.12, 0.28, 0.052, 0.35);
        } else {
          rect(0.23, 0.39, 0.23, 0.25);
          g.fillStyle = ink(C.belly);
          rect(0.54, 0.23, 0.22, 0.36);
          g.fillStyle = ink(C.crust, 'print');
          rect(0.61, 0.41, 0.09, 0.044);
        }
        g.fillStyle = ink(C.crust, 'print');
        for (const [u, v] of [
          [0.12, 0.15],
          [0.88, 0.15],
          [0.12, 0.72],
          [0.88, 0.72]
        ]) {
          plate(g, x0 + u * w, y0 + v * h, w * 0.019, w * 0.019);
        }
      },
      { depth: 0.55 }
    );
  };
}
function folded(x, z, w, d, h, base, accent, yaw) {
  const node = prismFold(
    [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, -d],
      [-w / 2, -d]
    ],
    {
      h,
      center: true,
      paper: H.paper,
      seed: SEED + 2 + waves.yard.length,
      print: H.cardOpts(x, z),
      paints: {
        wall: [equipmentPrint(base, accent), equipmentPrint(mix(base, C.ink, 0.26), C.crust)],
        roof: equipmentPrint(mix(base, C.slate, 0.42), C.pale, true)
      }
    }
  );
  park(H.popup(null, null, { node, x, z, yaw, height: h }), z, true);
}
function ridge(x, z, w, h, yaw) {
  const inks = [C.slate, '#767186', '#978982', '#b09a85'];
  const layers = inks.map((base, k) => ({
    pts: slateRock(w * (1 - k * 0.12), h * (1 - k * 0.17), 0.37 - k * 0.13),
    paint: strata(base, mix(base, C.ink, 0.26), mix(base, C.crust, 0.55)),
    d: k * 0.56,
    dx: (k - 1) * 0.21
  }));
  for (const handle of H.stack(x, z, layers, { yaw, res: 0.85 })) park(handle, z);
}
function patch(x, z, size, shift) {
  const stock = [C.slate, '#986c68', C.pale, '#b48b77', '#737989', '#9a875f'];
  for (let n = 0; n < 6; n++) {
    const dx = x + ((n % 3) - 1) * size * 1.08 + between(-0.34, 0.34);
    const dz = z + (Math.floor(n / 3) - 0.5) * size * 1.12 + between(-0.32, 0.32);
    if (track.dist(dx, dz) < 1.95 || Math.hypot(dx + 3.3, dz + 7) < 3.4) continue;
    const w = size * between(0.62, 1.3),
      h = size * between(0.58, 1.25),
      k = (shift + n) % 6;
    const base = stock[(shift + n * 2) % stock.length];
    const yaw = between(-0.29, 0.28),
      lean = between(-0.22, 0.27) * w;
    if (k === 0 || k === 4) {
      raised(
        dx,
        dz,
        slateRock(w * 1.25, h * (k === 0 ? 1.75 : 1.02), lean),
        strata(base, mix(base, C.ink, 0.34), mix(base, C.crust, 0.65)),
        { yaw, res: 0.75 }
      );
    } else if (k === 1 || k === 5) {
      raised(
        dx,
        dz,
        saltBlade(w, h * (k === 1 ? 1.35 : 0.7), lean),
        strata('#d5c0a7', mix(C.slate, C.crust, 0.46), '#f3e1bf'),
        { yaw, res: 0.7 }
      );
    } else if (k === 2) {
      raised(dx, dz, scrubFan(w, h, lean), strata('#967557', C.copper, C.amber), { sway: 0.045, yaw, res: 0.7 });
    } else {
      raised(dx, dz, routeFlag(w * 0.95, h * 1.22), strata(C.teal, C.belly, C.amber), { sway: 0.06, yaw, res: 0.7 });
    }
  }
}

if (H.flags.TEST) {
  H.cue(0.6, () => H.fold(dish));
} else {
  // Anchors are deliberately asymmetrical. Leave the road and dish apron open; pack the shoulders instead.
  for (const [x, z, w, h, yaw] of [
    [-10.8, 11.8, 11, 4.4, -0.2],
    [13.8, 13, 10.5, 4.4, 0.15],
    [-14.8, -12, 10, 4.6, -0.14],
    [15.7, -10.5, 10, 4.1, 0.17],
    [-12.5, -24, 12.8, 5.7, 0.12],
    [0.4, -24.8, 10.9, 4.8, -0.05],
    [12.3, -25.4, 11, 6.2, 0.09]
  ])
    ridge(x, z, w, h, yaw);
  const anchors = [
    [-15, 8, 1.6],
    [-9, 5.8, 1.4],
    [-4.6, 11.8, 1.18],
    [10.5, 7, 1.29],
    [15.3, 4, 1.37],
    [-16.4, 0.5, 1.62],
    [-10.7, -1.3, 1.38],
    [-5.3, 2.4, 1.14],
    [7.5, 1.5, 1.4],
    [13.5, -1.6, 1.32],
    [-16.2, -6.5, 1.93],
    [-9.8, -7, 1.4],
    [9.4, -6.8, 1.28],
    [15.2, -6.6, 1.41],
    [-18.1, -16.8, 1.66],
    [-11.2, -16.5, 1.61],
    [-5.2, -15, 1.31],
    [0.7, -19.4, 1.66],
    [8.2, -15.8, 1.53],
    [14.3, -16.3, 1.46],
    [18.1, -18.5, 1.68],
    [-7.2, -21.5, 1.56],
    [-12.4, -8.8, 1.53],
    [-8.55, 1.8, 1.48],
    [-4.3, 5.9, 1.41],
    [10.3, 0.25, 1.81],
    [12.1, -4.65, 1.47],
    [16.4, 2.42, 1.72]
  ];
  for (const [i, [x, z, size]] of anchors.entries()) patch(x, z, size, i);
  folded(6.7, -2.6, 3.68, 2.58, 2.65, C.copper, C.amber, 0.19);
  folded(-6.9, -12.9, 3.37, 2.38, 2.12, '#9a604b', C.amber, -0.25);
  folded(8.6, -10.7, 2.11, 2.25, 1.66, C.teal, C.amber, 0.19);
  folded(-5.4, -2.9, 1.43, 1.35, 1.02, C.teal, C.crust, -0.15);
  folded(-7, -2, 1.05, 0.84, 0.82, C.copper, C.amber, 0.11);
  folded(10.8, -10.4, 1.39, 1.17, 0.91, C.copper, C.amber, 0.3);
  const marker = [
    [-0.43, 0],
    [-0.32, 2.37],
    [-0.58, 2.49],
    [-0.48, 2.94],
    [-0.27, 3.21],
    [0.21, 3.21],
    [0.49, 2.94],
    [0.55, 2.49],
    [0.34, 2.37],
    [0.43, 0]
  ];
  for (const [x, z] of [
    [-0.28, -8.9],
    [5.45, 4.35],
    [8.2, -14.1]
  ]) {
    raised(x, z, marker, strata(C.teal, C.belly, C.amber), { cross: true, yard: true });
  }
  for (const [name, time] of [
    ['near', 0.16],
    ['far', 0.42],
    ['yard', 0.82]
  ]) {
    const wave = waves[name].sort((a, b) => b.z - a.z);
    H.cue(time, () => {
      for (const [i, { handle }] of wave.entries()) H.fold(handle, true, (0.43 * i) / wave.length);
    });
  }
  H.cue(1.02, () => H.fold(dish));

  const life = createLife({ scene: H.scene, camera: H.camera, seed: SEED + 3, box: { w: 12, d: 12, h: 2 } });
  life.motes({
    count: 21,
    size: [0.023, 0.039],
    colors: ['#eee3cb', '#d8bd95'],
    speed: [0.12, 0.29],
    height: [0.1, 0.8]
  });
  life.fallers({ count: 11, size: [0.043, 0.069], colors: ['#bfac8d', '#eee3cb'], cut: 'leaf', sway: 0.35, land: 5 });
  life.flyers({
    count: 4,
    size: 0.15,
    colors: [C.slate, '#8e6654'],
    roam: 1.15,
    height: [1.3, 1.7],
    anchors: [
      [-12, -14],
      [1, -14],
      [10, -11],
      [14, -19]
    ]
  });
  life.reset(H.target);
  H.onRestart(() => life.reset(H.target));
  H.onStep((_t, dt) => life.update(dt, H.target));
}
H.start();
