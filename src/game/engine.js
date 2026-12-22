import * as THREE from 'three';
import {
  CHARACTERS,
  HOVERBOARDS,
  WORLDS,
  getUpgradeDuration
} from './data.js';
import {
  createBarrierMesh,
  createCoinMesh,
  createHoverboardMesh,
  createInspectorModel,
  createPowerupMesh,
  createRunnerModel,
  createTrainMesh
} from './models.js';
import {
  createBuildingTexture,
  createSkyGradientTexture,
  createTrackTexture,
  createWallMuralTexture
} from './textures.js';

const LANE_X = [-3.1, 0, 3.1];
const TRAIN_ROOF_Y = 3.55;
const RAMP_LEN = 7.4;
const JETPACK_Y = 8.4;
const BASE_SPEED = 24;
const MAX_SPEED = 56;
const GRAVITY = 42;
const JUMP_VEL = 15.2;
const SUPER_JUMP_VEL = 20.4;
const SEGMENT_LEN = 26;
const NUM_SEGMENTS = 9;

export class MetroDashEngine {
  constructor(canvas, audio, getSave, callbacks) {
    this.canvas = canvas;
    this.audio = audio;
    this.getSave = getSave;
    this.cb = callbacks;

    this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'revive' | 'gameover'
    this.rafId = null;
    this.lastTime = 0;
    this.time = 0;
    this.use2D = false;

    // Performance governor
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.qualityTier = 'high'; // 'high' | 'low'

    // Gameplay state
    this.lane = 1;
    this.prevLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.grounded = true;
    this.groundY = 0;
    this.coyoteTimer = 0;
    this.onTrainRoof = false;
    this.lastRoofId = null;

    this.rollTimer = 0;
    this.bufferedJump = 0;
    this.bufferedRoll = 0;
    this.speed = BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.stumbleTimer = 0;
    this.inspectorDist = 4.2;
    this.invulnTimer = 0;
    this.shakeTime = 0;
    this.shakeAmp = 0;
    this.runStartTimer = 0;
    this.revivedOnce = false;
    this.runBoosterActive = false;
    this.runMysteryBoxes = 0;
    this.lastHudPush = 0;

    // Active powerups (seconds remaining)
    this.powerups = {
      magnet: 0,
      jetpack: 0,
      sneakers: 0,
      multiplier: 0,
      hoverboard: 0
    };

    // World object arrays
    this.trackSegments = [];
    this.scenery = [];
    this.obstacles = [];
    this.coins = [];
    this.pickups = [];
    this.particles = [];
    this.nextSpawnZ = -34;
    this.obstacleIdCounter = 1;
    this.jetpackCoinZ = 0;

    // Stats for missions
    this.runStats = {
      jumps: 0,
      rolls: 0,
      powerups: 0,
      hoverboards: 0,
      lanes: 0,
      roofs: 0
    };

    this.initRenderer();
  }

