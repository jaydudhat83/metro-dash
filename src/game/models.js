import * as THREE from 'three';
import {
  createHazardTexture,
  createMysteryBoxTexture,
  createRampTexture,
  createTrainFrontTexture,
  createTrainSideTexture
} from './textures.js';

const sharedHazardLow = createHazardTexture('#ff5d2e', '#ffffff');
const sharedHazardHigh = createHazardTexture('#f59e0b', '#0f172a');
const sharedMysteryTex = createMysteryBoxTexture();
const sharedRampTex = createRampTexture();

export function createRunnerModel(charDef) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: charDef.skin, roughness: 0.72 });
  const outfitMat = new THREE.MeshStandardMaterial({ color: charDef.outfit, roughness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: charDef.accent, roughness: 0.45 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: charDef.pants, roughness: 0.72 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: charDef.shoes, roughness: 0.4 });
  const soleMat = new THREE.MeshStandardMaterial({ color: charDef.sole, roughness: 0.5 });
  const hairMat = new THREE.MeshStandardMaterial({ color: charDef.hair, roughness: 0.8 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#111827' });

  // Torso (hoodie/jacket)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.74, 0.36), outfitMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  body.add(torso);

  // Accent chest stripe / backpack straps
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.38), accentMat);
  stripe.position.y = 1.02;
  body.add(stripe);

  // Backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.2), accentMat);
  pack.position.set(0, 1.22, 0.25);
  pack.castShadow = true;
  body.add(pack);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.76, 0);
  body.add(headGroup);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.44), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Hair cap
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.46), hairMat);
  hair.position.y = 0.17;
  headGroup.add(hair);

  // Eyes (facing -Z away from camera, visible on title turntable!)
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.04), eyeMat);
    eye.position.set(ex, 0.02, -0.22);
    headGroup.add(eye);
  });

  // Headgear
  const gearMat = new THREE.MeshStandardMaterial({ color: charDef.headgearColor, roughness: 0.4 });
  if (charDef.headgear === 'cap') {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.5), gearMat);
    cap.position.y = 0.23;
    headGroup.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.28), gearMat);
    brim.position.set(0, 0.17, 0.34); // backwards cap swag!
    headGroup.add(brim);
  } else if (charDef.headgear === 'beanie') {
    const beanie = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.48), gearMat);
    beanie.position.y = 0.24;
    headGroup.add(beanie);
  } else if (charDef.headgear === 'headphones') {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.12), gearMat);
    band.position.y = 0.27;
    headGroup.add(band);
    [-0.27, 0.27].forEach((hx) => {
      const cup = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.22), gearMat);
      cup.position.set(hx, 0.04, 0);
      headGroup.add(cup);
    });
  } else if (charDef.headgear === 'visor') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.26), gearMat);
    visor.position.set(0, 0.06, -0.18);
    headGroup.add(visor);
  }

  // Arms
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.4, 1.48, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.56, 0.2), outfitMat);
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    pivot.add(sleeve);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), skinMat);
    hand.position.y = -0.56;
    pivot.add(hand);
    body.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs + Sneakers
  const superSneakerMeshes = [];
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.17, 0.82, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.24), pantsMat);
    leg.position.y = -0.31;
    leg.castShadow = true;
    pivot.add(leg);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.68, -0.06);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.42), shoeMat);
    upper.castShadow = true;
    shoeGroup.add(upper);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.06, 0.44), soleMat);
    sole.position.y = -0.1;
    shoeGroup.add(sole);

    // Super sneaker glow halo (toggled during powerup)
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.52),
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.45 })
    );
    glow.visible = false;
    shoeGroup.add(glow);
    superSneakerMeshes.push({ shoeGroup, glow });

    pivot.add(shoeGroup);
    body.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Jetpack harness (hidden unless active)
  const jetpack = new THREE.Group();
  jetpack.position.set(0, 1.22, 0.34);
  jetpack.visible = false;
  const tankMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.6, roughness: 0.3 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.4 });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.9 });
  const flameInnerMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const flames = [];
  [-0.18, 0.18].forEach((tx) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 10), tankMat);
    tank.position.x = tx;
    jetpack.add(tank);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 10), accentMat);
    cap.position.set(tx, 0.35, 0);
    jetpack.add(cap);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.14, 10), nozzleMat);
    nozzle.position.set(tx, -0.32, 0);
    jetpack.add(nozzle);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.75, 8), flameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(tx, -0.74, 0);
    jetpack.add(flame);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.45, 8), flameInnerMat);
    core.rotation.x = Math.PI;
    core.position.set(tx, -0.58, 0);
    jetpack.add(core);
    flames.push(flame);
  });
  body.add(jetpack);

  // Magnet ring visual
  const magnetAura = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.055, 8, 28),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.85 })
  );
  magnetAura.rotation.x = Math.PI / 2;
  magnetAura.position.y = 1.1;
  magnetAura.visible = false;
  root.add(magnetAura);

  // 2x multiplier crown ring
  const multAura = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.05, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.85 })
  );
  multAura.rotation.x = Math.PI / 2;
  multAura.position.y = 2.25;
  multAura.visible = false;
  root.add(multAura);

  // Hoverboard slot (updated when board changes)
  const boardSlot = new THREE.Group();
  boardSlot.position.y = 0.08;
  boardSlot.visible = false;
  root.add(boardSlot);

  // Blob shadow under runner
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 18),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.28, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;

  return {
    root,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    jetpack,
    flames,
    magnetAura,
    multAura,
    superSneakerMeshes,
    boardSlot,
    shadow
  };
}

