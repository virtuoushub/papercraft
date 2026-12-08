import { createLife } from 'papercraft/lib/paper-life.js';
import { checkContinuity, glideSchedule, polarCameraPos, smootherstep } from 'papercraft/lib/paper-motion.js';
import { renderScoreOffline } from 'papercraft/lib/paper-music.js';
import { pathLine, rgba, rng, tracePath } from 'papercraft/lib/paperkit-2d.js';
import { boxFold, extrudedLayerStack, makeCard, platform, prismFold } from 'papercraft/lib/paperkit-3d.js';
import { createHarness } from 'papercraft/templates/popup-3d/harness.js';
import { C, board, dressing, rect, wheelCut, wheelHoles, wheelPaint } from './art.js';
import { makeKeeper } from './keeper.js';

const Q = new URLSearchParams(location.search);
const proof = Q.has('test');
const film = Q.has('film') && !proof;
const H = createHarness({
  bounds: { x0: -59, x1: 59, z0: -61, z1: 45 },
  walkArea: { x0: -15, x1: 16, z0: -16, z1: 14 },
  camBox: { x0: -4, x1: 5, z0: -6, z1: 5 },
  walk: { step: 0.68, radius: 0.41 },
  ground: C.page,
  stock: C.stock,
  heroHeight: 3.45,
  play: !film && !proof,
  roam: film,
  autoOpen: false,
  view: { yaw: -10, pitch: 49, dist: 45, fov: 29, target: [-2, 1.1, -1] },
  testView: { dist: 26, target: [0, 2.8, -3] },
  subject: [-4.5, -5.5],
  focus: [-2.65, 1.5, 0.3],
  light: {
    key: '#fff0dc',
    fill: '#e4e5f8',
    sky: '#f3eefb',
    ground: '#b0a8b7',
    keyDir: [-1, 1.18, 0.65],
    leak: C.shade,
    shadowExtent: 32,
    mapSize: 2048
  },
  lens: {
    haze: C.page,
    hazeAmount: 0.065,
    focusBand: 0.37,
    ramp: 0.29,
    edgeLine: 0.22,
    maxBlur: 15,
    aoTint: '#594359',
    shadowTint: '#39334f',
    tint: [1, 0.99, 1.03],
    contrast: 1.09,
    greenDesat: 0.09
  },
  moods: {
    dusk: {
      key: '#f6b684',
      ki: 2.45,
      dir: [-0.85, 0.51, 0.48],
      fill: '#a0a9e0',
      fi: 1.05,
      sky: '#b9badb',
      skyG: '#626280',
      si: 0.73,
      leak: '#675283',
      glow: 1.15,
      lamp: 5.4,
      post: { shadowTint: '#262747', haze: '#aaa3bb', hazeAmount: 0.09 }
    }
  }
});

// The same polygon supplies the printed edge and the WalkField blocker. The deck overrides it.
const canalZ = (x) => Math.sin((x - 3) * 0.12) * 2.2 + Math.sin(x * 0.26) * 0.48;
const canalBand = (w) => {
  const edge = (s) =>
    Array.from({ length: 61 }, (_, i) => {
      const x = -60 + i * 2;
      return [x, canalZ(x) + s * w];
    });
  return [...edge(-1), ...edge(1).reverse()];
};
const towpath = pathLine([
  [7, 41],
  [4, 19],
  [1.4, 10],
  [1, 5.8],
  [1, -6.4],
  [3, -12],
  [8, -22],
  [4, -41],
  [1, -60]
]);
let inCanal;
H.printGround(
  ({ g, X, Z, rnd, ppu, washes, torn, bandOf, water }) => {
    washes(['#bcb3b9', '#cfb6a2', '#dccec2'], {
      scales: [
        [46, 100, 290, 0.2],
        [120, 30, 91, 0.14]
      ]
    });
    const path = bandOf(towpath.pts, 1.38);
    torn(path, C.path, rgba(C.stock, 0.63));
    g.save();
    tracePath(
      g,
      path.map(([x, z]) => [X(x), Z(z)])
    );
    g.clip();
    for (let row = -55; row < 40; row += 0.66) {
      for (let col = -2; col < 11; col += 0.73) {
        const x = col + (Math.round(row / 0.66) % 2) * 0.32;
        g.fillStyle = rnd() < 0.4 ? rgba(C.clay, 0.28) : rgba(C.stock, 0.65);
        g.fillRect(X(x), Z(row), ppu * (0.59 + 0.08 * rnd()), ppu * 0.53);
      }
    }
    g.restore();
    inCanal = water(canalBand(3.2), {
      colors: [C.canal, '#335570'],
      rim: '#b7b2ac',
      rimPts: canalBand(3.55),
      deepPts: canalBand(2.22),
      markColor: rgba(C.foam, 0.55),
      density: 1.25
    });
    // Little clusters of paving chips break the otherwise quiet bank stock.
    for (let i = 0; i < 830; i++) {
      const x = rnd() * 80 - 40,
        z = rnd() * 70 - 44;
      if (inCanal(x, z) || towpath.dist(x, z) < 1.6) continue;
      g.fillStyle = rnd() < 0.55 ? rgba(C.stock, 0.7) : rgba(C.shade, 0.25);
      g.fillRect(X(x), Z(z), ppu * (0.14 + rnd() * 0.44), ppu * (0.1 + rnd() * 0.23));
    }
  },
  { ppu: 18, seed: 563 }
);

