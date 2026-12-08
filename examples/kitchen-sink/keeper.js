import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { C, board, oval, rect } from './art.js';

// Lise, the lock keeper. Profile cards sit behind the fronts; the limbs swing in separate lanes.
export function makeKeeper(H) {
  const model = new H.THREE.Group();
  let seed = 910;
  const add = (name, cut, paint, x, y, z, { parent = model, yaw = 0, back = 'mirror' } = {}) => {
    const card = makeCard(cut, {
      paper: H.paper,
      paint,
      back,
      thickness: 0.045,
      edgeWidth: 0.036,
      pxPerUnit: 64,
      seed: seed++,
      folds: []
    });
    card.name = name;
    card.rotation.y = yaw;
    card.position.set(x, y, z);
    parent.add(card);
    return card;
  };
  const profile = { yaw: Math.PI / 2 };
  const coat = [
    [-0.41, 0],
    [-0.44, 0.82],
    [-0.32, 1.19],
    [0.28, 1.19],
    [0.44, 0.87],
    [0.39, 0]
  ];
  const jacket = (P) => {
    P.gradient(C.gold, C.clay);
    P.parts((g, ink) => {
      g.fillStyle = ink(C.stock);
      g.fillRect(-0.39, 0.24, 0.78, 0.17);
      g.fillStyle = ink(C.plum);
      g.fillRect(-0.22, 0.95, 0.44, 0.17);
      g.fillStyle = ink(C.berry);
      g.fillRect(0.09, 0.49, 0.23, 0.28);
      g.fillStyle = ink(C.ink, 'print');
      for (const y of [0.12, 0.53, 0.8]) oval(g, -0.04, y, 0.04, 0.04);
    });
  };
  add('coat front', coat, jacket, 0, 1.09, 0.15);
  add('coat profile', rect(0.43, 1.07), board(C.clay, C.gold), 0, 1.14, -0.19, profile);
  add('field satchel', rect(0.64, 0.58), board(C.berry, C.gold), 0, 1.28, -0.45);
  const head = [
    [-0.23, 0],
    [-0.42, 0.26],
    [-0.42, 0.63],
    [-0.24, 0.84],
    [0.21, 0.84],
    [0.42, 0.67],
    [0.42, 0.27],
    [0.23, 0]
  ];
  const face = (P) => {
    P.gradient('#d9a179', '#bc765b');
    P.parts((g, ink) => {
      g.fillStyle = ink(C.plum);
      oval(g, 0, 0.72, 0.43, 0.16);
      g.fillStyle = ink(C.ink, 'print');
      for (const x of [-0.15, 0.15]) oval(g, x, 0.45, 0.043, 0.063);
      g.fillStyle = ink(C.stock);
      oval(g, 0, 0.22, 0.105, 0.033);
    });
  };
  add('face', head, face, 0, 2.23, 0.218, { back: board(C.plum, C.clay) });
  add(
    'head profile',
    head.map(([x, y]) => [x * 0.56, y * 0.91]),
    board(C.clay, C.plum),
    0,
    2.27,
    -0.16,
    profile
  );
  const cap = [
    [-0.51, 0],
    [-0.5, 0.13],
    [-0.36, 0.15],
    [-0.28, 0.39],
    [0.28, 0.39],
    [0.4, 0.15],
    [0.53, 0.13],
    [0.54, 0]
  ];
  add('keeper cap', cap, board(C.berry, C.gold), 0, 2.89, 0.27);
  add(
    'cap profile',
    cap.map(([x, y]) => [x * 0.52, y]),
    board(C.plum, C.berry),
    0,
    3.04,
    -0.16,
    profile
  );
  const legs = [],
    arms = [];
  for (const s of [-1, 1]) {
    const leg = new H.THREE.Group(),
      arm = new H.THREE.Group();
    leg.position.set(0.25 * s, 1.16, -0.06);
    arm.position.set(0.66 * s, 2.09, -0.04);
    model.add(leg, arm);
    const limb = (parent, label, w, h, base, accent) => {
      add(`${label} ${s}`, rect(w, h), board(base, accent), 0, -h, 0.12, { parent });
      add(`${label} profile ${s}`, rect(w * 0.84, h - 0.06), board(base, accent), 0, -h + 0.02, -0.07, {
        parent,
        ...profile
      });
    };
    limb(leg, 'boot', 0.28, 1.16, C.plum, C.foam);
    limb(arm, 'sleeve', 0.25, 0.94, C.gold, C.stock);
    legs.push(leg);
    arms.push(arm);
  }
  const stride = (walked, gait) => {
    const swing = Math.sin((walked * Math.PI) / 1.05) * gait;
    for (const [i, s] of [-1, 1].entries()) {
      legs[i].rotation.x = s * swing * 0.42;
      arms[i].rotation.x = -s * swing * 0.3;
    }
  };
  return { model, stride };
}