export function createHoverboardMesh(boardDef) {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.1, 2.05),
    new THREE.MeshStandardMaterial({ color: boardDef.deckColor, roughness: 0.3, metalness: 0.2 })
  );
  deck.castShadow = true;
  g.add(deck);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.12, 1.9),
    new THREE.MeshStandardMaterial({ color: boardDef.stripeColor, roughness: 0.25 })
  );
  g.add(stripe);

  // Glowing rounded nose/tail pads
  const glowMat = new THREE.MeshBasicMaterial({ color: boardDef.glowColor });
  [-0.95, 0.95].forEach((z) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.28), glowMat);
    pad.position.set(0, -0.02, z);
    g.add(pad);
  });

  // Underboard hover halo
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 2.35),
    new THREE.MeshBasicMaterial({
      color: boardDef.glowColor,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.06;
  g.add(halo);

  return g;
}

export function createInspectorModel() {
  const root = new THREE.Group();
  const uniformMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f1c29b', roughness: 0.7 });
  const hatMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 });
  const goldMat = new THREE.MeshBasicMaterial({ color: '#facc15' });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.44), uniformMat);
  torso.position.y = 1.18;
  root.add(torso);
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.05), goldMat);
  badge.position.set(0.18, 1.32, -0.24);
  root.add(badge);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.46), skinMat);
  head.position.y = 1.82;
  root.add(head);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.56), hatMat);
  cap.position.y = 2.08;
  root.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.26), hatMat);
  brim.position.set(0, 2.0, -0.32);
  root.add(brim);

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.76, 0.24), hatMat);
  leftLeg.position.set(-0.2, 0.4, 0);
  root.add(leftLeg);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.76, 0.24), hatMat);
  rightLeg.position.set(0.2, 0.4, 0);
  root.add(rightLeg);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), uniformMat);
  leftArm.position.set(-0.48, 1.18, 0);
  root.add(leftArm);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), uniformMat);
  rightArm.position.set(0.48, 1.18, 0);
  root.add(rightArm);

  // Guard hound alongside inspector
  const dog = new THREE.Group();
  dog.position.set(0.95, 0, -0.2);
  const fur = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.74), fur);
  body.position.y = 0.42;
  dog.add(body);
  const dHead = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.3), fur);
  dHead.position.set(0, 0.62, -0.38);
  dog.add(dHead);
  const ears = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.1), hatMat);
  ears.position.set(0, 0.76, -0.36);
  dog.add(ears);
  root.add(dog);

  return { root, leftLeg, rightLeg, leftArm, rightArm, dog };
}