const raised = [];
function park(h, phase = 0) {
  raised.push({ h, phase });
  return h;
}

// An open-sided bearing, plus one pierced wheel card spinning on its own axle in front of the bearing.
function waterwheel(x, z) {
  const frame = new H.THREE.Group(),
    axle = new H.THREE.Group();
  const post = [
    [-1.58, 0],
    [-0.44, 3.44],
    [0.44, 3.44],
    [1.58, 0],
    [0.89, 0],
    [0, 2.57],
    [-0.89, 0]
  ];
  const opts = { ...H.cardOpts(x, z), back: 'mirror' };
  const front = makeCard(post, { ...opts, paint: board(C.plum, C.gold) });
  front.position.z = -0.62;
  frame.add(front, axle);
  const wheel = makeCard(wheelCut, { ...opts, thickness: 0.12, paint: wheelPaint, holes: wheelHoles, folds: [] });
  axle.position.set(0, 3.42, 0);
  axle.add(wheel);
  H.onStep((t) => {
    axle.rotation.z = 0.16 + 0.36 * Math.max(0, t - 1.5);
  });
  H.onRestart(() => {
    axle.rotation.z = 0.16;
  });
  return H.popup(null, null, { node: frame, x, z, yaw: -0.17, height: 6.8, level: true, solid: 1.5 });
}