  initRenderer() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false
      });
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.BasicShadowMap;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;

      this.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.contextLost = true;
      });
      this.canvas.addEventListener('webglcontextrestored', () => {
        this.contextLost = false;
        this.applyQuality();
      });

      this.init3DScene();
    } catch {
      this.use2D = true;
      this.ctx2d = this.canvas.getContext('2d');
    }
    this.handleResize();
    this.startLoop();
  }

  init3DScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.4, 240);
    this.camera.position.set(0, 6.2, 10.5);

    this.hemiLight = new THREE.HemisphereLight('#a8e1ff', '#8b7355', 0.65);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight('#fff4cf', 1.25);
    this.dirLight.position.set(18, 34, 20);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    this.dirLight.shadow.camera.near = 5;
    this.dirLight.shadow.camera.far = 120;
    const d = 26;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);

    this.skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(195, 16, 12), this.skyMat);
    this.scene.add(this.skyDome);

    // Sun orb
    this.sunMesh = new THREE.Mesh(
      new THREE.CircleGeometry(12, 24),
      new THREE.MeshBasicMaterial({ color: '#fff6d1', fog: false })
    );
    this.sunMesh.position.set(36, 48, -145);
    this.scene.add(this.sunMesh);

    // Fluffy low-poly clouds
    this.clouds = [];
    this.cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 10; i++) {
      const cGroup = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2 - j * 0.55, 0), this.cloudMat);
        puff.position.set((j - 1) * 3.1, j === 1 ? 1.1 : 0, 0);
        puff.scale.set(1.4, 0.72, 0.9);
        cGroup.add(puff);
      }
      cGroup.position.set((Math.random() - 0.5) * 140, 24 + Math.random() * 18, -35 - Math.random() * 120);
      this.scene.add(cGroup);
      this.clouds.push(cGroup);
    }

    // Shared geometries/materials
    this.trackTex = createTrackTexture();
    this.trackMat = new THREE.MeshStandardMaterial({ map: this.trackTex, roughness: 0.95 });
    this.railMat = new THREE.MeshStandardMaterial({ color: '#d1d5db', metalness: 0.78, roughness: 0.25 });
    this.coinMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      metalness: 0.68,
      roughness: 0.22,
      emissive: '#b45309',
      emissiveIntensity: 0.28
    });
    this.groundMat = new THREE.MeshStandardMaterial({ color: '#7ca85f', roughness: 0.95 });

    // Wide ground plane underneath everything
    const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(180, 260), this.groundMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.set(0, -0.14, -75);
    groundPlane.receiveShadow = true;
    this.scene.add(groundPlane);

    // Particle pool (reused cubes — super fast!)
    this.particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);

    // Build reusable track segments
    this.buildTrackSegments();

    // Build Inspector + dog
    this.inspector = createInspectorModel();
    this.inspector.root.position.set(0, 0, 3.8);
    this.scene.add(this.inspector.root);

    // Build Runner & Hoverboard
    this.rebuildRunner();

    // Apply selected world theme
    this.applyWorld(this.getSave().selectedWorld);
    this.applyQuality();
  }

  buildTrackSegments() {
    this.trackSegments.forEach((s) => this.scene.remove(s));
    this.trackSegments = [];

    for (let i = 0; i < NUM_SEGMENTS; i++) {
      const seg = new THREE.Group();
      // Main track bed for 3 lanes
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(11.4, SEGMENT_LEN), this.trackMat);
      bed.rotation.x = -Math.PI / 2;
      bed.receiveShadow = true;
      seg.add(bed);

      // 6 steel rails (2 per lane)
      LANE_X.forEach((lx) => {
        [-0.74, 0.74].forEach((offset) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, SEGMENT_LEN), this.railMat);
          rail.position.set(lx + offset, 0.06, 0);
          seg.add(rail);
        });
      });

      // Side concrete curbs
      const curbMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.85 });
      [-5.95, 5.95].forEach((cx) => {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, SEGMENT_LEN), curbMat);
        curb.position.set(cx, 0.15, 0);
        curb.receiveShadow = true;
        seg.add(curb);
      });

      // Overhead catenary steel gantry every other segment
      if (i % 2 === 0) {
        const gantryMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.5, roughness: 0.5 });
        const leftPole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 8.2, 0.32), gantryMat);
        leftPole.position.set(-6.0, 4.1, 0);
        seg.add(leftPole);
        const rightPole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 8.2, 0.32), gantryMat);
        rightPole.position.set(6.0, 4.1, 0);
        seg.add(rightPole);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.28, 0.28), gantryMat);
        beam.position.set(0, 7.9, 0);
        seg.add(beam);
      }

      seg.position.z = 26 - i * SEGMENT_LEN;
      this.scene.add(seg);
      this.trackSegments.push(seg);
    }
  }

  rebuildRunner() {
    if (this.use2D) return;
    if (this.runner) {
      this.scene.remove(this.runner.root);
      this.scene.remove(this.runner.shadow);
    }
    const save = this.getSave();
    const charDef = CHARACTERS.find((c) => c.id === save.selectedCharacter) || CHARACTERS[0];
    this.runner = createRunnerModel(charDef);
    this.scene.add(this.runner.root);
    this.scene.add(this.runner.shadow);
    this.rebuildHoverboard();
  }

  rebuildHoverboard() {
    if (this.use2D || !this.runner) return;
    while (this.runner.boardSlot.children.length) {
      this.runner.boardSlot.remove(this.runner.boardSlot.children[0]);
    }
    const save = this.getSave();
    this.activeBoardDef = HOVERBOARDS.find((b) => b.id === save.selectedBoard) || HOVERBOARDS[0];
    const boardMesh = createHoverboardMesh(this.activeBoardDef);
    this.runner.boardSlot.add(boardMesh);
  }

  applyWorld(worldId) {
    this.world = WORLDS.find((w) => w.id === worldId) || WORLDS[0];
    if (this.use2D) return;

    this.scene.fog = new THREE.Fog(this.world.fogColor, this.world.fogNear, this.world.fogFar);
    this.scene.background = new THREE.Color(this.world.skyMid);
    this.skyMat.map = createSkyGradientTexture(this.world.skyTop, this.world.skyMid, this.world.skyBottom);
    this.skyMat.needsUpdate = true;

    this.hemiLight.color.set(this.world.hemiSky);
    this.hemiLight.groundColor.set(this.world.hemiGround);
    this.hemiLight.intensity = this.world.ambientIntensity;
    this.dirLight.color.set(this.world.sunColor);
    this.dirLight.intensity = this.world.dirIntensity;
    this.groundMat.color.set(this.world.groundColor);
    this.cloudMat.color.set(this.world.cloudColor);
    this.sunMesh.material.color.set(this.world.id === 'night' ? '#e2e8f0' : '#fff6d1');

    // Rebuild side scenery to match new palette
    this.scenery.forEach((s) => this.scene.remove(s.mesh));
    this.scenery = [];
    this.populateInitialScenery();
  }

  populateInitialScenery() {
    const isNight = this.world.id === 'night';
    const wallTex = createWallMuralTexture(this.world.wallBase);
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
    const bldgMats = this.world.buildingPalette.map(
      (hex) => new THREE.MeshStandardMaterial({ map: createBuildingTexture(hex, isNight), roughness: 0.85 })
    );
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.9 });
    const lampPostMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.5 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: this.world.lampGlow });

    const count = 14;
    const spacing = 14;
    for (let i = 0; i < count; i++) {
      const z = 24 - i * spacing;
      [-1, 1].forEach((side) => {
        const g = new THREE.Group();

        // Low painted station wall
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.2, spacing), wallMat);
        wall.position.set(side * 7.8, 1.45, 0);
        wall.receiveShadow = true;
        g.add(wall);

        // Stylized building block behind the wall
        const bw = 7.5 + Math.random() * 4.5;
        const bh = 10 + Math.random() * 19;
        const bd = spacing - 1.2;
        const mat = bldgMats[Math.floor(Math.random() * bldgMats.length)];
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
        bldg.position.set(side * (12.8 + bw / 2 + Math.random() * 1.6), bh / 2 - 0.1, 0);
        g.add(bldg);

        // Alternating tree or street lamp on platform edge
        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const tree = new THREE.Group();
          tree.position.set(side * 6.85, 0.25, (Math.random() - 0.5) * 4);
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.2, 6), trunkMat);
          trunk.position.y = 1.1;
          tree.add(trunk);
          const crownColor = Math.random() > 0.5 ? this.world.treeCrown : this.world.treeCrownAlt;
          const crown = new THREE.Mesh(
            new THREE.DodecahedronGeometry(1.55, 0),
            new THREE.MeshStandardMaterial({ color: crownColor, roughness: 0.85 })
          );
          crown.position.y = 3.1;
          tree.add(crown);
          g.add(tree);
        } else {
          const lamp = new THREE.Group();
          lamp.position.set(side * 6.4, 0.25, 0);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 6), lampPostMat);
          pole.position.y = 2.6;
          lamp.add(pole);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.12), lampPostMat);
          arm.position.set(-side * 0.4, 5.15, 0);
          lamp.add(arm);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lampGlowMat);
          bulb.position.set(-side * 0.78, 5.05, 0);
          lamp.add(bulb);
          g.add(lamp);
        }

        g.position.z = z;
        this.scene.add(g);
        this.scenery.push({ mesh: g, z, len: spacing });
      });
    }
  }

  applyQuality() {
    if (this.use2D || !this.renderer) return;
    const save = this.getSave();
    const isLow = save.settings.quality === 'low' || (save.settings.quality === 'auto' && (save.settings.tvMode || this.qualityTier === 'low'));
    const dpr = isLow ? Math.min(window.devicePixelRatio || 1, 1.15) : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = !isLow;
    this.dirLight.castShadow = !isLow;
    this.handleResize();
  }

  handleResize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (!w || !h) return;

    if (this.use2D) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.viewW = w;
      this.viewH = h;
      return;
    }

    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;
    // Widen FOV slightly on narrow portrait phones so all 3 lanes stay crisp and visible!
    if (aspect < 0.75) {
      this.camera.fov = 74;
    } else if (aspect < 1.0) {
      this.camera.fov = 66;
    } else {
      this.camera.fov = 56;
    }
    this.camera.updateProjectionMatrix();
  }

  clearDynamicObjects() {
    if (!this.use2D) {
      this.obstacles.forEach((o) => this.scene.remove(o.mesh));
      this.coins.forEach((c) => this.scene.remove(c.mesh));
      this.pickups.forEach((p) => this.scene.remove(p.mesh));
      this.particles.forEach((p) => this.scene.remove(p.mesh));
    }
    this.obstacles = [];
    this.coins = [];
    this.pickups = [];
    this.particles = [];
  }

  startRun({ useHeadstart = false, useBooster = false } = {}) {
    this.clearDynamicObjects();
    this.rebuildRunner();

    this.mode = 'playing';
    this.lane = 1;
    this.prevLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.grounded = true;
    this.groundY = 0;
    this.coyoteTimer = 0;
    this.onTrainRoof = false;
    this.lastRoofId = null;

    this.rollTimer = 0;
    this.bufferedJump = 0;
    this.bufferedRoll = 0;
    this.speed = BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.stumbleTimer = 0;
    this.inspectorDist = 4.6;
    this.invulnTimer = 0;
    this.shakeTime = 0;
    this.runStartTimer = 1.6;
    this.revivedOnce = false;
    this.runBoosterActive = !!useBooster;
    this.runMysteryBoxes = 0;
    this.nextSpawnZ = -42;

    this.powerups = { magnet: 0, jetpack: 0, sneakers: 0, multiplier: 0, hoverboard: 0 };
    this.runStats = { jumps: 0, rolls: 0, powerups: 0, hoverboards: 0, lanes: 0, roofs: 0 };

    if (useHeadstart) {
      this.powerups.jetpack = 6.5;
      this.jetpackCoinZ = -18;
      this.audio.playJetpack();
    }

    // Seed exciting opening lane layout
    for (let i = 0; i < 4; i++) {
      this.spawnPattern();
    }

    this.audio.setPlaying(true, 1);
    this.cb.onModeChange?.('playing');
    this.pushHud(true);
  }

  pause() {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.audio.setPlaying(false);
    this.cb.onModeChange?.('paused');
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.mode = 'playing';
    this.lastTime = performance.now();
    this.audio.setPlaying(true, this.speed / BASE_SPEED);
    this.cb.onModeChange?.('playing');
  }

  returnToMenu() {
    this.clearDynamicObjects();
    this.mode = 'menu';
    this.playerX = 0;
    this.playerY = 0;
    this.rollTimer = 0;
    this.powerups = { magnet: 0, jetpack: 0, sneakers: 0, multiplier: 0, hoverboard: 0 };
    if (this.runner) {
      this.runner.root.position.set(0, 0, 0);
      this.runner.root.rotation.set(0, 0, 0);
      this.runner.boardSlot.visible = false;
      this.runner.jetpack.visible = false;
      this.runner.magnetAura.visible = false;
      this.runner.multAura.visible = false;
    }
    this.audio.setPlaying(false);
    this.cb.onModeChange?.('menu');
  }

  revive() {
    if (this.mode !== 'revive') return;
    this.revivedOnce = true;
    this.clearNearbyObstacles(26);
    this.mode = 'playing';
    this.invulnTimer = 2.6;
    this.stumbleTimer = 0;
    this.inspectorDist = 7.5;
    this.playerVy = Math.max(this.playerVy, 0);
    this.spawnBurst(this.playerX, this.playerY + 1.2, 0, '#38bdf8', 22);
    this.audio.playRevive();
    this.audio.setPlaying(true, this.speed / BASE_SPEED);
    this.lastTime = performance.now();
    this.cb.onModeChange?.('playing');
  }

  finishGameOver() {
    this.mode = 'gameover';
    this.audio.setPlaying(false);
    this.cb.onRunEnd?.({
      score: Math.floor(this.score),
      coins: this.runCoins,
      distance: Math.floor(this.distance),
      mysteryBoxes: this.runMysteryBoxes,
      stats: { ...this.runStats }
    });
    this.cb.onModeChange?.('gameover');
  }

  moveLeft() {
    if (this.mode !== 'playing') return;
    if (this.lane > 0) {
      this.prevLane = this.lane;
      this.lane -= 1;
      this.runStats.lanes += 1;
      this.audio.playLane();
    }
  }

  moveRight() {
    if (this.mode !== 'playing') return;
    if (this.lane < 2) {
      this.prevLane = this.lane;
      this.lane += 1;
      this.runStats.lanes += 1;
      this.audio.playLane();
    }
  }

  jump() {
    if (this.mode !== 'playing') return;
    if (this.powerups.jetpack > 0) return;
    if (this.grounded || this.coyoteTimer > 0) {
      this.executeJump();
    } else {
      this.bufferedJump = 0.16;
    }
  }

  executeJump() {
    const sneakersActive = this.powerups.sneakers > 0;
    const boardBoost = this.powerups.hoverboard > 0 ? (this.activeBoardDef?.jumpBoost || 1) : 1;
    this.playerVy = (sneakersActive ? SUPER_JUMP_VEL : JUMP_VEL) * boardBoost;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.rollTimer = 0;
    this.bufferedJump = 0;
    this.runStats.jumps += 1;
    this.audio.playJump(sneakersActive || boardBoost > 1.1);
    this.spawnBurst(this.playerX, this.playerY + 0.1, 0, '#e2e8f0', 6);
  }

  roll() {
    if (this.mode !== 'playing') return;
    if (this.powerups.jetpack > 0) return;
    if (!this.grounded) {
      // Fast-drop slam straight into a roll!
      this.playerVy = -34;
      this.bufferedRoll = 0.25;
      return;
    }
    this.rollTimer = 0.68;
    this.runStats.rolls += 1;
    this.audio.playRoll();
  }

  activateHoverboard() {
    if (this.mode !== 'playing') return;
    if (this.powerups.hoverboard > 0 || this.powerups.jetpack > 0) return;
    const save = this.getSave();
    if (save.hoverboards <= 0) {
      this.cb.onToast?.('No hoverboards left — visit Shop!');
      return;
    }
    save.hoverboards -= 1;
    this.powerups.hoverboard = 28;
    this.runStats.hoverboards += 1;
    this.audio.playHoverboardOn();
    this.spawnBurst(this.playerX, this.playerY + 0.3, 0, this.activeBoardDef?.glowColor || '#38bdf8', 16);
    this.cb.onSaveDirty?.();
    this.pushHud(true);
  }

  spawnPattern() {
    const liveries = this.world.trainPalette;
    const pickLivery = () => liveries[Math.floor(Math.random() * liveries.length)];
    const zBase = this.nextSpawnZ;
    const roll = Math.random();
    const diff = Math.min(1, (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED));

    if (roll < 0.22) {
      // Classic ramp-to-roof run with side obstacle
      const rampLane = Math.floor(Math.random() * 3);
      this.addTrain(rampLane, zBase - 14, 15, pickLivery(), true, false);
      this.addCoinLine(rampLane, zBase - 2, -22, 6, TRAIN_ROOF_Y + 0.9, true);

      // Adjacent high or low barrier or train
      const otherLane = (rampLane + 1 + Math.floor(Math.random() * 2)) % 3;
      this.addBarrier(otherLane, zBase - 10, Math.random() > 0.5 ? 'low' : 'high');
      if (Math.random() < 0.5 + diff * 0.3) {
        const thirdLane = [0, 1, 2].find((l) => l !== rampLane && l !== otherLane);
        this.addTrain(thirdLane, zBase - 18, 16, pickLivery(), false, false);
      }
      this.nextSpawnZ -= 38;
    } else if (roll < 0.44) {
      // Moving oncoming express train (always leaves 2 safe lanes!)
      const movingLane = Math.floor(Math.random() * 3);
      this.addTrain(movingLane, zBase - 32, 16, pickLivery(), false, true);
      const safeLane = (movingLane + 1) % 3;
      this.addCoinLine(safeLane, zBase - 6, -24, 6, 1.0, false);
      if (Math.random() < 0.65) {
        const thirdLane = (movingLane + 2) % 3;
        this.addBarrier(thirdLane, zBase - 10, Math.random() > 0.5 ? 'low' : 'high');
      }
      this.nextSpawnZ -= 38;
    } else if (roll < 0.68) {
      // Dual barrier gauntlet (jump + roll + guaranteed coin arcs!)
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
      this.addBarrier(lanes[0], zBase - 4, 'low');
      this.addCoinArc(lanes[0], zBase - 4, 2.55);
      this.addBarrier(lanes[1], zBase - 4, 'high');
      this.addCoinLine(lanes[1], zBase - 2, -6, 3, 0.72, false);
      if (Math.random() < 0.6) {
        this.addTrain(lanes[2], zBase - 12, 15, pickLivery(), Math.random() < 0.45, false);
      } else {
        this.addCoinLine(lanes[2], zBase + 2, -16, 6, 1.0, false);
      }
      this.nextSpawnZ -= 30;
    } else if (roll < 0.85) {
      // Double static train corridor with sweeping coins in free lane
      const freeLane = Math.floor(Math.random() * 3);
      [0, 1, 2].forEach((l) => {
        if (l !== freeLane) {
          this.addTrain(l, zBase - 12, 16, pickLivery(), Math.random() < 0.35, false);
        }
      });
      this.addCoinLine(freeLane, zBase + 1, -21, 7, 1.0, false);
      if (Math.random() < 0.65) {
        this.addBarrier(freeLane, zBase - 18, Math.random() > 0.5 ? 'low' : 'high');
      }
      this.nextSpawnZ -= 35;
    } else {
      // Open coin diagonal sweep + breather
      const startL = Math.random() < 0.5 ? 0 : 2;
      for (let i = 0; i < 6; i++) {
        const lane = Math.min(2, Math.max(0, startL === 0 ? Math.floor(i / 2) : 2 - Math.floor(i / 2)));
        this.addCoin(LANE_X[lane], 1.0, zBase - i * 3.4);
      }
      this.nextSpawnZ -= 26;
    }

    // Occasional power-up or mystery box on a safe spot
    if (Math.random() < 0.34) {
      const pLane = Math.floor(Math.random() * 3);
      const r = Math.random();
      const kind = r < 0.25 ? 'magnet'
        : r < 0.46 ? 'jetpack'
          : r < 0.66 ? 'sneakers'
            : r < 0.84 ? 'multiplier'
              : 'mystery';
      this.addPickup(pLane, zBase - 2, kind);
    }
  }

  addTrain(lane, z, length, livery, hasRamp, isMoving) {
    const id = this.obstacleIdCounter++;
    let mesh = null;
    if (!this.use2D) {
      mesh = createTrainMesh(livery, length, hasRamp, isMoving);
      mesh.position.set(LANE_X[lane], 0, z);
      this.scene.add(mesh);
    }
    this.obstacles.push({
      id,
      type: 'train',
      lane,
      x: LANE_X[lane],
      z,
      halfLen: length / 2,
      halfW: 1.32,
      height: TRAIN_ROOF_Y,
      hasRamp,
      isMoving,
      moveSpeed: isMoving ? 15 + Math.random() * 9 : 0,
      hornPlayed: false,
      color: livery.body,
      mesh
    });
  }

  addBarrier(lane, z, kind) {
    const id = this.obstacleIdCounter++;
    let mesh = null;
    if (!this.use2D) {
      mesh = createBarrierMesh(kind);
      mesh.position.set(LANE_X[lane], 0, z);
      this.scene.add(mesh);
    }
    this.obstacles.push({
      id,
      type: kind === 'low' ? 'barrierLow' : 'barrierHigh',
      lane,
      x: LANE_X[lane],
      z,
      halfLen: 0.38,
      halfW: 1.25,
      height: kind === 'low' ? 1.12 : 2.7,
      mesh
    });
  }

  addCoin(x, y, z) {
    let mesh = null;
    if (!this.use2D) {
      mesh = createCoinMesh(this.coinMat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = z * 0.2;
      this.scene.add(mesh);
    }
    this.coins.push({ x, y, z, collected: false, magnetized: false, mesh });
  }

  addCoinLine(lane, zStart, zEnd, count, y, isRamp = false) {
    const x = LANE_X[lane];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : i / (count - 1);
      const z = zStart + (zEnd - zStart) * t;
      const cy = isRamp ? Math.min(y, 1.0 + t * y * 1.1) : y;
      this.addCoin(x, cy, z);
    }
  }

  addCoinArc(lane, zCenter, peakY) {
    const x = LANE_X[lane];
    for (let i = -2; i <= 2; i++) {
      const t = i / 2;
      const y = peakY - t * t * (peakY - 1.0);
      this.addCoin(x, y, zCenter + i * 2.2);
    }
  }

  addPickup(lane, z, kind) {
    let mesh = null;
    if (!this.use2D) {
      mesh = createPowerupMesh(kind);
      mesh.position.set(LANE_X[lane], 1.35, z);
      this.scene.add(mesh);
    }
    this.pickups.push({ kind, x: LANE_X[lane], y: 1.35, z, collected: false, mesh });
  }

  spawnBurst(x, y, z, colorHex, count = 10) {
    if (this.use2D || this.particles.length > 90) return;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.5;
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(angle) * spd,
        vy: 2 + Math.random() * 6,
        vz: (Math.random() - 0.5) * spd,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.55
      });
    }
  }

  clearNearbyObstacles(rangeZ = 28) {
    this.obstacles = this.obstacles.filter((o) => {
      if (o.z + o.halfLen > -rangeZ && o.z - o.halfLen < 6) {
        if (o.mesh) {
          this.spawnBurst(o.x, 1.5, o.z, '#facc15', 8);
          this.scene.remove(o.mesh);
        }
        return false;
      }
      return true;
    });
  }

  handleImpact(isFatal, obs) {
    if (this.invulnTimer > 0) return;

    // Hoverboard absorbs any crash with a massive blast wave!
    if (this.powerups.hoverboard > 0) {
      this.powerups.hoverboard = 0;
      this.invulnTimer = 1.65;
      this.shakeTime = 0.35;
      this.shakeAmp = 0.55;
      this.clearNearbyObstacles(30);
      this.spawnBurst(this.playerX, this.playerY + 1, 0, this.activeBoardDef?.glowColor || '#38bdf8', 28);
      this.audio.playHoverboardBreak();
      this.cb.onToast?.('Hoverboard saved you!');
      return;
    }

    if (!isFatal) {
      if (this.stumbleTimer > 0) {
        // Caught on second stumble!
        this.triggerCrash();
        return;
      }
      this.stumbleTimer = 6.2;
      this.inspectorDist = 1.7;
      this.shakeTime = 0.22;
      this.shakeAmp = 0.34;
      this.audio.playStumble();
      this.spawnBurst(this.playerX, this.playerY + 1, 0, '#fbbf24', 12);
      if (obs && obs.type === 'train') {
        this.lane = this.prevLane;
      }
      return;
    }

    this.triggerCrash();
  }

  triggerCrash() {
    this.shakeTime = 0.45;
    this.shakeAmp = 0.72;
    this.spawnBurst(this.playerX, this.playerY + 1.2, 0, '#ff5d3a', 26);
    this.audio.playCrash();
    this.audio.setPlaying(false);

    const save = this.getSave();
    if (!this.revivedOnce && save.keys > 0) {
      this.mode = 'revive';
      this.cb.onModeChange?.('revive');
    } else {
      this.finishGameOver();
    }
  }

  getActiveMultiplier() {
    const save = this.getSave();
    let m = save.multiplierLevel || 1;
    if (this.runBoosterActive) m += 5;
    if (this.powerups.multiplier > 0) m *= 2;
    return m;
  }

  pushHud(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 70) return;
    this.lastHudPush = now;
    this.cb.onHudUpdate?.({
      score: Math.floor(this.score),
      coins: this.runCoins,
      distance: Math.floor(this.distance),
      multiplier: this.getActiveMultiplier(),
      speed: Math.round(this.speed),
      powerups: { ...this.powerups },
      hoverboardStock: this.getSave().hoverboards
    });
  }

  startLoop() {
    this.lastTime = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      this.time += dt;

      // Adaptive FPS governor
      if (this.mode === 'playing' && this.getSave().settings.quality === 'auto') {
        this.fpsAccum += rawDt;
        this.fpsFrames += 1;
        if (this.fpsAccum >= 2.5) {
          const avgFps = this.fpsFrames / this.fpsAccum;
          const nextTier = avgFps < 36 ? 'low' : 'high';
          if (nextTier !== this.qualityTier && avgFps < 36) {
            this.qualityTier = 'low';
            this.applyQuality();
          }
          this.fpsAccum = 0;
          this.fpsFrames = 0;
        }
      }

      if (this.mode === 'playing') {
        this.updatePlaying(dt);
      } else if (this.mode === 'menu') {
        this.updateMenu(dt);
      } else if (this.mode === 'paused' || this.mode === 'revive' || this.mode === 'gameover') {
        this.updateIdleCamera(dt);
      }

      if (this.use2D) {
        this.render2D();
      } else if (!this.contextLost) {
        this.renderer.render(this.scene, this.camera);
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  updateMenu(dt) {
    if (this.use2D) return;
    // Live sunlit world scrolling gently beneath the title screen!
    const menuSpeed = 6.5;
    this.scrollWorld(dt, menuSpeed);
    if (this.runner) {
      this.runner.root.position.set(0, 0, 0);
      this.runner.root.rotation.set(0, Math.PI + Math.sin(this.time * 0.65) * 0.42, 0);
      this.runner.body.position.y = Math.abs(Math.sin(this.time * 5.2)) * 0.08;
      this.runner.leftArm.rotation.x = Math.sin(this.time * 5.2) * 0.35;
      this.runner.rightArm.rotation.x = -Math.sin(this.time * 5.2) * 0.35;
      this.runner.leftLeg.rotation.x = -Math.sin(this.time * 5.2) * 0.28;
      this.runner.rightLeg.rotation.x = Math.sin(this.time * 5.2) * 0.28;
      this.runner.shadow.position.set(0, 0.03, 0);
    }
    this.inspector.root.visible = false;
    this.camera.position.set(Math.sin(this.time * 0.28) * 1.4, 2.35, 6.9);
    this.camera.lookAt(0, 0.78, -2.5);
  }

  updateIdleCamera() {
    if (this.use2D) return;
    this.clouds.forEach((c) => {
      c.position.x += 0.01;
      if (c.position.x > 80) c.position.x = -80;
    });
  }

  scrollWorld(dt, spd) {
    this.trackSegments.forEach((seg) => {
      seg.position.z += spd * dt;
      if (seg.position.z > 32) {
        seg.position.z -= NUM_SEGMENTS * SEGMENT_LEN;
      }
    });

    this.scenery.forEach((s) => {
      s.z += spd * dt;
      if (s.z > 32) {
        s.z -= 14 * s.len;
      }
      s.mesh.position.z = s.z;
    });

    this.clouds.forEach((c) => {
      c.position.z += spd * 0.08 * dt;
      if (c.position.z > 18) {
        c.position.z = -145;
      }
    });
  }

  updatePlaying(dt) {
    const save = this.getSave();

    // Smooth speed escalation
    this.speed = Math.min(MAX_SPEED, BASE_SPEED + this.distance * 0.0185);
    const jetBonus = this.powerups.jetpack > 0 ? 12 : 0;
    const moveSpd = this.speed + jetBonus;

    this.distance += moveSpd * dt;
    this.score += moveSpd * dt * 1.18 * this.getActiveMultiplier();
    this.audio.updateTempo(moveSpd / BASE_SPEED);

    // Timers
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.stumbleTimer > 0) {
      this.stumbleTimer -= dt;
      if (this.stumbleTimer <= 0) this.inspectorDist = 9.5;
    }
    if (this.runStartTimer > 0) this.runStartTimer -= dt;
    if (this.bufferedJump > 0) this.bufferedJump -= dt;
    if (this.bufferedRoll > 0) this.bufferedRoll -= dt;
    if (this.rollTimer > 0) this.rollTimer -= dt;
    if (this.shakeTime > 0) this.shakeTime -= dt;

    Object.keys(this.powerups).forEach((k) => {
      if (this.powerups[k] > 0) {
        this.powerups[k] = Math.max(0, this.powerups[k] - dt);
      }
    });

    // Smooth horizontal lane glide
    const targetX = LANE_X[this.lane];
    const snapRate = save.selectedCharacter === 'bolt' ? 18 : 14.5;
    this.playerX += (targetX - this.playerX) * Math.min(1, snapRate * dt);

    // Track scroll
    this.scrollWorld(dt, moveSpd);

    // Spawn ahead
    this.nextSpawnZ += moveSpd * dt;
    while (this.nextSpawnZ > -145) {
      this.spawnPattern();
    }

    // Jetpack sky coin ribbons
    if (this.powerups.jetpack > 0) {
      this.jetpackCoinZ += moveSpd * dt;
      if (this.jetpackCoinZ > 4.2) {
        this.jetpackCoinZ = 0;
        const lane = Math.floor(this.distance * 0.08) % 3;
        this.addCoin(LANE_X[lane], JETPACK_Y + 0.5, -108);
        if (Math.random() < 0.35) {
          this.addCoin(LANE_X[(lane + 1) % 3], JETPACK_Y + 0.5, -108);
        }
      }
    }

    // Determine ground surface under runner (ground = 0, or train roof / ramp!)
    let surfaceY = 0;
    let onRamp = false;
    let underTrainId = null;

    for (let i = 0; i < this.obstacles.length; i++) {
      const o = this.obstacles[i];
      o.z += (moveSpd + (o.moveSpeed || 0)) * dt;
      if (o.mesh) o.mesh.position.z = o.z;

      if (o.type === 'train' && o.isMoving && !o.hornPlayed && o.z > -72 && o.z < -25 && Math.abs(this.playerX - o.x) < 3.6) {
        o.hornPlayed = true;
        this.audio.playTrainHorn();
      }

      if (o.type === 'train' && Math.abs(this.playerX - o.x) < o.halfW + 0.18) {
        const trainFront = o.z + o.halfLen;
        const trainBack = o.z - o.halfLen;
        // Boarding ramp check
        if (o.hasRamp && !o.isMoving) {
          const rampFront = trainFront + RAMP_LEN;
          if (rampFront >= 0 && trainFront <= 0) {
            const t = Math.min(1, Math.max(0, rampFront / RAMP_LEN));
            const ry = t * o.height;
            if (this.playerY >= ry - 0.85) {
              surfaceY = Math.max(surfaceY, ry);
              onRamp = true;
              underTrainId = o.id;
            }
          }
        }
        // Train roof surface
        if (trainFront >= -0.25 && trainBack <= 0.25) {
          if (this.playerY >= o.height - 0.72) {
            surfaceY = Math.max(surfaceY, o.height);
            underTrainId = o.id;
          }
        }
      }
    }

    // Vertical physics (Jetpack vs normal gravity)
    if (this.powerups.jetpack > 0) {
      this.playerY += (JETPACK_Y - this.playerY) * Math.min(1, 5.5 * dt);
      this.playerVy = 0;
      this.grounded = false;
      this.rollTimer = 0;
    } else {
      const gravScale = this.powerups.hoverboard > 0 ? (this.activeBoardDef?.gravityScale || 1) : 1;
      if (onRamp && this.playerVy <= 1.5) {
        this.playerY = surfaceY;
        this.playerVy = 0;
        this.grounded = true;
        this.groundY = surfaceY;
        this.coyoteTimer = 0.09;
      } else {
        this.playerVy -= GRAVITY * gravScale * dt;
        this.playerY += this.playerVy * dt;
        if (this.playerY <= surfaceY) {
          this.playerY = surfaceY;
          this.playerVy = 0;
          if (!this.grounded && this.bufferedRoll > 0) {
            this.rollTimer = 0.65;
            this.bufferedRoll = 0;
            this.runStats.rolls += 1;
            this.audio.playRoll();
          }
          this.grounded = true;
          this.groundY = surfaceY;
          this.coyoteTimer = 0.1;
          if (this.bufferedJump > 0) {
            this.executeJump();
          }
        } else {
          this.grounded = false;
          this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        }
      }
    }

    // Count distinct train roofs visited for missions
    if (underTrainId && surfaceY >= TRAIN_ROOF_Y - 0.1 && underTrainId !== this.lastRoofId && this.powerups.jetpack <= 0) {
      this.lastRoofId = underTrainId;
      this.runStats.roofs += 1;
    }

    // Collision check (skip while jetpacking high above trains)
    if (this.powerups.jetpack <= 0 && this.mode === 'playing') {
      const pHalfW = 0.36;
      const pHeight = this.rollTimer > 0 ? 0.85 : 1.75;

      for (let i = 0; i < this.obstacles.length; i++) {
        const o = this.obstacles[i];
        if (Math.abs(this.playerX - o.x) >= o.halfW + pHalfW) continue;

        const front = o.z + o.halfLen;
        const back = o.z - o.halfLen;
        if (front < -0.35 || back > 0.35) continue;

        if (o.type === 'train') {
          if (this.playerY >= o.height - 0.68) continue;
          if (o.hasRamp && front <= 0.5 && this.playerY >= 0.4) continue;
          // Forgiving side scrape if lane was switched straight into side of train
          const wasHeadOn = front < 1.35 && front > -0.3;
          this.handleImpact(wasHeadOn, o);
          if (this.mode !== 'playing') return;
        } else if (o.type === 'barrierLow') {
          if (this.playerY >= 0.92) continue;
          this.handleImpact(true, o);
          if (this.mode !== 'playing') return;
        } else if (o.type === 'barrierHigh') {
          if (this.rollTimer > 0 || this.playerY >= 2.55) continue;
          this.handleImpact(true, o);
          if (this.mode !== 'playing') return;
        }
      }
    }

    // Recycle passed obstacles
    this.obstacles = this.obstacles.filter((o) => {
      if (o.z - o.halfLen > 24) {
        if (o.mesh) this.scene.remove(o.mesh);
        return false;
      }
      return true;
    });

    // Update & collect coins (with magnet pull!)
    const magnetRadius = this.powerups.magnet > 0
      ? 16
      : (this.powerups.hoverboard > 0 ? (this.activeBoardDef?.magnetBonus || 0) : 0);
    const coinMult = this.powerups.hoverboard > 0 ? (this.activeBoardDef?.coinBonus || 1) : 1;

    this.coins = this.coins.filter((c) => {
      if (c.collected) return false;
      c.z += moveSpd * dt;

      if (magnetRadius > 0 && c.z > -18 && c.z < 3 && Math.hypot(c.x - this.playerX, c.y - (this.playerY + 1), c.z) < magnetRadius) {
        c.magnetized = true;
      }
      if (c.magnetized) {
        c.x += (this.playerX - c.x) * Math.min(1, 16 * dt);
        c.y += (this.playerY + 1.0 - c.y) * Math.min(1, 16 * dt);
        c.z += (0 - c.z) * Math.min(1, 16 * dt);
      }

      if (c.mesh) {
        c.mesh.position.set(c.x, c.y + Math.sin(this.time * 4 + c.z * 0.2) * 0.08, c.z);
        c.mesh.rotation.y += dt * 4.2;
      }

      const dx = Math.abs(c.x - this.playerX);
      const dy = Math.abs(c.y - (this.playerY + 0.95));
      const dz = Math.abs(c.z);
      if (dx < 1.05 && dy < 1.45 && dz < 1.25) {
        c.collected = true;
        this.runCoins += coinMult;
        this.score += 12 * coinMult;
        this.audio.playCoin();
        if (c.mesh) {
          this.spawnBurst(c.x, c.y, c.z, '#fde047', 4);
          this.scene.remove(c.mesh);
        }
        return false;
      }

      if (c.z > 14) {
        if (c.mesh) this.scene.remove(c.mesh);
        return false;
      }
      return true;
    });

    // Update & collect power-ups / mystery boxes
    this.pickups = this.pickups.filter((p) => {
      if (p.collected) return false;
      p.z += moveSpd * dt;
      if (p.mesh) {
        p.mesh.position.set(p.x, p.y + Math.sin(this.time * 4.5) * 0.22, p.z);
        p.mesh.rotation.y += dt * 2.8;
      }

      if (Math.abs(p.x - this.playerX) < 1.15 && Math.abs(p.y - (this.playerY + 1.0)) < 1.8 && Math.abs(p.z) < 1.35) {
        p.collected = true;
        this.runStats.powerups += 1;
        if (p.kind === 'mystery') {
          this.runMysteryBoxes += 1;
          this.audio.playMissionComplete();
          this.cb.onToast?.('Mystery Box collected!');
        } else if (p.kind === 'jetpack') {
          this.powerups.jetpack = getUpgradeDuration(save, 'jetpack');
          this.jetpackCoinZ = 0;
          this.audio.playJetpack();
          this.cb.onToast?.('JETPACK!');
        } else {
          this.powerups[p.kind] = getUpgradeDuration(save, p.kind);
          this.audio.playPowerup();
          const labels = { magnet: 'COIN MAGNET!', sneakers: 'SUPER SNEAKERS!', multiplier: '2x SCORE!' };
          this.cb.onToast?.(labels[p.kind] || 'POWER-UP!');
        }
        if (p.mesh) {
          this.spawnBurst(p.x, p.y, p.z, '#38bdf8', 14);
          this.scene.remove(p.mesh);
        }
        return false;
      }

      if (p.z > 14) {
        if (p.mesh) this.scene.remove(p.mesh);
        return false;
      }
      return true;
    });

    // Update particles
    this.particles = this.particles.filter((pt) => {
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        return false;
      }
      pt.vy -= 18 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      const sc = pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(sc);
      return true;
    });

    // Animate 3D Runner & Inspector & Camera
    if (!this.use2D) {
      this.animate3DEntities(dt, moveSpd, targetX, surfaceY);
    }

    this.pushHud(false);
  }

  animate3DEntities(dt, moveSpd, targetX, surfaceY) {
    const r = this.runner;
    const isJet = this.powerups.jetpack > 0;
    const isBoard = this.powerups.hoverboard > 0 && !isJet;
    const isRoll = this.rollTimer > 0 && !isJet;
    const isSneak = this.powerups.sneakers > 0;

    r.root.position.set(this.playerX, this.playerY, 0);
    // Subtle lane-bank lean
    const bank = (this.playerX - targetX) * 0.14;
    r.root.rotation.z = bank;
    r.root.rotation.y = isBoard ? 0.34 : 0;

    // Blink briefly during post-revive/shield invulnerability
    r.root.visible = this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 14) % 2 === 0;

    if (isJet) {
      r.body.rotation.x = -0.68;
      r.body.position.y = 0.25;
      r.leftArm.rotation.x = -0.8;
      r.rightArm.rotation.x = -0.8;
      r.leftLeg.rotation.x = 0.25;
      r.rightLeg.rotation.x = 0.1;
      r.jetpack.visible = true;
      r.flames.forEach((f, idx) => {
        f.scale.set(1, 0.8 + Math.sin(this.time * 42 + idx) * 0.35, 1);
      });
    } else if (isRoll) {
      r.body.rotation.x = -this.time * 16;
      r.body.position.y = -0.45;
      r.body.scale.set(1, 0.65, 1);
      r.jetpack.visible = false;
    } else if (isBoard) {
      r.body.rotation.x = 0.1;
      r.body.position.y = 0.18 + Math.sin(this.time * 10) * 0.04;
      r.body.scale.set(1, 1, 1);
      r.leftArm.rotation.x = -0.45;
      r.rightArm.rotation.x = 0.45;
      r.leftLeg.rotation.x = -0.15;
      r.rightLeg.rotation.x = 0.2;
      r.jetpack.visible = false;
    } else {
      r.body.rotation.x = this.grounded ? 0.12 : -0.1;
      r.body.scale.set(1, 1, 1);
      const stride = this.time * (moveSpd * 0.56);
      if (this.grounded) {
        r.body.position.y = Math.abs(Math.sin(stride)) * 0.14;
        r.leftLeg.rotation.x = Math.sin(stride) * 0.9;
        r.rightLeg.rotation.x = -Math.sin(stride) * 0.9;
        r.leftArm.rotation.x = -Math.sin(stride) * 0.82;
        r.rightArm.rotation.x = Math.sin(stride) * 0.82;
      } else {
        r.body.position.y = 0;
        r.leftLeg.rotation.x = 0.55;
        r.rightLeg.rotation.x = -0.5;
        r.leftArm.rotation.x = -0.9;
        r.rightArm.rotation.x = 0.6;
      }
      r.jetpack.visible = false;
    }

    r.boardSlot.visible = isBoard;
    r.magnetAura.visible = this.powerups.magnet > 0;
    if (r.magnetAura.visible) r.magnetAura.rotation.z += dt * 4;
    r.multAura.visible = this.powerups.multiplier > 0;
    if (r.multAura.visible) r.multAura.rotation.z -= dt * 3;
    r.superSneakerMeshes.forEach(({ shoeGroup, glow }) => {
      shoeGroup.scale.setScalar(isSneak ? 1.48 : 1);
      glow.visible = isSneak;
    });

    // Dynamic shadow on ground or train roof
    r.shadow.position.set(this.playerX, surfaceY + 0.04, 0);
    const heightAbove = Math.max(0, this.playerY - surfaceY);
    const shScale = Math.max(0.35, 1.0 - heightAbove * 0.1);
    r.shadow.scale.setScalar(shScale);

    // Chasing Inspector & hound
    const showInspector = this.runStartTimer > 0 || this.stumbleTimer > 0;
    this.inspector.root.visible = showInspector && !isJet;
    if (this.inspector.root.visible) {
      const targetInsZ = this.runStartTimer > 0 ? 3.2 + (1.6 - this.runStartTimer) * 4.5 : this.inspectorDist;
      this.inspector.root.position.x += (this.playerX - this.inspector.root.position.x) * Math.min(1, 9 * dt);
      this.inspector.root.position.z += (targetInsZ - this.inspector.root.position.z) * Math.min(1, 6 * dt);
      this.inspector.root.position.y = Math.max(0, this.playerY * 0.3);
      const isStr = this.time * 15;
      this.inspector.leftLeg.rotation.x = Math.sin(isStr) * 0.75;
      this.inspector.rightLeg.rotation.x = -Math.sin(isStr) * 0.75;
      this.inspector.leftArm.rotation.x = -Math.sin(isStr) * 0.65;
      this.inspector.rightArm.rotation.x = Math.sin(isStr) * 0.65;
      this.inspector.dog.position.y = Math.abs(Math.sin(isStr * 1.4)) * 0.16;
    }

    // Dynamic chase camera with shake & speed FOV
    let camX = this.playerX * 0.62;
    let camY = 5.4 + this.playerY * 0.72;
    let camZ = 10.6 + (isJet ? 1.8 : 0);
    if (this.shakeTime > 0) {
      camX += (Math.random() - 0.5) * this.shakeAmp;
      camY += (Math.random() - 0.5) * this.shakeAmp;
    }
    this.camera.position.x += (camX - this.camera.position.x) * Math.min(1, 8.5 * dt);
    this.camera.position.y += (camY - this.camera.position.y) * Math.min(1, 7 * dt);
    this.camera.position.z += (camZ - this.camera.position.z) * Math.min(1, 6 * dt);
    this.camera.lookAt(this.playerX * 0.38, this.playerY * 0.65 + 1.85, -14);
  }

  // Fallback crisp pseudo-3D canvas renderer for legacy devices without WebGL
  render2D() {
    const ctx = this.ctx2d;
    const w = this.viewW || this.canvas.width;
    const h = this.viewH || this.canvas.height;
    const world = this.world || WORLDS[0];

    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, world.skyTop);
    sky.addColorStop(1, world.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = world.groundColor;
    ctx.fillRect(0, h * 0.45, w, h * 0.55);

    const horizonY = h * 0.42;
    const proj = (x, y, z) => {
      const dist = Math.max(2, -z + 10);
      const scale = Math.min(w, h) * 0.9 / dist;
      return { sx: w / 2 + x * scale, sy: horizonY + (4.5 - y) * scale, s: scale };
    };

    // Track trapezoid
    const bl = proj(-5.8, 0, 4);
    const br = proj(5.8, 0, 4);
    const tl = proj(-5.8, 0, -120);
    const tr = proj(5.8, 0, -120);
    ctx.fillStyle = '#7f7568';
    ctx.beginPath();
    ctx.moveTo(bl.sx, bl.sy);
    ctx.lineTo(br.sx, br.sy);
    ctx.lineTo(tr.sx, tr.sy);
    ctx.lineTo(tl.sx, tl.sy);
    ctx.closePath();
    ctx.fill();

    // Rails
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 2;
    LANE_X.forEach((lx) => {
      [-0.7, 0.7].forEach((off) => {
        const p1 = proj(lx + off, 0, 4);
        const p2 = proj(lx + off, 0, -120);
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();
      });
    });

    // Draw obstacles back-to-front
    [...this.obstacles].sort((a, b) => a.z - b.z).forEach((o) => {
      if (o.z > 6 || o.z < -130) return;
      const p = proj(o.x, o.type === 'barrierHigh' ? 2.0 : o.height / 2, o.z);
      ctx.fillStyle = o.type === 'train' ? (o.color || '#e03e36') : (o.type === 'barrierLow' ? '#ff6b1a' : '#f59e0b');
      const bw = o.halfW * 2 * p.s;
      const bh = (o.type === 'barrierHigh' ? 1.2 : o.height) * p.s;
      ctx.fillRect(p.sx - bw / 2, p.sy - bh / 2, bw, bh);
    });

    // Coins
    ctx.fillStyle = '#facc15';
    this.coins.forEach((c) => {
      if (c.z > 4 || c.z < -120) return;
      const p = proj(c.x, c.y, c.z);
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, Math.max(2, 0.42 * p.s), 0, Math.PI * 2);
      ctx.fill();
    });

    // Runner avatar
    const rp = proj(this.playerX, this.playerY + 0.9, 0);
    ctx.fillStyle = '#2563eb';
    const rh = this.rollTimer > 0 ? rp.s * 0.9 : rp.s * 1.8;
    ctx.fillRect(rp.sx - rp.s * 0.4, rp.sy - rh / 2, rp.s * 0.8, rh);
    ctx.fillStyle = '#ff6b4a';
    ctx.beginPath();
    ctx.arc(rp.sx, rp.sy - rh * 0.45, rp.s * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.clearDynamicObjects();
    if (this.renderer) this.renderer.dispose();
  }
}