export function createTrainMesh(livery, length = 14, hasRamp = false, isMoving = false) {
  const g = new THREE.Group();
  const width = 2.68;
  const height = 3.2;

  const sideMat = new THREE.MeshStandardMaterial({
    map: createTrainSideTexture(livery.body, livery.stripe),
    roughness: 0.42,
    metalness: 0.15
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: createTrainFrontTexture(livery.body, livery.stripe, isMoving),
    roughness: 0.38,
    metalness: 0.15
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: livery.roof,
    roughness: 0.5,
    metalness: 0.25
  });
  const underMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.8 });

  // Main car body (order: +x, -x, +y, -y, +z, -z)
  const car = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, length),
    [sideMat, sideMat, roofMat, underMat, frontMat, frontMat]
  );
  car.position.y = height / 2 + 0.35;
  car.castShadow = true;
  car.receiveShadow = true;
  g.add(car);

  // Rooftop AC units (gives rich silhouette when running on roofs!)
  const acMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.55 });
  const acCount = Math.max(1, Math.floor(length / 6));
  for (let i = 0; i < acCount; i++) {
    const zPos = -length / 2 + 3 + i * (length / acCount);
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 1.9), acMat);
    ac.position.set(0, height + 0.45, zPos);
    g.add(ac);
  }

  // Bogie chassis skirt
  const base = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.4, length - 0.3), underMat);
  base.position.y = 0.2;
  g.add(base);

  // Headlight glow cones on oncoming moving trains
  if (isMoving) {
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#fef08a',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    [-0.78, 0.78].forEach((hx) => {
      const beam = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.5, 10, 1, true), beamMat);
      beam.rotation.x = Math.PI / 2;
      beam.position.set(hx, 0.95, length / 2 + 2.75);
      g.add(beam);
    });
  }

  // Front boarding ramp (+Z faces the player)
  if (hasRamp) {
    const rampLen = 7.4;
    const rampTop = height + 0.35;
    const slopeLen = Math.hypot(rampLen, rampTop);
    const angle = Math.atan2(rampTop, rampLen);
    const ramp = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.1, 0.22, slopeLen),
      new THREE.MeshStandardMaterial({ map: sharedRampTex, roughness: 0.55 })
    );
    ramp.position.set(0, rampTop / 2 - 0.08, length / 2 + rampLen / 2 - 0.1);
    ramp.rotation.x = angle;
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    g.add(ramp);
  }

  return g;
}

export function createBarrierMesh(kind) {
  const g = new THREE.Group();
  const legMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.6, metalness: 0.4 });
  if (kind === 'low') {
    // Low jump barrier (~1.15m tall)
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.62, 0.22),
      new THREE.MeshStandardMaterial({ map: sharedHazardLow, roughness: 0.45 })
    );
    board.position.y = 0.82;
    board.castShadow = true;
    g.add(board);
    [-1.08, 1.08].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.12, 0.18), legMat);
      leg.position.set(lx, 0.56, 0);
      g.add(leg);
    });
  } else {
    // High overhead barrier (must roll under — bottom clearance 1.25m!)
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.68, 1.35, 0.24),
      new THREE.MeshStandardMaterial({ map: sharedHazardHigh, roughness: 0.45 })
    );
    board.position.y = 2.02;
    board.castShadow = true;
    g.add(board);
    [-1.24, 1.24].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 0.22), legMat);
      leg.position.set(lx, 1.375, 0);
      g.add(leg);
    });
  }
  return g;
}

export function createCoinMesh(sharedMat) {
  const g = new THREE.Group();
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14), sharedMat);
  coin.rotation.x = Math.PI / 2;
  g.add(coin);
  return g;
}

export function createPowerupMesh(kind) {
  const g = new THREE.Group();
  if (kind === 'magnet') {
    const u = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.13, 8, 18, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.3, emissive: '#991b1b', emissiveIntensity: 0.35 })
    );
    u.rotation.z = Math.PI;
    u.position.y = 0.12;
    g.add(u);
    const tipMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.7, roughness: 0.2 });
    [-0.42, 0.42].forEach((tx) => {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), tipMat);
      tip.position.set(tx, 0.22, 0);
      g.add(tip);
    });
  } else if (kind === 'jetpack') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.3, emissive: '#9a3412', emissiveIntensity: 0.35 });
    const tankMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.55, roughness: 0.25 });
    [-0.22, 0.22].forEach((tx) => {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.72, 10), tankMat);
      cyl.position.x = tx;
      g.add(cyl);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 10), bodyMat);
      cone.position.set(tx, 0.48, 0);
      g.add(cone);
    });
  } else if (kind === 'sneakers') {
    const mat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.35, emissive: '#14532d', emissiveIntensity: 0.4 });
    const soleMat = new THREE.MeshStandardMaterial({ color: '#fef08a', roughness: 0.3 });
    [-0.24, 0.24].forEach((sx, idx) => {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.58), mat);
      shoe.position.set(sx, idx === 0 ? 0.08 : -0.06, 0);
      g.add(shoe);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.62), soleMat);
      sole.position.set(sx, (idx === 0 ? 0.08 : -0.06) - 0.16, 0);
      g.add(sole);
    });
  } else if (kind === 'multiplier') {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.52, 0),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.2, metalness: 0.6, emissive: '#b45309', emissiveIntensity: 0.45 })
    );
    g.add(star);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.055, 8, 22),
      new THREE.MeshBasicMaterial({ color: '#fef9c3' })
    );
    g.add(ring);
  } else {
    // Mystery Box
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.88, 0.88),
      new THREE.MeshStandardMaterial({ map: sharedMysteryTex, roughness: 0.3, metalness: 0.25 })
    );
    g.add(box);
  }
  return g;
}