if (proof) {
  const sample = waterwheel(0, -3);
  H.cue(0.6, () => H.fold(sample));
} else {
  const wheel = park(waterwheel(-5.15, -4.15), 2);
  const houseX = -8.65,
    houseZ = -6.4;
  const house = boxFold({
    w: 4.7,
    d: 3.55,
    wallH: 3.42,
    roofH: 1.52,
    seed: 69,
    print: H.cardOpts(houseX, houseZ),
    paper: H.paper,
    paints: {
      front: board(C.berry, C.gold, 'window'),
      gable: board(C.clay, C.gold, 'window'),
      roof: board(C.plum, C.berry, 'roof')
    }
  });
  park(H.popup(null, null, { node: house, x: houseX, z: houseZ, yaw: -0.15, height: 5 }), 1);
  const chimney = park(
    H.popup(rect(0.76, 1.46), board(C.clay, C.stock), {
      parent: house.userData.ridge,
      x: -1.1,
      z: -0.11,
      cross: 'half',
      height: 1.46
    }),
    2
  );
  H.glowing(house);
  H.lamp(houseX + 1.2, 2.1, houseZ + 0.85, 1.1, 10);
  for (const [ax, az, w, d, h] of [
    [7.6, -6.1, 2.9, 2.2, 2.2],
    [-12.7, -8.8, 2.8, 2.2, 2.15],
    [8.5, 6.25, 2.04, 1.38, 1.29]
  ]) {
    const node = prismFold(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [w / 2 - 0.33, -d],
        [-w / 2 + 0.32, -d]
      ],
      {
        h,
        paper: H.paper,
        seed: 68,
        print: H.cardOpts(ax, az),
        paints: { wall: board(C.shade, C.gold, 'window'), roof: board(C.plum, C.clay) }
      }
    );
    park(H.popup(null, null, { node, x: ax, z: az, yaw: 0.18, height: h }), 1);
    H.walk.solid(ax, az - d / 2, Math.max(w, d) * 0.64);
    H.glowing(node);
  }
  H.walk.solid(houseX, houseZ - 1.4, 2.9);

  // The parallel-fold deck stays level. Thin cut-out rail panels hinge in the deck's own coordinate frame.
  const x = 1,
    z = 4.55,
    w = 3.62,
    d = 9.75,
    h = 0.48;
  const span = (a, b, y0, y1) => [
    [a, y0],
    [b, y0],
    [b, y1],
    [a, y1]
  ];
  const bridge = platform({
    w,
    d,
    h,
    seed: 117,
    paper: H.paper,
    print: H.cardOpts(x, z),
    paints: { face: board(C.clay, C.stock), deck: board(C.clay, C.gold), support: board(C.clay, C.stock) },
    holes: { face: [span(-1.18, 1.18, 0.06, 0.35)], support: [span(-1.18, 1.18, -0.42, -0.13)] }
  });
  bridge.name = 'lock bridge deck';
  park(H.popup(null, null, { node: bridge, x, z, height: h, level: true }), 0);
  H.walk.add(bridge);
  H.walk.block(inCanal);
  const railD = d - 0.35;
  for (const s of [-1, 1]) {
    const at = s * (w / 2 - 0.11);
    const holes = Array.from({ length: 5 }, (_, i) => {
      const lo = -railD / 2 + (i * railD) / 5 + 0.16;
      return span(lo, lo + railD / 5 - 0.32, 0.14, 0.54);
    });
    park(
      H.popup(rect(railD, 0.76), board(C.berry, C.gold), {
        parent: bridge.userData.deck,
        x: at,
        z: -d / 2,
        yaw: Math.PI / 2,
        holes,
        level: true
      }),
      1
    );
    H.walk.wall(x + at, z - 0.18, x + at, z - d + 0.18, { name: 'bridge rail', r: 0.16, base: h, top: 1.35 });
  }

  for (const [bx, bz] of [
    [-10.8, 11.1],
    [13.4, 9.8],
    [-14, -13.5],
    [10.9, -17],
    [-4.4, -20],
    [0, -29],
    [14, -31]
  ]) {
    parkBanks(bx, bz);
  }
  function parkBanks(x, z) {
    const layers = [C.shade, '#86839a', '#a09aa9', '#b9a5a7'].map((tone, i) => {
      const w = 8 - i * 1.1,
        h = 3.6 - i * 0.53;
      const pts = Array.from({ length: 17 }, (_, j) => {
        const a = (j * Math.PI) / 16;
        return [(-Math.cos(a) * w) / 2 + i * 0.14, Math.sin(a) ** 1.48 * h * (0.9 + 0.17 * Math.cos(a * 3))];
      });
      return { pts, paint: board(tone, C.stock), d: i * 0.48 };
    });
    for (const h of H.stack(x, z, layers, { res: 0.5 })) park(h);
  }

  // Separate seed streams for layout, life and prints; print edits cannot move a prop or alter a replay.
  const layout = rng(2481),
    cache = new Map();
  const beds = [
    [-18, 7],
    [-14, 5],
    [-10, 4.4],
    [-6, 5],
    [-3, 8.5],
    [4.5, 8],
    [7, 5],
    [12, 6],
    [17, 4.5],
    [-17, 13],
    [-13, 15],
    [-7, 13],
    [0, 14],
    [8, 13],
    [16, 14],
    [19, 10],
    [-18, -9],
    [-14, -7],
    [-11, -11],
    [-6, -10.7],
    [-2.8, -8.5],
    [4.8, -8.1],
    [9.5, -11],
    [15, -7],
    [18, -9],
    [-18, -17],
    [-14, -20],
    [-9, -17],
    [-4, -15],
    [0, -16],
    [5, -17],
    [11, -14],
    [15, -18],
    [18, -21],
    [-14, -26],
    [-7, -24],
    [-2, -25],
    [3, -26],
    [10, -24],
    [15, -27],
    [-10, -35],
    [1, -33],
    [8, -34]
  ];
  for (const [i, [bx, bz]] of beds.entries()) {
    for (let j = 0; j < 6; j++) {
      const x = bx + ((j % 3) - 1) * 1.39 + (layout() - 0.5) * 0.55;
      const z = bz + (j < 3 ? -0.72 : 0.72) + (layout() - 0.5) * 0.7;
      if (inCanal(x, z) || towpath.dist(x, z) < 2.05 || (z > -8.5 && z < -2 && x > -11 && x < -2)) continue;
      const kind = (i + j) % 6,
        variant = (i * 3 + j * 2) % 6;
      const key = `${kind}/${variant}`;
      if (!cache.has(key)) {
        const spec = dressing(kind, variant);
        cache.set(key, { ...spec, materials: H.printed(spec.pts, spec.paint, { cross: spec.cross, res: 0.72 }) });
      }
      const { pts, paint, materials, cross, sway } = cache.get(key);
      park(H.popup(pts, paint, { materials, cross, sway, x, z, scale: 0.76 + layout() * 0.47 }));
    }
  }

  // A laminated marigold seal: real stepped cardstock on a printed toll plaque.
  const plaque = park(H.popup(rect(1.63, 2.45), board(C.plum, C.gold), { x: 11.5, z: -5.4, yaw: -0.16 }), 1);
  const sealCut = Array.from({ length: 40 }, (_, i) => {
    const a = (i * Math.PI) / 20,
      r = 0.61 + 0.067 * Math.cos(a * 8);
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  const seal = extrudedLayerStack(sealCut, {
    paper: H.paper,
    layers: [
      { color: C.berry, depth: 0.09 },
      { color: C.gold, depth: 0.08, scale: 0.81 },
      { color: C.stock, depth: 0.07, scale: 0.31 }
    ]
  });
  seal.position.set(0, 1.63, 0.15);
  plaque.pivot.add(seal);

  const lockFlag = park(
    H.popup(
      [
        [-0.38, 0],
        [-0.38, 2.8],
        [1.23, 2.8],
        [1.02, 1.88],
        [0.03, 1.69],
        [0.03, 0]
      ],
      board(C.berry, C.gold),
      { x: 3.9, z: -5.8, sway: 0.035 }
    ),
    2
  );
  if (!film) {
    const { model, stride } = makeKeeper(H);
    const keeper = park(H.popup(null, null, { node: model, height: 3.45, x: 1, z: 5.9, level: true }), 2);
    H.setHero(keeper, { stride, surface: (_x, _z, surface) => (surface?.on ? 'wood' : 'path') });
  }

  // Within each wave, nearer cards rise first from the flat stack. The wheel follows the house; its bearing is behind it.
  for (const [phase, time] of [0.26, 0.63, 1.03].entries()) {
    const wave = raised.filter((p) => p.phase === phase).sort((a, b) => b.h.z - a.h.z);
    H.cue(time, () => {
      for (const [i, { h }] of wave.entries()) {
        if (h !== lockFlag || flagUp) H.fold(h, true, (0.42 * i) / wave.length);
      }
    });
  }

  const life = createLife({
    scene: H.scene,
    camera: H.camera,
    seed: 6224,
    wind: [1, 0.16],
    box: { w: 15, d: 18, h: 6 }
  });
  life.motes({ count: 17, size: [0.022, 0.041], colors: [C.gold, C.stock], height: [0.12, 1.7], day: 0.55, night: 1 });
  life.fallers({ count: 11, cut: 'leaf', size: [0.044, 0.067], colors: [C.berry, C.gold], land: 4 });
  life.flyers({
    count: 4,
    colors: [C.plum, C.clay],
    size: 0.19,
    height: [2, 4],
    anchors: [
      [-10, -3],
      [-1, -10],
      [8, -4],
      [12, -10]
    ]
  });
  life.puffs({
    at: [{ object: chimney.group, offset: [0, 1.48, 0] }],
    perEmitter: 4,
    colors: ['#c0bbc0', '#dfcdc0'],
    night: 0.65
  });
  let dusk = Q.get('mood') === 'dusk' ? 1 : 0;
  let aimDusk = dusk,
    flagUp = true;
  const lifeOrigin = H.target.clone();
  life.reset(lifeOrigin);
  H.onRestart(() => {
    life.reset(lifeOrigin);
    dusk = Q.get('mood') === 'dusk' ? 1 : 0;
    aimDusk = dusk;
    flagUp = true;
    syncControls();
  });
  H.onStep((t, dt) => {
    if (film) dusk = smootherstep(3.7, 7.2, t);
    else dusk += Math.sign(aimDusk - dusk) * Math.min(Math.abs(aimDusk - dusk), dt * 0.75);
    H.mixMood('day', 'dusk', dusk);
    life.setNight(dusk * 0.7);
    life.update(dt, H.target);
  });

  if (film) {
    const glide = glideSchedule({ duration: 8, fps: 60, holdStart: 0.22, easeIn: 0.9, easeOut: 1.15, holdEnd: 0.2 });
    const shot = (t) => {
      const u = glide(t),
        tall = H.frame.tall;
      const target = [tall ? -4.7 - 0.52 * u : -0.8 - 3.35 * u, 1.1 + 1.52 * u, -1.5 - 2.1 * u];
      const yaw = -0.22 + 0.4 * u,
        pitchDeg = 51 - 7 * u,
        dist = 45 - 10 * u;
      return { target, yaw, pitchDeg, dist, pos: polarCameraPos({ target, azim: yaw, pitchDeg, dist }) };
    };
    const continuity = checkContinuity(shot, { duration: 8, fps: 60 });
    if (!continuity.ok) throw new Error(`Lock approach camera: ${JSON.stringify(continuity.issues)}`);
    H.setCameraController((t, _dt, ctx) => {
      const { target, pos } = shot(t);
      ctx.target.set(...target);
      ctx.camera.position.set(...pos);
      ctx.camera.lookAt(ctx.target);
      ctx.fitShadow(ctx.lights, ctx.target);
      ctx.setFocus(wheel.x, 3.1, wheel.z);
    });
    const notes = [
      [0.3, 45, 0.21],
      [0.59, 64, 0.24],
      [1.07, 67, 0.22],
      [1.53, 71, 0.23],
      [2.09, 74, 0.18],
      [2.65, 43, 0.21],
      [2.89, 62, 0.19],
      [3.44, 65, 0.24],
      [4.05, 69, 0.21],
      [4.63, 72, 0.16],
      [5.15, 45, 0.22],
      [5.54, 64, 0.22],
      [6.02, 67, 0.17],
      [6.64, 71, 0.17],
      [7.15, 69, 0.14]
    ].map(([t, midi, vel]) => ({ t, midi, vel }));
    // Render the score from timeline zero and let the kit slice it for trims; there is no autoplay music in the page.
    H.setMusicRenderer((duration, sampleRate, from) =>
      renderScoreOffline({ seed: 781, notes }, duration, { sampleRate, from })
    );
  }

  function syncControls() {
    document.querySelector('#dusk')?.setAttribute('aria-pressed', String(Boolean(aimDusk)));
    document.querySelector('#flag')?.setAttribute('aria-pressed', String(flagUp));
  }
  document.querySelector('#dusk')?.addEventListener('click', () => {
    aimDusk = 1 - aimDusk;
    syncControls();
  });
  document.querySelector('#flag')?.addEventListener('click', () => {
    flagUp = !flagUp;
    H.fold(lockFlag, flagUp);
    syncControls();
  });
  syncControls();
}
H.start();

if (!Q.has('capture')) {
  document.querySelector('#tools').hidden = false;
  document.querySelector('#mode').textContent = proof
    ? 'Material proof'
    : film
      ? 'Film · 8 seconds'
      : 'Walk · WASD / arrow keys';
  document
    .querySelector(film ? '#film-link' : proof ? '#proof-link' : '#walk-link')
    .setAttribute('aria-current', 'page');
  for (const id of ['dusk', 'flag']) document.getElementById(id).hidden = film || proof;
  document.querySelector('#replay').addEventListener('click', () => {
    window.__papercraft.restart();
    window.__papercraft.resume();
  });
  const legend = document.querySelector('#legend');
  document.querySelector('#guide').addEventListener('click', () => legend.showModal());
}
