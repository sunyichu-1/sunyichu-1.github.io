import * as THREE from './assets/three.module.js';

/* ============================================================
   果栋橙的星球 · 3D 星球首页（高清重制版）
   - 更高精细度：高分星球、柔和 PBR 材质、环境反射、大气光晕、
     程序化草地/花丛、高清地标、云层与水面波纹
   - “关于我”地标：圆润鲜亮的大橙子 + 绿叶 + 果皮细节
   - NPC 互动：小羊 / 小兔 / 小狐狸 / 小机器人会在星球上随机跑动，
     点一下会轮流触发打招呼、转圈、跳舞、逃跑等不同互动；向导小星也可以点
   - 元旦氛围：元旦快乐横幅 + 定时绽放的 2D 高清烟花
   - 原有交互保持：拖动旋转、缩放、复位、自动旋转、顶部导航翻转星球、
     点击地标/导航先转星球再进入板块，X / Esc 回到星球
   ============================================================ */

const R = 9.3; // 星球半径扩大到原来的 1.5 倍；地标、建筑、NPC 等模型尺寸保持不变
const SKY_SCALE = 1.5; // 卫星、云朵、飞鸟、热气球的轨道同步外扩，避免被更大的星球挡住
const LAKE_LOC = { lon: 20, lat: -43 }; // 一整片相连的大湖：位于星球正面偏下，覆盖原来小池塘与大湖之间的区域
const LAKE_LX = 2.78, LAKE_LZ = 2.02; // 湖面东西 / 南北方向半径（比原来明显更大，湖面面积约 1.7 倍）
const LAKE_SINK = 0.72; // 湖盆整体向下浅挖，形成自然洼地而不是凸起的平台
const LAKE_PLANE_R = R - LAKE_SINK; // 湖面所在的切平面半径
const LAKE_FLAT_DEG = 21.8; // 湖岸平坦台面半径（角度）
const LAKE_BLEND_DEG = 25.0; // 台地向周围草坡缓缓过渡的外缘
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const openingTitleHold = new URLSearchParams(location.search).get('titlehold') === '1';

const $ = (selector, root = document) => root.querySelector(selector);

const PLACES = {
  home: {
    index: '01', label: '首页', sub: '果栋橙 · 个人主页', color: 0x22d3ee, css: '#22d3ee',
    lon: -55, lat: 34, pinLift: 1.38,
  },
  learning: {
    index: '02', label: '学习成果', sub: 'Linux · K8s · 云原生', color: 0x5b9bff, css: '#5b9bff',
    lon: 45, lat: 36, pinLift: 1.05,
  },
  projects: {
    index: '03', label: '项目经历', sub: '实战项目与复盘', color: 0x34d399, css: '#34d399',
    lon: 112, lat: 6, pinLift: 1.58,
  },
  about: {
    index: '04', label: '关于我', sub: '一颗认真生长的橙子', color: 0xff9f43, css: '#ffb347',
    lon: -5, lat: -10, pinLift: 1.85,
  },
  contact: {
    index: '05', label: '合作联系', sub: '邮箱 · 微信 · 欢迎交流', color: 0xfbbf24, css: '#fbbf24',
    lon: -124, lat: -24, pinLift: 0.95,
  },
};

const NPC_HOMES = {
  sheep: {
    lon: -35, lat: 16, name: '小羊绵绵', bubble: '咩～ 别追我啦！', hoverText: '点我互动',
    color: 0xfff1dc, offset: 0.03, hop: 0.13, speed: 1900,
  },
  bunny: {
    lon: 20, lat: -6, name: '小兔团团', bubble: '蹦蹦蹦！跑啦～', hoverText: '点我玩呀～',
    color: 0xffd9e2, offset: 0.03, hop: 0.24, speed: 1700,
  },
  fox: {
    lon: -85, lat: -6, name: '小狐狸橙橙', bubble: '嗷呜——溜了溜了！', hoverText: '点我试试～',
    color: 0xffa76b, offset: 0.03, hop: 0.16, speed: 1750,
  },
  robot: {
    lon: 60, lat: 18, name: '小机器人豆豆', bubble: '滴滴！逃跑模式启动！', hoverText: '滴滴 · 点我玩',
    color: 0x7fe9ff, offset: 0.05, hop: 0.08, speed: 2000,
  },
};
const GUIDE_HOME = { lon: -20, lat: -38, offset: 0.035 };
const NPC_ACTIONS = ['greet', 'spin', 'dance', 'flee'];
const NPC_LINES = {
  sheep: {
    greet: '咩～ 今天也要开开心心！',
    spin: '转个圈圈给你看～',
    dance: '咩咩咩～ 一起摇摆！',
    flee: '咩～ 别追我啦！',
    feed: '咩～ 青草真香，谢谢投喂！',
  },
  bunny: {
    greet: '嗨！见到你真好～',
    spin: '蹦蹦跳跳转个圈！',
    dance: '耳朵摇摇，开心！',
    flee: '蹦蹦蹦！跑啦～',
    feed: '胡萝卜真甜！谢谢你～',
  },
  fox: {
    greet: '嘿嘿，来陪我玩呀～',
    spin: '看我的大尾巴转圈～',
    dance: '嗷呜～ 跳支舞！',
    flee: '嗷呜——溜了溜了！',
    feed: '浆果太好吃啦，嗷呜～',
  },
  robot: {
    greet: '滴滴！你好呀，人类！',
    spin: '正在执行旋转指令～',
    dance: '滴滴答答～ 节拍模式！',
    flee: '滴滴！逃跑模式启动！',
    feed: '电量充满，谢谢投喂！',
  },
};

/* 七条环球小路：把五个地标在地球各个方向上连起来 */
const PATH_ROUTES = [
  [[-55, 34], [-32, 39], [-6, 42], [20, 40], [45, 36]],
  [[-5, -10], [-24, 4], [-44, 20], [-55, 34]],
  [[-5, -10], [4, 10], [22, 26], [45, 36]],
  [[45, 36], [68, 34], [92, 24], [112, 6]],
  [[-5, -10], [-30, -20], [-62, -24], [-94, -22], [-124, -24]],
  [[-55, 34], [-82, 24], [-106, 4], [-124, -24]],
  [[-5, -10], [22, -16], [58, -12], [88, -2], [112, 6]],
];

/* 星球表面的缓和起伏（相对星球半径很小，不遮住地标和小路） */
const TERRAIN_HILLS = [
  { lon: 4, lat: 20, radius: 18, amp: 0.052 },
  { lon: 62, lat: -46, radius: 19, amp: 0.06 },
  { lon: 140, lat: 34, radius: 21, amp: 0.068 },
  { lon: -100, lat: 50, radius: 20, amp: 0.058 },
  { lon: -155, lat: -52, radius: 19, amp: 0.056 },
  { lon: 166, lat: 58, radius: 20, amp: 0.06 },
  { lon: -70, lat: 48, radius: 17, amp: 0.048 },
].map((h) => ({ ...h, amp: +(h.amp * 1.22).toFixed(3), dir: dirFromLL(h.lon, h.lat) }));

const PIN_ICONS = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-7 9 7"/><path d="M5.5 10v9h13v-9"/><path d="M10 19v-5h4v5"/></svg>',
  learning: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/><path d="M8 7h8M8 11h6"/></svg>',
  projects: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 7.5 12 12l9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/></svg>',
  about: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="14" r="6.4"/><path d="M12 7.6c.2-2.4 1.8-4 4.6-4-.2 2.5-1.8 4-4.6 4Z"/></svg>',
  contact: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
};

const canvas = $('#planet');
const fireworksCanvas = $('#fireworksCanvas');
const overlay = $('#detailOverlay');
const detailEyebrow = $('#detailEyebrow');
const detailClose = $('#detailClose');
const pinsRoot = $('#pins');
const loadingEl = $('#loading');
const openingTitleEl = $('#openingTitle');
let openingTitleTimer = null;
let openingTitleRemoveTimer = null;
const toastEl = $('#toast');
const navButtons = Array.from(document.querySelectorAll('#topNav button'));
const panels = Array.from(document.querySelectorAll('.detail-panel'));

let renderer, scene, camera, clock, world, planetMesh, guide, guideModel, guideAccentMat, guideHit, guideBubbleEl;
let raycaster, pointerNdc;
let sunLight;
let glowTexture = null;
let starGroup = null;
let cloudShell = null;
let atomOrb = null;
let campfireGlow = null;
let orangeFruit = null;
let orangeBasePos = new THREE.Vector3();
let orangeBaseQuat = new THREE.Quaternion();
let orangeEgg = null;
let feedMode = false;
let shadowTick = 0;
let birds = [];
let pondDucks = [];
let pathLanterns = [];
let lakeGlints = [];
let lakeSwans = [];
let fishingRig = null;
let fishingBobber = null;
let fishingRipple = null;
let fishingFish = null;
let fishingStart = 0;

let width = window.innerWidth;
let height = window.innerHeight;
let baseDist = 27;
let zoomFactor = 1;
let targetDist = 27;
let currentDist = 27;
let activePanel = null;
let busy = false;
let flip = null;
let resetAnim = null;
let autoRotate = false;
let firstFrameRendered = false;
let toastTimer = null;
let spin = { x: 0, y: 0 };
let dragActive = false;
let activePointers = new Map();
let gesture = {
  pointerId: null, startX: 0, startY: 0, lastX: 0, lastY: 0,
  lastDx: 0, lastDy: 0, moved: 0, hadPinch: false, pinchDist: 0, pinchZoom: 1,
  pendingX: 0, pendingY: 0,
};
let hoverPlace = null;
let hoverNpc = null;
let pinEls = {};
let pickables = [];
let npcPickables = [];
let npcs = [];
let npcById = {};
let walk = null;
let guideDir = new THREE.Vector3();
let guideStartDir = new THREE.Vector3();
let guideSpin = null;
let guideBubbleUntil = 0;
let guideHover = false;
let windmillBlades = [];
let moons = [];
let clouds = [];
let balloons = [];
let floaters = [];
let pondRipples = [];
let smokePuffs = [];
let butterflies = [];
let fireflies = null;
let firefliesMat = null;
let bursts = [];
let initialQuat = new THREE.Quaternion();
let pathDirs = [];
let pathRouteSamples = [];
let lakeDir = null;
let lakeGroup = null;
let npcHomeDirs = [];
const NPC_BLOCK_DIRS = [];

/* 确定性随机：每次打开页面，星球上的树和花位置一致 */
let seed = 20270102;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function randRange(a, b) { return a + (b - a) * rand(); }

/* ---------- 基础数学与几何工具 ---------- */
function degToVec(lonDeg, latDeg, radius = R) {
  const phi = THREE.MathUtils.degToRad(latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg);
  return new THREE.Vector3(
    Math.cos(phi) * Math.sin(theta) * radius,
    Math.sin(phi) * radius,
    Math.cos(phi) * Math.cos(theta) * radius
  );
}
function dirFromLL(lon, lat) { return degToVec(lon, lat, 1); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function angleBetween(a, b) { return Math.acos(clamp(a.dot(b), -1, 1)); }

function smoothMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.035, envMapIntensity: 0.55, ...opts });
}
function glowMat(color, intensity = 1.2, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: intensity, roughness: 0.28, metalness: 0.08, ...opts,
  });
}

function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,255,255,.85)');
  g.addColorStop(0.48, 'rgba(255,255,255,.3)');
  g.addColorStop(0.78, 'rgba(255,255,255,.06)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTexture = new THREE.CanvasTexture(c);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
}

function addGlowSprite(parent, color, scale, pos = [0, 0, 0], opacity = 0.35) {
  const mat = new THREE.SpriteMaterial({
    map: getGlowTexture(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(pos[0], pos[1], pos[2]);
  sprite.scale.setScalar(scale);
  parent.add(sprite);
  return sprite;
}

/* 在球面上建立局部坐标系：+Y 朝外，+Z 朝摄像机方向 */
function surfaceGroup(lon, lat, radius = R, faceFront = true) {
  const p = degToVec(lon, lat, radius);
  const up = p.clone().normalize();
  const g = new THREE.Group();
  g.position.copy(p);
  if (faceFront) {
    const fwd = Z_AXIS.clone().projectOnPlane(up);
    if (fwd.lengthSq() < 1e-5) fwd.set(0, 1, 0).projectOnPlane(up);
    fwd.normalize();
    const right = new THREE.Vector3().crossVectors(up, fwd).normalize();
    const matrix = new THREE.Matrix4().makeBasis(right, up, fwd);
    g.quaternion.setFromRotationMatrix(matrix);
  } else {
    g.quaternion.setFromUnitVectors(Y_AXIS, up);
  }
  return g;
}

function frontTangent(normal) {
  const up = normal.clone().normalize();
  const fwd = Z_AXIS.clone().projectOnPlane(up);
  if (fwd.lengthSq() < 1e-5) fwd.set(0, 1, 0).projectOnPlane(up);
  return fwd.normalize();
}

function addMesh(parent, geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function box(parent, material, size, pos, rot = [0, 0, 0]) {
  return addMesh(parent, new THREE.BoxGeometry(1, 1, 1), material, pos, rot, size);
}
function sphere(parent, material, radius, pos, scale = [1, 1, 1], segments = 24) {
  return addMesh(parent, new THREE.SphereGeometry(radius, segments, Math.max(8, Math.round(segments * 0.7))), material, pos, [0, 0, 0], scale);
}
function cyl(parent, material, radiusTop, radiusBottom, height, pos, rot = [0, 0, 0], segments = 28) {
  return addMesh(parent, new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material, pos, rot);
}
function capsule(parent, material, radius, length, pos, rot = [0, 0, 0], segments = 12) {
  return addMesh(parent, new THREE.CapsuleGeometry(radius, length, 6, segments), material, pos, rot);
}
function torus(parent, material, radius, tube, pos, rot = [0, 0, 0], radialSeg = 12, tubularSeg = 56) {
  return addMesh(parent, new THREE.TorusGeometry(radius, tube, radialSeg, tubularSeg), material, pos, rot);
}
function roundedBox(parent, material, w, h, d, radius, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const ww = Math.max(w, 0.002), hh = Math.max(h, 0.002), dd = Math.max(d, 0.002);
  const rr = Math.min(radius, ww * 0.49, hh * 0.49);
  const shape = new THREE.Shape();
  const x = -ww / 2, y = -hh / 2;
  shape.moveTo(x + rr, y);
  shape.lineTo(x + ww - rr, y);
  shape.quadraticCurveTo(x + ww, y, x + ww, y + rr);
  shape.lineTo(x + ww, y + hh - rr);
  shape.quadraticCurveTo(x + ww, y + hh, x + ww - rr, y + hh);
  shape.lineTo(x + rr, y + hh);
  shape.quadraticCurveTo(x, y + hh, x, y + hh - rr);
  shape.lineTo(x, y + rr);
  shape.quadraticCurveTo(x, y, x + rr, y);
  const bevel = Math.min(rr * 0.28, dd * 0.22, 0.022);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(dd - bevel * 2, 0.001),
    bevelEnabled: bevel > 0.002,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 6,
    steps: 1,
  });
  geo.center();
  return addMesh(parent, geo, material, pos, rot);
}
function limb(parent, material, radius, a, b, segments = 12) {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const mesh = addMesh(parent, new THREE.CapsuleGeometry(radius, Math.max(len - radius * 2, 0.015), 5, segments), material, [0, 0, 0]);
  mesh.position.copy(va).add(vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(Y_AXIS, dir.normalize());
  return mesh;
}
function addCone(parent, material, radius, height, pos, rot = [0, 0, 0], segments = 28) {
  return addMesh(parent, new THREE.ConeGeometry(radius, height, segments), material, pos, rot);
}

/* ============================================================
   初始化
   ============================================================ */
async function boot() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // 阴影贴图每 3 帧更新一次，让拖动更顺滑
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 260);
  clock = new THREE.Clock();
  raycaster = new THREE.Raycaster();
  pointerNdc = new THREE.Vector2();

  buildEnvironment();
  buildLights();
  buildStarfield();

  world = new THREE.Group();
  scene.add(world);

  lakeDir = dirFromLL(LAKE_LOC.lon, LAKE_LOC.lat);
  Object.values(PLACES).forEach((p) => {
    p.pos = degToVec(p.lon, p.lat, R);
    p.normal = p.pos.clone().normalize();
  });
  Object.values(NPC_HOMES).forEach((n) => {
    const d = dirFromLL(n.lon, n.lat);
    NPC_BLOCK_DIRS.push(d);
  });

  // 先把每一条小路都采样成球面上的方向点：星球起伏、道路和植物摆放都共用它
  function sampleRouteDirs(route) {
    const ctrl = route.map(([lon, lat]) => dirFromLL(lon, lat));
    const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal', 0.35);
    return curve.getSpacedPoints(132)
      .map((p) => p.clone().normalize())
      .filter((p) => p.lengthSq() > 0.5);
  }
  pathRouteSamples = PATH_ROUTES.map(sampleRouteDirs);
  pathDirs = [];
  pathRouteSamples.forEach((samples) => samples.forEach((d) => pathDirs.push(d)));

  buildPlanet();
  buildPaths();
  buildLake();
  buildLakeDucks();
  buildPathLanterns();

  decorateNature();
  buildLandmarks();
  buildBacksideSecrets();
  buildGuide();
  buildNPCs();
  buildMoonsAndClouds();
  buildBalloons();
  buildBirds();
  buildButterflies();
  buildFireflies();
  buildLakeRipples();

  createPins();
  bindUI();
  bindSceneEvents();
  initFireworks();

  world.quaternion.copy(initialQuat);

  resize();
  currentDist = targetDist;

  if (new URLSearchParams(location.search).has('debug')) {
    window.__planetDebug = {
      npcScreenPositions() {
        world.updateMatrixWorld();
        camera.updateMatrixWorld();
        const project = (dir, lift = 0.3) => {
          const v = dir.clone().multiplyScalar(R + 0.15).applyMatrix4(world.matrixWorld);
          v.y += lift;
          const ndc = v.clone().project(camera);
          return { x: (ndc.x * 0.5 + 0.5) * width, y: (-ndc.y * 0.5 + 0.5) * height, facing: dir.clone().applyQuaternion(world.quaternion).z };
        };
        return npcs.map((npc) => ({ id: npc.id, state: npc.walk ? (npc.walk.mode || (npc.walk.flee ? 'flee' : 'walk')) : 'idle', interactType: npc.interactType || '', ...project(npc.dir, 0.35) }));
      },
      guideScreen() { return null; },
      triggerMeteor() { if (fx.ctx) spawnMeteor(performance.now(), 9000); },
      launchFirework() { if (fx.ctx) launchFireworkBurst(performance.now()); },
      orangeEgg() { triggerOrangeEgg(performance.now()); },
      setFeedMode(v) { setFeedMode(!!v); },
      state() { return { feedMode, zoomFactor, baseDist, dist: currentDist, orangeEgg: !!orangeEgg, meteorCount: fx.meteors ? fx.meteors.length : 0, nextMeteorIn: fx.nextMeteor ? Math.round(fx.nextMeteor - performance.now()) : null, birds: birds.length, clouds: clouds.map(c => [c.mesh.position.x, c.mesh.position.z]), terrain: planetMesh ? planetMesh.geometry.attributes.position.count : 0 }; },
      focus(id, openAfter = true) { focusPlace(id, openAfter); },
      rotate(yaw, pitch) { applyDragDelta(yaw, pitch); },
      zoom(z) { setZoom(z); },
      orangeInfo() {
        if (!orangeFruit) return null;
        world.updateMatrixWorld(true);
        const q = new THREE.Quaternion();
        orangeFruit.getWorldQuaternion(q);
        const p = new THREE.Vector3();
        orangeFruit.getWorldPosition(p);
        const fruitUp = new THREE.Vector3(0, 1, 0).applyQuaternion(q).normalize();
        const radial = PLACES.about.normal.clone().applyQuaternion(world.quaternion).normalize();
        return {
          q: [q.x, q.y, q.z, q.w], pos: [p.x, p.y, p.z], scale: orangeFruit.scale.x, egg: !!orangeEgg,
          radialDot: +fruitUp.dot(radial).toFixed(5),
          localY: +orangeBasePos.y.toFixed(4),
        };
      },
      orangeAnchorInfo() {
        if (!orangeFruit) return null;
        const gDir = PLACES.about.normal.clone().applyQuaternion(world.quaternion).normalize();
        const center = PLACES.about.pos.clone().applyQuaternion(world.quaternion);
        const p = new THREE.Vector3(); orangeFruit.getWorldPosition(p);
        return { up: gDir.toArray(), pos: p.toArray(), center: center.toArray() };
      },
      cloudInfo() { return clouds.map(c => ({ x: +c.mesh.position.x.toFixed(3), y: +c.mesh.position.y.toFixed(3), z: +c.mesh.position.z.toFixed(3), angle: +c.angle.toFixed(3) })); },
    };
    window.__planetDebug.guideScreen = () => {
      world.updateMatrixWorld(); camera.updateMatrixWorld();
      const v = guideDir.clone().multiplyScalar(R + 0.15).applyMatrix4(world.matrixWorld);
      v.y += 0.35;
      const ndc = v.clone().project(camera);
      return { x: (ndc.x * 0.5 + 0.5) * width, y: (-ndc.y * 0.5 + 0.5) * height, facing: guideDir.clone().applyQuaternion(world.quaternion).z };
    };
  }

  handleInitialHash();
  requestAnimationFrame(animate);
}

function pixelRatio() {
  const dpr = window.devicePixelRatio || 1;
  // 控制总渲染像素，高清屏也优先保证拖动和动画顺滑
  const base = Math.min(Math.max(dpr, 1) * 1.35, 1.75);
  const pixels = Math.max(1, (window.innerWidth || 1440) * (window.innerHeight || 900));
  const budget = Math.sqrt(3600000 / pixels);
  return clamp(Math.min(base, Math.max(1, budget)), 1, 1.85);
}

function buildEnvironment() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#16213d');
  g.addColorStop(0.38, '#38536f');
  g.addColorStop(0.52, '#b4a58b');
  g.addColorStop(0.68, '#3e5048');
  g.addColorStop(1, '#1c2520');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);
  // 暖色太阳光斑
  const sun = ctx.createRadialGradient(250, 135, 0, 250, 135, 240);
  sun.addColorStop(0, 'rgba(255,246,225,1)');
  sun.addColorStop(0.22, 'rgba(255,226,178,.66)');
  sun.addColorStop(1, 'rgba(255,226,178,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1024, 512);
  // 冷色补光
  const cool = ctx.createRadialGradient(780, 210, 0, 780, 210, 260);
  cool.addColorStop(0, 'rgba(135,188,255,.55)');
  cool.addColorStop(1, 'rgba(135,188,255,0)');
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, 1024, 512);
  // 紫色边缘
  const violet = ctx.createRadialGradient(520, 470, 0, 520, 470, 320);
  violet.addColorStop(0, 'rgba(147,121,255,.33)');
  violet.addColorStop(1, 'rgba(147,121,255,0)');
  ctx.fillStyle = violet;
  ctx.fillRect(0, 0, 1024, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  scene.environment = tex;
  try { scene.environmentIntensity = 0.7; } catch (e) { /* 老版本忽略 */ }
}

function buildLights() {
  const hemi = new THREE.HemisphereLight(0xe4f4ff, 0x2d443c, 1.08);
  scene.add(hemi);

  sunLight = new THREE.DirectionalLight(0xfff3dc, 2.55);
  sunLight.position.set(-8, 12, 12);
  sunLight.castShadow = true;
  const shadowSize = window.innerWidth < 800 ? 768 : 1024;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.left = -13.5;
  sunLight.shadow.camera.right = 13.5;
  sunLight.shadow.camera.top = 13.5;
  sunLight.shadow.camera.bottom = -13.5;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 54;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);

  const fill = new THREE.DirectionalLight(0x7db5ff, 0.68);
  fill.position.set(8, -3, 8);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xc0aaff, 0.5);
  rim.position.set(0, 5, -11);
  scene.add(rim);
}

function buildStarfield() {
  starGroup = new THREE.Group();
  const layers = [
    { count: 900, min: 34, max: 102, size: 0.34, color: 0xe9f2ff, opacity: 0.9 },
    { count: 300, min: 26, max: 78, size: 0.55, color: 0xa6c8ff, opacity: 0.66 },
    { count: 110, min: 46, max: 106, size: 0.85, color: 0xfff1c9, opacity: 0.6 },
  ];
  layers.forEach((layer) => {
    const positions = new Float32Array(layer.count * 3);
    for (let i = 0; i < layer.count; i++) {
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = layer.min + rand() * (layer.max - layer.min);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: layer.color, size: layer.size, map: getGlowTexture(), sizeAttenuation: true,
      transparent: true, opacity: layer.opacity, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    starGroup.add(new THREE.Points(geo, mat));
  });
  scene.add(starGroup);

  // 远处的星云和暖色恒星辉光，让夜空更有层次
  const nebulaSpecs = [
    [-17, 8, -42, 30, 17, 0x5b7cff, 0.11],
    [16, -9, -46, 26, 15, 0x9b6bff, 0.095],
    [3, 13, -50, 32, 13, 0x37c7d8, 0.055],
  ];
  nebulaSpecs.forEach(([x, y, z, sx, sy, color, opacity]) => {
    const mat = new THREE.SpriteMaterial({
      map: getGlowTexture(), color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(sx, sy, 1);
    sp.renderOrder = -2;
    scene.add(sp);
  });
  const sunBloom = addGlowSprite(scene, 0xffe3b4, 27, [-11.5, 8.5, -27], 0.16);
  sunBloom.material.depthWrite = false;
  sunBloom.renderOrder = -1;
  const sunCore = addGlowSprite(scene, 0xfff6df, 8, [-11.5, 8.5, -27], 0.3);
  sunCore.material.depthWrite = false;
}

/* ============================================================
   星球、云层、小路、池塘
   ============================================================ */
function smoothStep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function terrainHeightAt(dir, skipPaths = false) {
  // 一层很浅的自然纹理起伏，再叠加几处缓缓隆起的小山丘
  let h = 0.011 + 0.006 * Math.sin(dir.x * 9.5 + dir.y * 7.2 + 1.2)
    + 0.0045 * Math.sin(dir.z * 11.5 - dir.x * 4.8 + dir.y * 3.1);
  for (let i = 0; i < TERRAIN_HILLS.length; i++) {
    const hill = TERRAIN_HILLS[i];
    const ang = Math.acos(clamp(dir.dot(hill.dir), -1, 1));
    if (ang < hill.radius) {
      const t = 1 - ang / hill.radius;
      const wobble = 1 + 0.2 * Math.sin(dir.x * 17 + dir.z * 13 + hill.lon) * Math.cos(dir.y * 15 - dir.x * 8 + hill.lat);
      h += hill.amp * t * t * (3 - 2 * t) * wobble;
    }
  }
  // 靠近地标、池塘、秘境和小路的地方压平，避免底座/小路陷进土里
  let mask = 1;
  for (const p of Object.values(PLACES)) {
    if (!p.normal) continue;
    const ang = Math.acos(clamp(dir.dot(p.normal), -1, 1));
    mask *= smoothStep(THREE.MathUtils.degToRad(15), THREE.MathUtils.degToRad(24), ang);
  }
  // 大湖：把地表浅挖成一整块平缓的湖盆洼地，湖面和湖岸自然贴合，外缘再缓缓过渡回草坡
  let lakeCut = 0;
  if (lakeDir) {
    const ang = Math.acos(clamp(dir.dot(lakeDir), -1, 1));
    mask *= smoothStep(THREE.MathUtils.degToRad(LAKE_FLAT_DEG), THREE.MathUtils.degToRad(LAKE_BLEND_DEG), ang);
    const edge = 1 - smoothStep(THREE.MathUtils.degToRad(LAKE_FLAT_DEG), THREE.MathUtils.degToRad(LAKE_BLEND_DEG), ang);
    // 以湖面切平面为基准：半径为 LAKE_PLANE_R / cos(ang)，湖心处低于原地表，湖岸与水面无缝衔接
    lakeCut = (LAKE_PLANE_R / Math.max(0.5, Math.cos(ang)) - R) * edge;
  }
  [dirFromLL(166, 10), dirFromLL(-75, -52), dirFromLL(-150, 24)].forEach((sd, i) => {
    const ang = Math.acos(clamp(dir.dot(sd), -1, 1));
    const inner = i === 2 ? 15 : 10;
    mask *= smoothStep(THREE.MathUtils.degToRad(inner), THREE.MathUtils.degToRad(inner + 9), ang);
  });
  if (!skipPaths && pathDirs.length) {
    let maxDot = -1;
    for (let i = 0; i < pathDirs.length; i += 2) {
      const d = dir.dot(pathDirs[i]);
      if (d > maxDot) maxDot = d;
    }
    const ang = Math.acos(clamp(maxDot, -1, 1));
    mask *= smoothStep(THREE.MathUtils.degToRad(4.2), THREE.MathUtils.degToRad(9.2), ang);
  }
  return h * mask + lakeCut;
}

function buildPlanet() {
  const geo = new THREE.SphereGeometry(R, 160, 104);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cLow = new THREE.Color(0x57af68);
  const cMid = new THREE.Color(0x7dca6f);
  const cHigh = new THREE.Color(0xa6dc86);
  const cDark = new THREE.Color(0x458f65);
  const cWarm = new THREE.Color(0x9bd080);
  const cHill = new THREE.Color(0xc3e8a2);
  const cDeep = new THREE.Color(0x3d8f69);
  const cShore = new THREE.Color(0xe4d7a6);
  const tmp = new THREE.Color();
  const dir = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    dir.set(pos.getX(i) / R, pos.getY(i) / R, pos.getZ(i) / R).normalize();
    const h = terrainHeightAt(dir);
    const hasPaths = pathDirs && pathDirs.length > 0;
    // 湖盆需要允许地表低于基准球面（形成浅洼湖盆），其余区域仍然只向上隆起
    const r = R + Math.max(-1.05, h);
    pos.setXYZ(i, dir.x * r, dir.y * r, dir.z * r);

    const x = dir.x, y = dir.y, z = dir.z;
    const lat = clamp(y * 0.5 + 0.5, 0, 1);
    const wave = 0.5 + 0.5 * Math.sin(x * 4.6 + y * 3.2 + z * 3.8);
    const wave2 = 0.5 + 0.5 * Math.sin(x * 9.0 - z * 7.5 + y * 5.0);
    const patch = 0.5 + 0.5 * Math.sin(x * 2.2 + z * 2.8 + 1.3) * Math.cos(y * 3.4 - z * 1.6);
    const heightRatio = clamp(h / 0.125, 0, 1);
    tmp.copy(cLow).lerp(cMid, clamp(lat * 0.78 + 0.22, 0, 1)).lerp(cHigh, lat * 0.28 + wave * 0.11);
    tmp.lerp(cDark, wave * 0.2 + wave2 * 0.08);
    tmp.lerp(cWarm, patch * 0.16);
    tmp.lerp(cDeep, (1 - patch) * wave2 * 0.08);
    // 山丘顶部更亮一些，低处略深，让起伏一眼看得出来
    tmp.lerp(cHill, heightRatio * 0.28);
    // 大湖外圈过渡出一圈柔和的浅色沙滩草岸
    if (lakeDir) {
      const lakeAng = Math.acos(clamp(dir.dot(lakeDir), -1, 1));
      const shoreMix = 1 - smoothStep(THREE.MathUtils.degToRad(13), THREE.MathUtils.degToRad(23), lakeAng);
      tmp.lerp(cShore, shoreMix * 0.32);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.3,
  });
  planetMesh = new THREE.Mesh(geo, mat);
  planetMesh.receiveShadow = true;
  planetMesh.castShadow = false;
  world.add(planetMesh);

  // 表面薄云层（程序化 Canvas 贴图，随星球缓慢漂移）
  const cloudTex = makeSurfaceCloudTexture();
  const cloudMat = new THREE.MeshStandardMaterial({
    map: cloudTex, transparent: true, opacity: 0.48, depthWrite: false,
    roughness: 1, metalness: 0, envMapIntensity: 0.15,
  });
  cloudShell = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 72, 48), cloudMat);
  cloudShell.castShadow = false;
  cloudShell.receiveShadow = false;
  cloudShell.renderOrder = 1;
  world.add(cloudShell);
}

function makeSurfaceCloudTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1024, 512);
  for (let i = 0; i < 55; i++) {
    const x = rand() * 1024;
    const y = 70 + rand() * 372;
    const rx = 42 + rand() * 110;
    const ry = 12 + rand() * 28;
    const alpha = 0.26 + rand() * 0.3;
    const draw = (xx) => {
      ctx.save();
      ctx.translate(xx, y);
      ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(255,255,255,${alpha})`);
      g.addColorStop(0.55, `rgba(255,255,255,${alpha * 0.42})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    draw(x);
    if (x < 140) draw(x + 1024);
    if (x > 884) draw(x - 1024);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  // 砖缝底色
  ctx.fillStyle = '#927d5c';
  ctx.fillRect(0, 0, 256, 256);
  const palette = ['#dbc79f', '#d2bc92', '#c8b086', '#e0cfaa', '#d5bf95', '#cbb48a', '#dcc8a0'];
  const roundedRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const rows = 4;
  const rowH = 256 / rows;
  let colorSeed = 13;
  const nextColor = () => {
    colorSeed = (colorSeed * 9301 + 49297) % 233280;
    return palette[Math.floor((colorSeed / 233280) * palette.length) % palette.length];
  };
  for (let r = 0; r < rows; r++) {
    const y0 = r * rowH + 3;
    const h = rowH - 6;
    const rowOffset = (r % 2) * 22;
    for (let x = rowOffset; x < 256 + 40; x += 48) {
      const w = 40 + ((r * 11 + Math.round(x)) % 7);
      const drawBrick = (xx) => {
        ctx.save();
        roundedRect(xx, y0 + ((r + Math.round(x)) % 3 - 1) * 0.6, w, h, 7);
        ctx.fillStyle = nextColor();
        ctx.fill();
        // 顶部微高光 + 底部微阴影，让砖面有一点立体感
        ctx.strokeStyle = 'rgba(255,247,224,.2)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(xx + 5, y0 + 1.5);
        ctx.lineTo(xx + w - 5, y0 + 1.5);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(82,62,36,.2)';
        ctx.beginPath();
        ctx.moveTo(xx + 4, y0 + h - 0.5);
        ctx.lineTo(xx + w - 4, y0 + h - 0.5);
        ctx.stroke();
        ctx.restore();
      };
      drawBrick(x);
      if (x + w > 256) drawBrick(x - 256);
    }
  }
  // 石材细碎颗粒和缝里的青苔小点
  for (let i = 0; i < 480; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const a = Math.random();
    ctx.fillStyle = a < 0.72 ? `rgba(255,246,222,${0.05 + Math.random() * 0.08})` : `rgba(95,76,46,${0.06 + Math.random() * 0.1})`;
    ctx.fillRect(x, y, 1 + Math.random() * 1.6, 1 + Math.random() * 1.4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  try { tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); } catch (e) { /* noop */ }
  return tex;
}

function makeSphereRibbonGeometry(samples, halfWidth, lift, tileLength = 0.78) {
  const positions = [], normals = [], uvs = [], indices = [];
  const dir = new THREE.Vector3(), tangent = new THREE.Vector3(), side = new THREE.Vector3(), p = new THREE.Vector3();
  let dist = 0;
  for (let i = 0; i < samples.length; i++) {
    dir.copy(samples[i]).normalize();
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(samples.length - 1, i + 1)];
    tangent.copy(next).sub(prev);
    tangent.addScaledVector(dir, -tangent.dot(dir));
    if (tangent.lengthSq() < 1e-8) tangent.set(1, 0, 0).projectOnPlane(dir);
    tangent.normalize();
    side.crossVectors(dir, tangent).normalize();
    if (i > 0) dist += samples[i].distanceTo(samples[i - 1]) * R;
    const radius = R + lift;
    // 左侧顶点
    p.copy(dir).multiplyScalar(radius).addScaledVector(side, halfWidth);
    positions.push(p.x, p.y, p.z); normals.push(dir.x, dir.y, dir.z); uvs.push(dist / tileLength, 1);
    // 右侧顶点
    p.copy(dir).multiplyScalar(radius).addScaledVector(side, -halfWidth);
    positions.push(p.x, p.y, p.z); normals.push(dir.x, dir.y, dir.z); uvs.push(dist / tileLength, 0);
    if (i < samples.length - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

function makeSphereCurbGeometry(samples, sideSign, innerOffset, outerOffset, innerLift, outerLift) {
  const positions = [], normals = [], indices = [];
  const dir = new THREE.Vector3(), tangent = new THREE.Vector3(), side = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < samples.length; i++) {
    dir.copy(samples[i]).normalize();
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(samples.length - 1, i + 1)];
    tangent.copy(next).sub(prev);
    tangent.addScaledVector(dir, -tangent.dot(dir));
    if (tangent.lengthSq() < 1e-8) tangent.set(1, 0, 0).projectOnPlane(dir);
    tangent.normalize();
    side.crossVectors(dir, tangent).normalize().multiplyScalar(sideSign);
    // 路缘石靠路的一侧略高，外侧落到地面，形成有厚度的路牙
    p.copy(dir).multiplyScalar(R + innerLift).addScaledVector(side, innerOffset);
    positions.push(p.x, p.y, p.z);
    let nx = dir.x - side.x * 0.5, ny = dir.y - side.y * 0.5, nz = dir.z - side.z * 0.5;
    let nl = Math.hypot(nx, ny, nz) || 1;
    normals.push(nx / nl, ny / nl, nz / nl);
    p.copy(dir).multiplyScalar(R + outerLift).addScaledVector(side, outerOffset);
    positions.push(p.x, p.y, p.z);
    nx = dir.x - side.x * 0.35; ny = dir.y - side.y * 0.35; nz = dir.z - side.z * 0.35;
    nl = Math.hypot(nx, ny, nz) || 1;
    normals.push(nx / nl, ny / nl, nz / nl);
    if (i < samples.length - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

function buildPaths() {
  if (!pathRouteSamples.length) return;
  const roadTex = makeRoadTexture();
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: 0xa99570, roughness: 0.95, metalness: 0, envMapIntensity: 0.2, side: THREE.DoubleSide,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex, bumpMap: roadTex, bumpScale: 0.014, roughness: 0.86, metalness: 0.0,
    envMapIntensity: 0.28, side: THREE.DoubleSide,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xe2d0aa, roughness: 0.8, metalness: 0.02, envMapIntensity: 0.35, side: THREE.DoubleSide,
  });
  const ROAD_HALF = 0.255;
  pathRouteSamples.forEach((samples) => {
    if (samples.length < 2) return;
    // 1) 最底下略宽的土石路肩，让道路和草地自然过渡
    const shoulder = new THREE.Mesh(makeSphereRibbonGeometry(samples, ROAD_HALF + 0.095, 0.021, 1.0), shoulderMat);
    shoulder.receiveShadow = true; shoulder.castShadow = false;
    world.add(shoulder);
    // 2) 中间真正铺砖的路面
    const road = new THREE.Mesh(makeSphereRibbonGeometry(samples, ROAD_HALF, 0.036, 0.62), roadMat);
    road.receiveShadow = true; road.castShadow = false;
    world.add(road);
    // 3) 两侧有高度的石质路缘，左右各一条
    [1, -1].forEach((sideSign) => {
      const curb = new THREE.Mesh(
        makeSphereCurbGeometry(samples, sideSign, ROAD_HALF - 0.004, ROAD_HALF + 0.07, 0.062, 0.016),
        curbMat
      );
      curb.receiveShadow = true; curb.castShadow = false;
      world.add(curb);
    });
  });
}

function isNearPath(dir, deg = 2.1) {
  const limit = Math.cos(THREE.MathUtils.degToRad(deg));
  for (let i = 0; i < pathDirs.length; i += 2) {
    if (dir.dot(pathDirs[i]) > limit) return true;
  }
  return false;
}

function buildLakeDucks() {
  // 鸭子直接游在合并后的大湖里：和湖面共用同一片水面高度
  const holder = surfaceGroup(LAKE_LOC.lon, LAKE_LOC.lat, LAKE_PLANE_R + 0.014, true);
  const makeDuck = (bodyColor, scale) => {
    const g = new THREE.Group();
    const bodyMat = smoothMat(bodyColor, { roughness: 0.55, envMapIntensity: 0.5 });
    const beakMat = smoothMat(0xff9a2e, { roughness: 0.45 });
    const eyeMat = smoothMat(0x2b2018, { roughness: 0.35 });
    sphere(g, bodyMat, 0.16, [0, 0.08, 0], [1.28, 0.78, 0.96], 20);
    sphere(g, bodyMat, 0.1, [0.14, 0.21, 0], [1, 1.05, 0.96], 18);
    // 尾巴
    addCone(g, bodyMat, 0.085, 0.26, [-0.22, 0.12, 0], [0, 0, 1.05], 14);
    // 橙色的扁嘴巴
    addCone(g, beakMat, 0.055, 0.16, [0.255, 0.19, 0], [0, 0, -Math.PI / 2], 14).scale.set(1, 1, 0.55);
    // 眼睛和翅膀
    [-1, 1].forEach((side) => {
      sphere(g, eyeMat, 0.019, [0.19, 0.24, side * 0.066], [1, 1, 1], 10).castShadow = false;
      sphere(g, bodyMat, 0.075, [-0.01, 0.095, side * 0.135], [1.25, 0.6, 0.35], 14).castShadow = false;
    });
    g.scale.setScalar(scale);
    g.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; } });
    return g;
  };
  const specs = [
    { color: 0xfff7e8, scale: 1.12, phase: 0.4, rx: 1.0, rz: 0.6, cx: 0.12, cz: 0.05, speed: 1.0 },
    { color: 0xffdf6b, scale: 0.66, phase: 1.75, rx: 0.6, rz: 0.4, cx: 0.26, cz: 0.1, speed: 0.86 },
  ];
  specs.forEach((spec) => {
    const g = makeDuck(spec.color, spec.scale);
    holder.add(g);
    pondDucks.push({ group: g, phase: spec.phase, rx: spec.rx, rz: spec.rz, cx: spec.cx, cz: spec.cz, speed: spec.speed, baseY: 0.098 });
  });
  world.add(holder);
}

/* ============================================================
   新增大湖：星光湖
   - 有机椭圆湖岸、渐变湖水、波浪反光、涟漪、湖心小岛、木栈桥、小船、天鹅
   - 荷叶荷花、芦苇香蒲、湖岸石头与花丛，让扩大的星球正面更有层次
   ============================================================ */
function makeLakeWaterTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(40, 20, 470, 510);
  g.addColorStop(0, '#155c86');
  g.addColorStop(0.28, '#1d86ad');
  g.addColorStop(0.56, '#2fb9cf');
  g.addColorStop(0.8, '#59d7d9');
  g.addColorStop(1, '#a6f2df');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // 湖心深水区
  const deep = ctx.createRadialGradient(300, 275, 12, 300, 275, 250);
  deep.addColorStop(0, 'rgba(8,62,98,.52)');
  deep.addColorStop(0.55, 'rgba(13,88,128,.22)');
  deep.addColorStop(1, 'rgba(20,120,160,0)');
  ctx.fillStyle = deep;
  ctx.fillRect(0, 0, 512, 512);
  // 斜向的水面光带
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate(-0.5);
  for (let i = 0; i < 9; i++) {
    const y = -210 + i * 55 + Math.sin(i * 1.7) * 18;
    const w = 150 + (i % 3) * 70;
    const lg = ctx.createLinearGradient(-w, 0, w, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.45, `rgba(185,246,255,${0.05 + (i % 2) * 0.035})`);
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(-w, y, w * 2, 10 + (i % 4) * 6);
  }
  ctx.restore();
  // 细碎波光
  ctx.fillStyle = 'rgba(226,252,255,.16)';
  for (let i = 0; i < 80; i++) {
    const x = 26 + rand() * 460, y = 26 + rand() * 460;
    const w = 3 + rand() * 15;
    ctx.beginPath();
    ctx.ellipse(x, y, w, 1.2 + rand() * 1.8, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  try { tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); } catch (e) { /* noop */ }
  return tex;
}

function buildLake() {
  const LX = LAKE_LX, LZ = LAKE_LZ; // 合并后的大湖：比之前的湖明显更大，且一整片完全连通
  const LZR = LZ / LX;
  const lake = surfaceGroup(LAKE_LOC.lon, LAKE_LOC.lat, LAKE_PLANE_R + 0.014, true);
  lake.userData.isLake = true;
  lakeGroup = lake;

  const earthMat = smoothMat(0x716653, { roughness: 0.95, envMapIntensity: 0.16 });
  const earthDark = smoothMat(0x4f5647, { roughness: 0.97, envMapIntensity: 0.12 });
  const sandMat = smoothMat(0xe6d2a4, { roughness: 0.86, envMapIntensity: 0.28 });
  const wetSandMat = smoothMat(0xb4a57f, { roughness: 0.72, envMapIntensity: 0.36 });
  const stoneMat = smoothMat(0x9aa5a4, { roughness: 0.88, envMapIntensity: 0.25 });
  const stoneWarmMat = smoothMat(0xb9b09a, { roughness: 0.85, envMapIntensity: 0.26 });

  // 深色湖盆：向下延伸进湖盆洼地，藏住球面弧度与水面之间的空隙
  const basin = addMesh(lake, new THREE.CylinderGeometry(LX * 1.08, LX * 1.2, 1.46, 96), earthDark, [0, -0.67, 0]);
  basin.scale.set(1, 1, LZR);
  basin.castShadow = false;
  basin.receiveShadow = true;

  // 沙滩底座与内圈湿沙
  const shore = addMesh(lake, new THREE.CylinderGeometry(LX * 1.12, LX * 1.16, 0.11, 96), sandMat, [0, 0.005, 0]);
  shore.scale.set(1, 1, LZR);
  shore.castShadow = false;
  shore.receiveShadow = true;
  const wetRing = addMesh(lake, new THREE.CylinderGeometry(LX * 1.045, LX * 1.045, 0.02, 96), wetSandMat, [0, 0.057, 0]);
  wetRing.scale.set(1, 1, LZR);
  wetRing.castShadow = false;
  wetRing.receiveShadow = true;

  // 渐变湖水
  const waterMat = new THREE.MeshPhysicalMaterial({
    map: makeLakeWaterTexture(), color: 0xffffff, roughness: 0.09, metalness: 0.04,
    clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.28,
    emissive: 0x0b4d66, emissiveIntensity: 0.26, transparent: true, opacity: 0.965,
  });
  const water = addMesh(lake, new THREE.CircleGeometry(LX, 112), waterMat, [0, 0.071, 0], [-Math.PI / 2, 0, 0], [1, LZR, 1]);
  water.castShadow = false;
  water.receiveShadow = true;

  // 浅水边一圈亮色水线
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xd4fbff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
  const foam = addMesh(lake, new THREE.RingGeometry(LX * 0.925, LX * 0.985, 112), foamMat, [0, 0.074, 0], [-Math.PI / 2, 0, 0], [1, LZR, 1]);
  foam.castShadow = false;
  foam.receiveShadow = false;
  const innerGlow = addMesh(lake, new THREE.RingGeometry(LX * 0.74, LX * 0.94, 112), new THREE.MeshBasicMaterial({ color: 0x7ae9ea, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }), [0, 0.0725, 0], [-Math.PI / 2, 0, 0], [1, LZR, 1]);
  innerGlow.castShadow = false;
  innerGlow.receiveShadow = false;

  // 湖面上的动态高光（避开湖心岛、木栈桥和钓竿浮漂）
  [
    [-0.42, 0.9, 0.72, 0.13, 0.18, 0.6],
    [0.5, 1.08, 0.48, 0.09, 0.22, 1.9],
    [-0.58, -0.98, 0.86, 0.11, 0.16, 3.1],
    [0.28, -1.24, 0.55, 0.085, 0.2, 4.4],
    [1.58, -0.76, 0.46, 0.075, 0.18, 5.2],
    [-2.08, -0.08, 0.4, 0.07, 0.17, 2.7],
    [0.94, 1.46, 0.36, 0.065, 0.17, 3.8],
  ].forEach(([x, z, sx, sz, op, phase], i) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xe1fdff, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
    const glint = addMesh(lake, new THREE.CircleGeometry(1, 32), mat, [x, 0.0745, z], [-Math.PI / 2, 0, 0], [sx, sz, 1]);
    glint.castShadow = false; glint.receiveShadow = false;
    lakeGlints.push({ mesh: glint, baseX: x, baseOp: op, phase, amp: 0.045 + i * 0.01 });
  });

  // 湖心小岛：沙洲、石头和一棵迷你松树
  const islet = new THREE.Group();
  islet.position.set(-1.75, 0, 0.3);
  islet.scale.set(1.12, 1.04, 1.12);
  lake.add(islet);
  const moundWet = sphere(islet, wetSandMat, 1, [0, 0.052, 0], [0.52, 0.055, 0.42], 20);
  moundWet.castShadow = false;
  sphere(islet, sandMat, 1, [0, 0.10, 0], [0.45, 0.11, 0.36], 24);
  [[0.26, 0.15, 0.12, 0.13], [-0.23, 0.13, 0.15, 0.1], [0.05, 0.12, -0.23, 0.11]].forEach(([x, y, z, s]) => {
    const rock = addMesh(islet, buildRockGeometry(), stoneMat, [x, y, z], [rand() * 2, rand() * 3, rand() * 2], [s * 1.15, s * 0.7, s]);
    rock.castShadow = false; rock.receiveShadow = true;
  });
  const islandTree = new THREE.Group();
  islandTree.position.set(0.03, 0.16, -0.02);
  islandTree.scale.setScalar(0.95);
  islet.add(islandTree);
  cyl(islandTree, smoothMat(0x6d4630, { roughness: 0.9 }), 0.038, 0.055, 0.38, [0, 0.19, 0], [0.02, 0, -0.03], 10);
  const pineA = smoothMat(0x2f7d5c, { roughness: 0.76, envMapIntensity: 0.35 });
  const pineB = smoothMat(0x3f996c, { roughness: 0.74, envMapIntensity: 0.35 });
  addCone(islandTree, pineA, 0.23, 0.36, [0, 0.48, 0], [0, 0.3, 0], 18);
  addCone(islandTree, pineB, 0.18, 0.32, [0.01, 0.67, 0], [0, 1.1, 0], 18);
  addCone(islandTree, pineA, 0.12, 0.25, [-0.01, 0.84, 0], [0, 2.0, 0], 16);
  sphere(islandTree, glowMat(0xffe6a0, 0.45), 0.035, [0.02, 0.99, 0.01], [1, 1.2, 1], 10);

  // 木栈桥：从湖岸伸进湖里，比原来更长，方便走到湖面中间垂钓
  const dockX = 1.38;
  const woodMats = [smoothMat(0x9e6c44, { roughness: 0.78 }), smoothMat(0xae7b4d, { roughness: 0.76 }), smoothMat(0x8c5f3d, { roughness: 0.8 })];
  const postMat = smoothMat(0x6f4c34, { roughness: 0.8, metalness: 0.05 });
  const dockGroup = new THREE.Group();
  lake.add(dockGroup);
  for (let i = 0; i < 12; i++) {
    const z = 2.12 - i * 0.15;
    const plank = box(dockGroup, woodMats[i % 3], [0.5 + (i % 2) * 0.022, 0.044, 0.146], [dockX, 0.088 + (i % 3) * 0.003, z], [0, (i % 2 ? 0.02 : -0.015), 0]);
    plank.castShadow = true; plank.receiveShadow = true;
  }
  const beamMat = smoothMat(0x5d402d, { roughness: 0.85 });
  [-0.18, 0.18].forEach((dx) => {
    box(dockGroup, beamMat, [0.045, 0.055, 1.78], [dockX + dx, 0.052, 1.3]);
  });
  [[2.0, -0.22], [2.0, 0.22], [0.56, -0.22], [0.56, 0.22]].forEach(([z, dx], i) => {
    cyl(dockGroup, postMat, 0.034, 0.045, 0.46, [dockX + dx, -0.08, z], [0, 0, 0], 10);
    if (i === 1) {
      cyl(dockGroup, postMat, 0.026, 0.032, 0.46, [dockX + dx, 0.29, z], [0, 0, 0], 10);
      sphere(dockGroup, glowMat(0xffd27a, 1.7), 0.062, [dockX + dx, 0.54, z], [1, 1.15, 1], 14);
      addGlowSprite(dockGroup, 0xffc86a, 0.62, [dockX + dx, 0.54, z], 0.48);
    }
  });

  // 停在栈桥旁的小木船
  const boat = new THREE.Group();
  boat.position.set(2.12, 0.088, 0.18);
  boat.rotation.y = 0.22;
  boat.scale.setScalar(1.08);
  lake.add(boat);
  sphere(boat, woodMats[0], 1, [0, 0.09, 0], [0.3, 0.11, 0.7], 28);
  sphere(boat, smoothMat(0x503727, { roughness: 0.9 }), 1, [0, 0.135, 0], [0.235, 0.05, 0.6], 24);
  box(boat, woodMats[1], [0.46, 0.026, 0.1], [0, 0.158, 0.22]);
  box(boat, woodMats[1], [0.44, 0.026, 0.1], [0, 0.158, -0.23]);
  box(boat, woodMats[2], [0.44, 0.02, 0.055], [0, 0.17, 0]);
  limb(boat, smoothMat(0xc9a878, { roughness: 0.7 }), 0.016, [0.14, 0.19, 0.1], [0.55, 0.16, 0.48], 8);
  limb(boat, smoothMat(0xc9a878, { roughness: 0.7 }), 0.016, [-0.14, 0.19, 0.1], [-0.55, 0.16, 0.48], 8);
  const oarBladeMat = smoothMat(0xb98c5b, { roughness: 0.62 });
  addMesh(boat, new THREE.SphereGeometry(1, 16, 10), oarBladeMat, [0.57, 0.155, 0.5], [0.2, 0, 0.45], [0.09, 0.02, 0.16]);
  addMesh(boat, new THREE.SphereGeometry(1, 16, 10), oarBladeMat, [-0.57, 0.155, 0.5], [0.2, 0, -0.45], [0.09, 0.02, 0.16]);
  boat.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  floaters.push({ obj: boat, baseY: 0.088, phase: 1.7, amp: 0.012, type: 'group', baseRotZ: 0 });

  // 荷叶与荷花（铺满更大的水面，但避开栈桥、小船和浮漂）
  const lilyMat = smoothMat(0x4aa66b, { roughness: 0.68, envMapIntensity: 0.35 });
  const lilyDark = smoothMat(0x358a5d, { roughness: 0.72, envMapIntensity: 0.3 });
  const lotusPink = smoothMat(0xffa8c8, { roughness: 0.52, envMapIntensity: 0.45 });
  const lotusWhite = smoothMat(0xfff3e6, { roughness: 0.55, envMapIntensity: 0.45 });
  const lilies = [
    [-1.0, 1.05, 0.24, 1], [-0.72, -0.82, 0.2, 0], [0.42, -1.28, 0.21, 1],
    [1.62, -0.88, 0.18, 0], [-2.22, -0.28, 0.17, 0], [-0.2, 1.38, 0.18, 1],
    [-0.88, 0.92, 0.14, 0], [0.78, 1.47, 0.16, 1], [-1.68, -1.08, 0.17, 0],
    [0.12, -1.55, 0.15, 0], [2.08, 1.05, 0.16, 1], [-2.04, 0.62, 0.14, 0],
  ];
  lilies.forEach(([x, z, s, flower], idx) => {
    const pad = addMesh(lake, new THREE.CylinderGeometry(s, s * 1.04, 0.024, 24), idx % 2 ? lilyMat : lilyDark, [x, 0.083, z]);
    pad.scale.set(1, 1, 0.93);
    pad.castShadow = false; pad.receiveShadow = true;
    // 荷叶缺口
    box(lake, new THREE.MeshBasicMaterial({ color: 0x2fb8cf, transparent: true, opacity: 0.5, depthWrite: false }), [s * 0.52, 0.006, s * 0.16], [x + s * 0.52, 0.096, z + s * 0.06], [0, 0.35, 0]);
    if (flower) {
      const petalMat = idx % 2 ? lotusPink : lotusWhite;
      for (let p = 0; p < 7; p++) {
        const a = (p / 7) * Math.PI * 2 + idx * 0.6;
        sphere(lake, petalMat, 0.074, [x + Math.cos(a) * 0.085, 0.143, z + Math.sin(a) * 0.085], [0.72, 1.18, 0.46], 12);
      }
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + 0.3;
        sphere(lake, petalMat, 0.052, [x + Math.cos(a) * 0.042, 0.174, z + Math.sin(a) * 0.042], [0.7, 1.25, 0.5], 10);
      }
      sphere(lake, glowMat(0xffdf80, 0.6), 0.052, [x, 0.183, z], [1, 0.85, 1], 12);
    }
  });

  // 湖岸石头（沿更大的椭圆湖岸均匀排布，给栈桥入口和垂钓点留空）
  const rockAngles = [-2.95, -2.5, -2.05, -1.6, -1.15, -0.72, -0.3, 0.12, 0.55, 1.3, 1.72, 2.15, 2.6, 3.05];
  rockAngles.forEach((a, i) => {
    const rr = 1.085 + (i % 3) * 0.02;
    const x = Math.cos(a) * LX * rr;
    const z = Math.sin(a) * LZ * rr;
    const s = 0.12 + (i % 4) * 0.035;
    const rock = sphere(lake, i % 2 ? stoneMat : stoneWarmMat, 1, [x, 0.075 + s * 0.12, z], [s * 1.15, s * 0.62, s * 0.94], 16);
    rock.rotation.set(rand() * 0.5, rand() * 3, rand() * 0.5);
    rock.castShadow = false;
    rock.receiveShadow = true;
  });

  // 芦苇、香蒲丛
  const reedMat = smoothMat(0x4f9d63, { roughness: 0.72, envMapIntensity: 0.3 });
  const reedLightMat = smoothMat(0x70ba78, { roughness: 0.7, envMapIntensity: 0.3 });
  const cattailMat = smoothMat(0x7b4e32, { roughness: 0.85 });
  const reedClusters = [
    [-1.05, 0.95, 4, 1.0], [-2.45, -0.08, 4, 0.98], [-0.26, -1.35, 5, 1.08],
    [0.95, -1.42, 4, 1.0], [2.45, 0.95, 4, 1.06], [-0.92, -1.15, 3, 0.92],
    [-1.82, -0.82, 3, 0.98], [0.25, 1.78, 5, 0.98], [-1.45, 1.12, 3, 0.9],
  ];
  reedClusters.forEach(([x, z, n, h]) => {
    for (let i = 0; i < n; i++) {
      const ox = x + randRange(-0.08, 0.08);
      const oz = z + randRange(-0.08, 0.08);
      const hh = h * randRange(0.8, 1.18);
      const stemMat = i % 2 ? reedLightMat : reedMat;
      const stem = cyl(lake, stemMat, 0.015, 0.022, 0.48 * hh, [ox, 0.24 * hh + 0.02, oz], [randRange(-.07, .07), 0, randRange(-.09, .09)], 8);
      stem.castShadow = false;
      if (i % 2 === 0) {
        const cat = addMesh(lake, new THREE.CapsuleGeometry(0.028, 0.11, 4, 8), cattailMat, [ox, 0.51 * hh, oz], [randRange(-.07, .07), 0, randRange(-.09, .09)]);
        cat.castShadow = false;
      } else {
        addCone(lake, smoothMat(0x8fc88a, { roughness: 0.7 }), 0.035, 0.18, [ox, 0.51 * hh, oz], [randRange(-.07, .07), 0, randRange(-.09, .09)], 8).castShadow = false;
      }
    }
  });

  // 湖岸外圈一排低矮灌木与小花，丰富前景/背景层次
  const shrubLeaf = [smoothMat(0x4d9b62, { roughness: 0.78 }), smoothMat(0x62b273, { roughness: 0.76 }), smoothMat(0x3f895b, { roughness: 0.8 })];
  const shrubPos = [[-2.22, -1.58], [-1.03, -1.92], [0.55, -2.0], [2.0, -1.68], [2.48, -0.98], [-1.78, 1.78], [2.38, 1.2]];
  shrubPos.forEach(([x, z], si) => {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + si;
      const r = 0.22 + (k % 2) * 0.05;
      sphere(lake, shrubLeaf[(si + k) % 3], r, [x + Math.cos(a) * 0.18, 0.14 + (k % 2) * 0.05, z + Math.sin(a) * 0.13], [1.08, 0.82, 0.96], 16);
    }
    for (let k = 0; k < 3; k++) {
      const a = k * 2.4 + si * 0.7;
      sphere(lake, smoothMat([0xff9dc2, 0xffe17c, 0xfff4e6][k], { roughness: 0.55 }), 0.046, [x + Math.cos(a) * 0.25, 0.29 + (k % 2) * 0.06, z + Math.sin(a) * 0.21], [1, 0.7, 1], 10);
    }
  });

  // 一对优雅的白天鹅，在湖心开阔水面上缓缓游动
  const makeSwan = (scale) => {
    const g = new THREE.Group();
    const white = smoothMat(0xfffbf2, { roughness: 0.5, envMapIntensity: 0.55 });
    const whiteShade = smoothMat(0xf0e9dd, { roughness: 0.56, envMapIntensity: 0.5 });
    const beakMat = smoothMat(0xff9838, { roughness: 0.45 });
    const darkMat = smoothMat(0x2a211c, { roughness: 0.35 });
    sphere(g, white, 0.2, [0, 0.14, 0], [1.32, 0.76, 0.94], 24);
    sphere(g, whiteShade, 0.16, [-0.08, 0.17, 0], [1.05, 0.72, 0.86], 20);
    sphere(g, white, 0.105, [0.05, 0.22, 0.145], [1.12, 0.62, 0.38], 18);
    sphere(g, white, 0.105, [0.05, 0.22, -0.145], [1.12, 0.62, 0.38], 18);
    // 弯曲的长颈
    limb(g, white, 0.05, [0.18, 0.19, 0], [0.28, 0.34, 0.02], 10);
    limb(g, white, 0.044, [0.28, 0.34, 0.02], [0.31, 0.47, 0.055], 10);
    limb(g, white, 0.038, [0.31, 0.47, 0.055], [0.27, 0.55, 0.075], 10);
    sphere(g, white, 0.064, [0.255, 0.57, 0.08], [1.22, 0.96, 0.92], 16);
    addCone(g, beakMat, 0.032, 0.12, [0.345, 0.555, 0.085], [0, 0.1, -Math.PI / 2], 12).scale.set(1, 1, 0.72);
    sphere(g, darkMat, 0.014, [0.286, 0.592, 0.118], [1, 1, 1], 8).castShadow = false;
    sphere(g, darkMat, 0.014, [0.286, 0.592, 0.043], [1, 1, 1], 8).castShadow = false;
    addCone(g, white, 0.085, 0.24, [-0.26, 0.17, 0], [0, 0, Math.PI / 2], 12).scale.set(0.7, 1, 0.9);
    g.scale.setScalar(scale);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  };
  [
    { scale: 1.02, phase: 0.9, rx: 0.82, rz: 0.58, speed: 0.62 },
    { scale: 0.72, phase: 3.7, rx: 0.58, rz: 0.4, speed: 0.54 },
  ].forEach((spec) => {
    const swan = makeSwan(spec.scale);
    lake.add(swan);
    lakeSwans.push({ group: swan, phase: spec.phase, rx: spec.rx, rz: spec.rz, speed: spec.speed, baseY: 0.083, cx: 0.18, cz: 0.08 });
  });

  // ============================================================
  // 垂钓：坐在木栈桥尽头的大叔、鱼竿、鱼线、红白浮漂、水桶和偶尔跃出水面的小鱼
  // ============================================================
  const fisher = new THREE.Group();
  fisher.position.set(dockX, 0.112, 0.68);
  fisher.rotation.y = Math.PI; // 面朝湖心开阔水面（本地 +Z 朝向湖心）
  lake.add(fisher);
  fishingRig = fisher;
  const fSkin = smoothMat(0xf3c7a2, { roughness: 0.65 });
  const fCoat = smoothMat(0xd95d3f, { roughness: 0.62 });
  const fCoatDark = smoothMat(0xb84931, { roughness: 0.65 });
  const fPants = smoothMat(0x365570, { roughness: 0.72 });
  const fBoot = smoothMat(0x4b3a2c, { roughness: 0.82 });
  const fStraw = smoothMat(0xeac86f, { roughness: 0.72 });
  const fStrawDark = smoothMat(0xc99e4a, { roughness: 0.76 });
  const fHair = smoothMat(0x4a3328, { roughness: 0.8 });
  const fRod = smoothMat(0x7b5235, { roughness: 0.55 });
  // 小木凳
  cyl(fisher, woodMats[1], 0.15, 0.16, 0.045, [0, 0.11, -0.04], [0, 0, 0], 18);
  [[-0.1, 0.08, -0.1], [0.1, 0.08, -0.1], [-0.1, 0.08, 0.04], [0.1, 0.08, 0.04]].forEach(([x, y, z]) => {
    cyl(fisher, woodMats[2], 0.022, 0.026, 0.11, [x, y, z], [0, 0, 0], 8);
  });
  // 坐姿：躯干、头
  sphere(fisher, fCoat, 1, [0, 0.34, -0.02], [0.17, 0.22, 0.145], 20);
  sphere(fisher, fCoatDark, 1, [0, 0.24, 0.005], [0.175, 0.14, 0.15], 18);
  sphere(fisher, fPants, 1, [0, 0.17, 0.03], [0.16, 0.1, 0.17], 16);
  // 双腿自然垂在栈桥尽头
  [-0.085, 0.085].forEach((x) => {
    limb(fisher, fPants, 0.058, [x, 0.17, 0.08], [x * 1.05, 0.18, 0.36], 10);
    limb(fisher, fPants, 0.05, [x * 1.05, 0.18, 0.36], [x * 1.05, 0.02, 0.52], 10);
    sphere(fisher, fBoot, 1, [x * 1.05, 0.0, 0.56], [0.066, 0.065, 0.11], 12);
  });
  // 手臂举着鱼竿
  limb(fisher, fCoat, 0.05, [-0.16, 0.46, 0.0], [-0.13, 0.35, 0.2], 10);
  limb(fisher, fCoat, 0.05, [0.16, 0.46, 0.0], [0.1, 0.4, 0.26], 10);
  sphere(fisher, fSkin, 0.046, [-0.13, 0.34, 0.23], [1, 1, 1], 12);
  sphere(fisher, fSkin, 0.046, [0.1, 0.39, 0.29], [1, 1, 1], 12);
  // 头、头发和草帽
  sphere(fisher, fSkin, 1, [0, 0.61, 0.02], [0.115, 0.12, 0.115], 20);
  sphere(fisher, fHair, 1, [0, 0.655, -0.012], [0.113, 0.075, 0.108], 16);
  sphere(fisher, fSkin, 0.026, [0, 0.6, 0.128], [1, 1, 1], 10);
  cyl(fisher, fStraw, 0.265, 0.275, 0.028, [0, 0.715, 0.02], [0, 0, 0], 28);
  cyl(fisher, fStrawDark, 0.14, 0.15, 0.1, [0, 0.77, 0.02], [0, 0, 0], 24);
  cyl(fisher, fStraw, 0.145, 0.15, 0.022, [0, 0.82, 0.02], [0, 0, 0], 24);
  // 鱼竿（两根粗细渐变的小杆，略向前倾）
  const rodA = [0.08, 0.42, 0.3], rodTip = [0.08, 0.96, 1.26];
  limb(fisher, fRod, 0.018, rodA, [0.08, 0.68, 0.78], 8);
  limb(fisher, fRod, 0.011, [0.08, 0.68, 0.78], rodTip, 8);
  cyl(fisher, smoothMat(0x514f57, { roughness: 0.35, metalness: 0.7 }), 0.055, 0.055, 0.04, [0.08, 0.5, 0.44], [Math.PI / 2, 0, 0], 14);
  // 鱼线和红白浮漂
  const bobPos = [0.08, -0.02, 1.38];
  limb(fisher, smoothMat(0xf6fbff, { roughness: 0.8 }), 0.006, rodTip, bobPos, 6).castShadow = false;
  const bobber = new THREE.Group();
  bobber.position.set(bobPos[0], bobPos[1], bobPos[2]);
  fisher.add(bobber);
  sphere(bobber, smoothMat(0xff5b4d, { roughness: 0.4, envMapIntensity: 0.5 }), 0.052, [0, 0.02, 0], [1, 1.05, 1], 16);
  sphere(bobber, smoothMat(0xfff8ee, { roughness: 0.45 }), 0.05, [0, -0.015, 0], [1, 0.82, 1], 16);
  cyl(bobber, smoothMat(0xff5b4d, { roughness: 0.45 }), 0.013, 0.013, 0.09, [0, 0.085, 0], [0, 0, 0], 8);
  fishingBobber = bobber;
  fisher.traverse((o) => { if (o.isMesh && o !== bobber) { o.castShadow = true; o.receiveShadow = true; } });

  // 鱼线入水处的固定小波纹
  const bobWorldX = dockX - 0.08, bobWorldZ = 0.68 - 1.38;
  const frMat = new THREE.MeshBasicMaterial({ color: 0xd8fbff, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  const fr = addMesh(lake, new THREE.RingGeometry(0.7, 0.8, 48), frMat, [bobWorldX, 0.0755, bobWorldZ], [-Math.PI / 2, 0, 0]);
  fr.castShadow = false; fr.receiveShadow = false;
  fishingRipple = { mesh: fr, baseX: bobWorldX, baseZ: bobWorldZ };

  // 水桶：放在栈桥靠岸一端旁边
  const bucketMat = smoothMat(0xb7c4cc, { roughness: 0.45, metalness: 0.35, envMapIntensity: 0.6 });
  const bucket = new THREE.Group();
  bucket.position.set(dockX + 0.42, 0, 2.12);
  lake.add(bucket);
  cyl(bucket, bucketMat, 0.13, 0.1, 0.25, [0, 0.125, 0], [0, 0, 0], 24);
  cyl(bucket, smoothMat(0x4b8fa5, { roughness: 0.25, envMapIntensity: 0.8 }), 0.112, 0.112, 0.012, [0, 0.24, 0], [0, 0, 0], 20);
  torus(bucket, smoothMat(0xd6dee3, { roughness: 0.3, metalness: 0.65 }), 0.125, 0.012, [0, 0.2, 0], [0.45, 0, 0], 8, 28);
  bucket.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // 偶尔跃出水面的小鱼
  const fish = new THREE.Group();
  fish.position.set(bobWorldX - 0.35, 0.08, bobWorldZ - 0.2);
  lake.add(fish);
  sphere(fish, smoothMat(0xffa94d, { roughness: 0.35, envMapIntensity: 0.6 }), 1, [0, 0.05, 0], [0.21, 0.075, 0.07], 18);
  sphere(fish, smoothMat(0xfff3df, { roughness: 0.5 }), 1, [0, 0.04, 0], [0.12, 0.05, 0.068], 14);
  addCone(fish, smoothMat(0xff8a3d, { roughness: 0.4 }), 0.08, 0.15, [-0.23, 0.055, 0], [0, 0, -Math.PI / 2], 12).scale.set(1, 1, 0.45);
  sphere(fish, smoothMat(0x2b2018, { roughness: 0.35 }), 0.018, [0.12, 0.07, 0.058], [1, 1, 1], 8);
  fish.visible = false;
  fishingFish = fish;
  fishingStart = performance.now();

  world.add(lake);
}

function buildLakeRipples() {
  if (!lakeGroup) return;
  const holder = surfaceGroup(LAKE_LOC.lon, LAKE_LOC.lat, LAKE_PLANE_R + 0.014, true);
  const LX = LAKE_LX, LZR = LAKE_LZ / LAKE_LX;
  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xcff8ff, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.83, 0.87, 112), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.077 + i * 0.002;
    ring.renderOrder = 1;
    holder.add(ring);
    pondRipples.push({ mesh: ring, phase: i / 5, speed: 0.16 + i * 0.022, sx: LX, sz: LX * LZR });
  }
  world.add(holder);
}

function buildPathLanterns() {
  if (!pathDirs.length) return;
  const postMat = smoothMat(0x6f5a45, { roughness: 0.55, metalness: 0.35, envMapIntensity: 0.6 });
  const capMat = smoothMat(0xd9b074, { roughness: 0.45, metalness: 0.4, envMapIntensity: 0.7 });
  const bulbMat = glowMat(0xffd27a, 1.4, { roughness: 0.35, color: 0xffe3a8 });
  const seen = [];
  const landmarkDirs = Object.values(PLACES).map((p) => p.normal);
  let placed = 0;
  for (let i = 5; i < pathDirs.length && placed < 12; i += 46) {
    const dir = pathDirs[i];
    if (!dir || seen.some((s) => s.dot(dir) > 0.94)) continue;
    let tooClose = false;
    for (const n of landmarkDirs) if (dir.dot(n) > Math.cos(THREE.MathUtils.degToRad(19))) { tooClose = true; break; }
    if (lakeDir && dir.dot(lakeDir) > Math.cos(THREE.MathUtils.degToRad(30))) continue;
    if (dir.dot(dirFromLL(166, 10)) > 0.93 || dir.dot(dirFromLL(-75, -52)) > 0.95 || dir.dot(dirFromLL(-150, 24)) > 0.92) continue;
    seen.push(dir.clone());
    // 灯笼放在小路旁边一点，不挡在路正中间
    const helper = Math.abs(dir.y) < 0.9 ? Y_AXIS : X_AXIS;
    const side = new THREE.Vector3().crossVectors(dir, helper).normalize();
    const offsetDir = dir.clone().addScaledVector(side, 0.07).normalize();
    const g = new THREE.Group();
    g.position.copy(offsetDir).multiplyScalar(R - 0.01);
    g.quaternion.setFromUnitVectors(Y_AXIS, offsetDir);
    cyl(g, postMat, 0.028, 0.04, 0.58, [0, 0.29, 0], [0, 0, 0], 10);
    addCone(g, capMat, 0.11, 0.1, [0, 0.66, 0], [0, 0, 0], 12);
    sphere(g, bulbMat, 0.085, [0, 0.59, 0], [1, 1.12, 1], 14);
    addGlowSprite(g, 0xffc46b, 0.7, [0, 0.59, 0], 0.42);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
    world.add(g);
    pathLanterns.push({ group: g, phase: placed * 1.3 });
    placed++;
  }
}

/* ============================================================
   自然装饰：光滑树木、实例化草地和花丛、灌木、蘑菇、石头
   ============================================================ */
const TREE_LEAF_MATS = [];
const TREE_TRUNK_MATS = [];
const TREE_FRUIT_MATS = [];

function initNatureMaterials() {
  const colors = [0x479962, 0x5fba73, 0x78c982, 0x3a8759, 0x53a86c, 0x88cf8a, 0x6fc07a];
  colors.forEach((c) => TREE_LEAF_MATS.push(smoothMat(c, { roughness: 0.76, envMapIntensity: 0.42 })));
  TREE_LEAF_MATS.push(smoothMat(0xf3a7c5, { roughness: 0.72 }));
  TREE_LEAF_MATS.push(smoothMat(0xf6bb5a, { roughness: 0.72 }));
  [0x845638, 0x744a31, 0x8f6040, 0x6d452e].forEach((c) => TREE_TRUNK_MATS.push(smoothMat(c, { roughness: 0.86 })));
  [0xffa63a, 0xff7a5c, 0xffd166].forEach((c) => TREE_FRUIT_MATS.push(smoothMat(c, { roughness: 0.48, envMapIntensity: 0.5 })));
}

function isBlockedForDecor(lon, lat) {
  const d = dirFromLL(lon, lat);
  for (const p of Object.values(PLACES)) {
    if (p.normal && d.dot(p.normal) > Math.cos(THREE.MathUtils.degToRad(12))) return true;
  }
  if (lakeDir && d.dot(lakeDir) > Math.cos(THREE.MathUtils.degToRad(26.5))) return true;
  if (d.dot(dirFromLL(166, 10)) > Math.cos(THREE.MathUtils.degToRad(12))) return true;
  if (d.dot(dirFromLL(-75, -52)) > Math.cos(THREE.MathUtils.degToRad(10))) return true;
  if (d.dot(dirFromLL(-150, 24)) > Math.cos(THREE.MathUtils.degToRad(15))) return true;
  for (const hd of NPC_BLOCK_DIRS) {
    if (d.dot(hd) > Math.cos(THREE.MathUtils.degToRad(8))) return true;
  }
  if (isNearPath(d, 4.2)) return true;
  return false;
}

function addTree(lon, lat, scale, type, leafMat) {
  const g = surfaceGroup(lon, lat, R - 0.015, false);
  g.rotateY(rand() * Math.PI * 2);
  const trunkMat = TREE_TRUNK_MATS[Math.floor(rand() * TREE_TRUNK_MATS.length)];
  // 树干 + 根部过渡 + 小枝干，让树看起来不再像积木拼出来的
  cyl(g, trunkMat, 0.075 * scale, 0.135 * scale, 0.64 * scale, [0, 0.31 * scale, 0], [randRange(-.03, .03), 0, randRange(-.03, .03)], 12);
  cyl(g, trunkMat, 0.145 * scale, 0.19 * scale, 0.13 * scale, [0, 0.055 * scale, 0], [0, 0, 0], 12);
  limb(g, trunkMat, 0.042 * scale, [0, 0.4 * scale, 0], [0.24 * scale, 0.86 * scale, 0.08 * scale], 8);
  limb(g, trunkMat, 0.036 * scale, [0, 0.47 * scale, 0], [-0.22 * scale, 0.84 * scale, -0.06 * scale], 8);
  if (type === 'pine') {
    // 五层错落的针叶，每层略带倾斜和不同朝向
    const layers = [
      [0.44, 0.56, 0.74, 0], [0.37, 0.54, 1.04, 0.6], [0.3, 0.5, 1.32, 0.2],
      [0.22, 0.44, 1.58, 0.8], [0.13, 0.34, 1.8, 0.4],
    ];
    layers.forEach(([r, h, y, rot]) => {
      addCone(g, leafMat, r * scale, h * scale, [randRange(-.025, .025) * scale, y * scale, randRange(-.025, .025) * scale], [randRange(-.035, .035), rot, randRange(-.035, .035)], 22);
    });
  } else {
    // 云朵一样的蓬松树冠：高低错落的多个叶团，带一点随机偏移
    const lobes = [
      [0, 0.98, 0, 0.43, 0.94], [0.23, 1.18, 0.05, 0.32, 0.95], [-0.24, 1.12, -0.03, 0.29, 0.93],
      [0.03, 0.87, 0.21, 0.25, 0.9], [-0.02, 1.34, -0.1, 0.23, 1], [0.3, 0.96, -0.14, 0.22, 0.9],
      [-0.3, 1.02, 0.12, 0.21, 0.9], [0.1, 1.36, 0.16, 0.17, 0.95],
    ];
    lobes.forEach(([lx, ly, lz, lr, ls]) => {
      const jx = randRange(-.035, .035), jy = randRange(-.035, .035), jz = randRange(-.035, .035);
      sphere(g, leafMat, lr * scale, [(lx + jx) * scale, (ly + jy) * scale, (lz + jz) * scale], [1, ls, randRange(.9, 1.04)], 20);
    });
    // 一部分阔叶树上挂几颗小果子
    if (scale > 0.72 && rand() < 0.55) {
      const fruitMat = TREE_FRUIT_MATS[Math.floor(rand() * TREE_FRUIT_MATS.length)];
      const count = 3 + Math.floor(rand() * 3);
      for (let i = 0; i < count; i++) {
        const a = rand() * Math.PI * 2;
        const rr = randRange(0.24, 0.4) * scale;
        const fy = randRange(0.82, 1.16) * scale;
        sphere(g, fruitMat, 0.07 * scale, [Math.cos(a) * rr, fy, Math.sin(a) * rr * 0.75], [1, 1, 1], 12);
      }
    }
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  world.add(g);
  return g;
}

function buildBush(lon, lat, scale) {
  const g = surfaceGroup(lon, lat, R - 0.02, false);
  const mat = TREE_LEAF_MATS[Math.floor(rand() * 6)];
  const mat2 = TREE_LEAF_MATS[Math.floor(rand() * 6)];
  const lobes = [
    [0.08, 0.17, 0, 0.26, 18], [-0.2, 0.14, 0.02, 0.2, 16], [0.02, 0.24, -0.1, 0.18, 16],
    [0.23, 0.13, -0.08, 0.16, 14], [-0.06, 0.15, 0.18, 0.17, 14], [-0.3, 0.12, -0.1, 0.14, 14],
  ];
  lobes.forEach(([x, y, z, r, seg], i) => {
    sphere(g, i % 2 ? mat2 : mat, r * scale, [x * scale, y * scale, z * scale], [1.05, 0.8, 1], seg);
  });
  // 偶尔点缀几朵小浆果/小花
  if (rand() < 0.55) {
    const berryMat = TREE_FRUIT_MATS[Math.floor(rand() * TREE_FRUIT_MATS.length)];
    for (let i = 0; i < 3; i++) {
      const a = rand() * Math.PI * 2;
      sphere(g, berryMat, 0.05 * scale, [Math.cos(a) * 0.24 * scale, 0.24 * scale, Math.sin(a) * 0.22 * scale], [1, 1, 1], 10);
    }
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  world.add(g);
}

function buildRockGeometry() {
  const geo = new THREE.SphereGeometry(1, 10, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = 1 + 0.14 * Math.sin(x * 5.3 + y * 7.1) + 0.1 * Math.cos(z * 6.2 - x * 3.1);
    pos.setXYZ(i, x * n, y * n, z * n);
  }
  geo.computeVertexNormals();
  return geo;
}

let groundRockGeo = null;
function getGroundRockGeo() {
  if (!groundRockGeo) groundRockGeo = buildRockGeometry();
  return groundRockGeo;
}

function addRock(lon, lat) {
  const g = surfaceGroup(lon, lat, R - 0.06, false);
  const mat = smoothMat(rand() < 0.35 ? 0xa5b0b7 : 0x8e9a99, { roughness: 0.9 });
  const size = randRange(0.16, 0.34);
  const rock = addMesh(g, buildRockGeometry(), mat, [0, size * 0.35, 0], [rand() * 3, rand() * 3, rand() * 3], [size * 1.1, size * 0.7, size]);
  rock.castShadow = true;
  rock.receiveShadow = true;
  world.add(g);
}

function addMushroom(lon, lat) {
  const g = surfaceGroup(lon, lat, R - 0.02, false);
  const s = randRange(0.65, 1.0);
  const stemMat = smoothMat(0xf8ead3, { roughness: 0.8 });
  const capMat = smoothMat(rand() < 0.55 ? 0xe8614f : 0xf19a4e, { roughness: 0.6 });
  cyl(g, stemMat, 0.045 * s, 0.065 * s, 0.18 * s, [0, 0.09 * s, 0], [0, 0, 0], 10);
  sphere(g, capMat, 0.16 * s, [0, 0.2 * s, 0], [1, 0.58, 1], 18);
  sphere(g, smoothMat(0xfff8ea, { roughness: 0.7 }), 0.035 * s, [0.06 * s, 0.27 * s, 0.05 * s], [1, 0.5, 1], 10);
  sphere(g, smoothMat(0xfff8ea, { roughness: 0.7 }), 0.025 * s, [-0.07 * s, 0.25 * s, 0.02 * s], [1, 0.5, 1], 10);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  world.add(g);
}

function makeGrassBladeGeometry() {
  const geo = new THREE.BufferGeometry();
  const pos = [], idx = [];
  const segs = 3, w = 0.036, h = 0.34;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const width = w * (1 - t * 0.86);
    const y = t * h;
    const z = t * t * 0.085;
    pos.push(-width, y, z, width, y, z);
    if (i < segs) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function addInstancedGrass() {
  const count = 1850;
  const geo = makeGrassBladeGeometry();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.25, side: THREE.DoubleSide,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const greens = [0x5cae68, 0x74c476, 0x4f9f63, 0x86d184, 0x46935d, 0x69b970];
  let placed = 0, guard = 0;
  while (placed < count && guard < 7500) {
    guard++;
    const lon = rand() * 360 - 180;
    const lat = THREE.MathUtils.radToDeg(Math.asin(rand() * 2 - 1));
    if (Math.abs(lat) > 76) continue;
    const dir = dirFromLL(lon, lat);
    if (isBlockedForDecor(lon, lat) || isNearPath(dir, 2.0)) continue;
    const pos = dir.clone().multiplyScalar(R + 0.002);
    dummy.position.copy(pos);
    dummy.quaternion.setFromUnitVectors(Y_AXIS, dir);
    dummy.rotateY(rand() * Math.PI * 2);
    dummy.rotateX((rand() - 0.5) * 0.3);
    dummy.rotateZ((rand() - 0.5) * 0.3);
    dummy.scale.set(randRange(0.65, 1.35), randRange(0.55, 1.35), randRange(0.65, 1.3));
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    color.setHex(greens[Math.floor(rand() * greens.length)]);
    mesh.setColorAt(placed, color);
    placed++;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  world.add(mesh);
}

function addInstancedFlowers() {
  const count = 270;
  const stems = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.012, 0.018, 0.27, 6),
    smoothMat(0x4f9f64, { roughness: 0.82 }), count
  );
  const petals = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.06, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, envMapIntensity: 0.3 }), count * 5
  );
  const centers = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.036, 10, 8),
    smoothMat(0xffd166, { roughness: 0.5 }), count
  );
  [stems, petals, centers].forEach((m) => { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; });

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0xff9ec7, 0xffe27a, 0xffffff, 0xd6b4ff, 0xffb38a, 0xff7fa8, 0xa9d8ff];
  const stemDummy = new THREE.Object3D();
  let placed = 0, guard = 0;
  while (placed < count && guard < 3600) {
    guard++;
    const lon = rand() * 360 - 180;
    const lat = THREE.MathUtils.radToDeg(Math.asin(rand() * 2 - 1));
    if (Math.abs(lat) > 72) continue;
    const dir = dirFromLL(lon, lat);
    if (isBlockedForDecor(lon, lat) || isNearPath(dir, 2.4)) continue;
    const scale = randRange(0.85, 1.35);
    const normal = dir.clone().normalize();
    // 以 normal 为 Y 轴建立局部基
    const fwd = new THREE.Vector3(0, 0, 1).projectOnPlane(normal);
    if (fwd.lengthSq() < 1e-4) fwd.set(0, 1, 0).projectOnPlane(normal);
    fwd.normalize();
    const right = new THREE.Vector3().crossVectors(normal, fwd).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, normal, fwd));
    const base = normal.clone().multiplyScalar(R + 0.005);

    // 花茎
    dummy.position.copy(base).addScaledVector(normal, 0.135 * scale);
    dummy.quaternion.copy(q);
    dummy.scale.set(1, scale, 1);
    dummy.updateMatrix();
    stems.setMatrixAt(placed, dummy.matrix);

    // 五片花瓣
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + rand() * 0.2;
      dummy.position.copy(base)
        .addScaledVector(normal, 0.3 * scale)
        .addScaledVector(right, Math.cos(a) * 0.055 * scale)
        .addScaledVector(fwd, Math.sin(a) * 0.055 * scale);
      dummy.quaternion.copy(q);
      dummy.scale.set(scale, scale * 0.42, scale);
      dummy.updateMatrix();
      petals.setMatrixAt(placed * 5 + k, dummy.matrix);
      color.setHex(palette[Math.floor(rand() * palette.length)]);
      petals.setColorAt(placed * 5 + k, color);
    }
    // 花蕊
    dummy.position.copy(base).addScaledVector(normal, 0.305 * scale);
    dummy.quaternion.copy(q);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    centers.setMatrixAt(placed, dummy.matrix);

    placed++;
  }
  stems.count = placed;
  petals.count = placed * 5;
  centers.count = placed;
  stems.instanceMatrix.needsUpdate = true;
  petals.instanceMatrix.needsUpdate = true;
  petals.instanceColor.needsUpdate = true;
  centers.instanceMatrix.needsUpdate = true;
  world.add(stems, petals, centers);
}

function decorateNature() {
  initNatureMaterials();

  // 几棵特别的樱花树
  [
    [-22, 24, 0.95, 6], [17, -20, 0.88, 6], [42, -16, 0.82, 6],
  ].forEach(([lon, lat, scale, idx]) => {
    if (!isBlockedForDecor(lon, lat)) addTree(lon, lat, scale, 'round', TREE_LEAF_MATS[idx]);
  });

  // 大湖四周的景观树：放在湖岸台地外圈，从侧面和后方轻轻框住湖面，不遮挡湖水
  [
    [-22, -24, 1.0, 'round', 7],
    [-32, -62, 0.95, 'pine', 2],
    [60, -52, 0.98, 'round', 5],
    [54, -68, 0.9, 'round', 3],
  ].forEach(([lon, lat, scale, type, idx]) => {
    const dir = dirFromLL(lon, lat);
    if (!isBlockedForDecor(lon, lat) && !isNearPath(dir, 4.5)) addTree(lon, lat, scale, type, TREE_LEAF_MATS[idx]);
  });

  let placed = 0, guard = 0;
  while (placed < 102 && guard < 1500) {
    guard++;
    const lon = rand() * 360 - 180;
    const lat = THREE.MathUtils.radToDeg(Math.asin(rand() * 2 - 1));
    if (Math.abs(lat) > 75) continue;
    if (isBlockedForDecor(lon, lat)) continue;
    const type = rand() < 0.62 ? 'pine' : 'round';
    const leafMat = TREE_LEAF_MATS[Math.floor(rand() * (type === 'pine' ? 5 : 7))];
    addTree(lon, lat, randRange(0.58, 1.04), type, leafMat);
    placed++;
  }

  placed = 0; guard = 0;
  while (placed < 48 && guard < 900) {
    guard++;
    const lon = rand() * 360 - 180;
    const lat = THREE.MathUtils.radToDeg(Math.asin(rand() * 2 - 1));
    if (Math.abs(lat) > 76 || isBlockedForDecor(lon, lat)) continue;
    buildBush(lon, lat, randRange(0.65, 1.1));
    placed++;
  }

  placed = 0; guard = 0;
  while (placed < 24 && guard < 520) {
    guard++;
    const lon = rand() * 360 - 180;
    const lat = THREE.MathUtils.radToDeg(Math.asin(rand() * 2 - 1));
    if (Math.abs(lat) > 72 || isBlockedForDecor(lon, lat)) continue;
    addRock(lon, lat);
    placed++;
  }

  placed = 0; guard = 0;
  while (placed < 18 && guard < 460) {
    guard++;
    const lon = rand() * 360 - 180;
    const lat = THREE.MathUtils.radToDeg(Math.asin(rand() * 2 - 1));
    if (Math.abs(lat) > 70) continue;
    const dir = dirFromLL(lon, lat);
    if (isBlockedForDecor(lon, lat) || isNearPath(dir, 2.5)) continue;
    addMushroom(lon, lat);
    placed++;
  }

  addInstancedGrass();
  addInstancedFlowers();
}

/* ============================================================
   五座高清地标
   ============================================================ */
const BRASS = () => smoothMat(0xffd27a, { roughness: 0.28, metalness: 0.72, envMapIntensity: 1.1 });
const FLOOR = 0.248;

function buildBase(parent, radius, accent) {
  const stoneDark = smoothMat(0xcab284, { roughness: 0.82, envMapIntensity: 0.35 });
  const stoneMid = smoothMat(0xe4d0a1, { roughness: 0.8, envMapIntensity: 0.35 });
  const stoneTop = smoothMat(0xf7ecd4, { roughness: 0.76, envMapIntensity: 0.4 });
  const stoneDeep = smoothMat(0xb29b73, { roughness: 0.94, envMapIntensity: 0.22 });

  // 向下延伸的深基座：补上球面弧度带来的空隙，让地标像长在星球上一样稳固贴合地面
  const foundation = addMesh(
    parent,
    new THREE.CylinderGeometry(radius * 1.17, radius * 1.4, 0.86, 56),
    stoneDeep,
    [0, -0.27, 0]
  );
  foundation.castShadow = false;
  foundation.receiveShadow = true;
  // 在基座脚边围一圈半埋在土里的小石块，柔化底座和草地的交界
  const rockGeo = getGroundRockGeo();
  const rockMats = [
    smoothMat(0x99a29a, { roughness: 0.92, envMapIntensity: 0.22 }),
    smoothMat(0xb0b5a8, { roughness: 0.92, envMapIntensity: 0.22 }),
    smoothMat(0x8d9991, { roughness: 0.92, envMapIntensity: 0.22 }),
  ];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + randRange(-0.16, 0.16);
    const dist = radius * randRange(1.19, 1.29);
    const s = randRange(0.08, 0.145);
    const rock = addMesh(
      parent, rockGeo, rockMats[i % rockMats.length],
      [Math.cos(a) * dist, 0.018 + s * 0.12, Math.sin(a) * dist],
      [rand() * 2.5, rand() * 3, rand() * 2.5],
      [s * 1.25, s * 0.62, s]
    );
    rock.castShadow = false;
    rock.receiveShadow = true;
  }

  addMesh(parent, new THREE.CylinderGeometry(radius * 1.08, radius * 1.16, 0.12, 56), stoneDark, [0, 0.02, 0]);
  addMesh(parent, new THREE.CylinderGeometry(radius, radius * 1.04, 0.12, 56), stoneMid, [0, 0.09, 0]);
  addMesh(parent, new THREE.CylinderGeometry(radius * 0.84, radius * 0.9, 0.13, 56), stoneTop, [0, 0.17, 0]);

  const ringMat = new THREE.MeshStandardMaterial({
    color: accent, emissive: accent, emissiveIntensity: 1.15, roughness: 0.22, metalness: 0.35,
  });
  torus(parent, ringMat, radius * 0.84, 0.05, [0, 0.248, 0], [Math.PI / 2, 0, 0], 14, 80);
  torus(parent, smoothMat(0xfff4d8, { roughness: 0.4, metalness: 0.25, envMapIntensity: 0.8 }), radius * 0.96, 0.026, [0, 0.24, 0], [Math.PI / 2, 0, 0], 10, 80);

  // 柔和的底座光晕
  addGlowSprite(parent, accent, radius * 2.25, [0, 0.38, 0], 0.14);

  // 透明点击热区（覆盖整座地标，方便点击）
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.36, 10, 8),
    new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, opacity: 0, depthWrite: false })
  );
  hit.position.set(0, 1.0, 0);
  hit.userData.isHit = true;
  hit.castShadow = false;
  hit.receiveShadow = false;
  parent.add(hit);
}

/* ---------- 01 首页 · 圆顶小屋 ---------- */
function buildHome() {
  const g = surfaceGroup(PLACES.home.lon, PLACES.home.lat, R, true);
  buildBase(g, 1.45, PLACES.home.color);

  const cream = smoothMat(0xfff1d9, { roughness: 0.76, envMapIntensity: 0.45 });
  const trim = smoothMat(0xead7b4, { roughness: 0.75, envMapIntensity: 0.4 });
  const roofMat = smoothMat(0x2a9d8f, { roughness: 0.42, metalness: 0.08, envMapIntensity: 0.8 });
  const roofDark = smoothMat(0x207f77, { roughness: 0.45, metalness: 0.08, envMapIntensity: 0.8 });
  const wood = smoothMat(0xb96b45, { roughness: 0.55, envMapIntensity: 0.5 });
  const woodDark = smoothMat(0x8d4e32, { roughness: 0.6 });
  const warm = glowMat(0xffd58a, 1.25, { roughness: 0.35, color: 0xffe0a0 });

  const baseY = FLOOR;
  // 石质地基
  cyl(g, smoothMat(0xdac49a, { roughness: 0.85 }), 0.76, 0.83, 0.15, [0, baseY + 0.075, 0], [0, 0, 0], 44);
  // 主体奶油色圆墙
  cyl(g, cream, 0.58, 0.68, 0.94, [0, baseY + 0.15 + 0.47, 0], [0, 0, 0], 48);
  // 墙脚与墙顶的装饰线
  cyl(g, trim, 0.65, 0.69, 0.075, [0, baseY + 0.2, 0], [0, 0, 0], 48);
  cyl(g, trim, 0.585, 0.61, 0.065, [0, baseY + 1.08, 0], [0, 0, 0], 48);

  // 双层青绿屋顶（适当收窄，让墙面、门窗露出来）
  cyl(g, roofDark, 0.865, 0.9, 0.07, [0, baseY + 1.105, 0], [0, 0, 0], 48);
  addCone(g, roofMat, 0.88, 0.5, [0, baseY + 1.37, 0], [0, 0, 0], 48);
  torus(g, roofDark, 0.455, 0.036, [0, baseY + 1.63, 0], [Math.PI / 2, 0, 0], 10, 44);
  addCone(g, roofMat, 0.48, 0.47, [0, baseY + 1.86, 0], [0, 0, 0], 40);
  sphere(g, BRASS(), 0.075, [0, baseY + 2.13, 0], [1, 1.1, 1], 20);
  addGlowSprite(g, 0xffd27a, 0.58, [0, baseY + 2.13, 0], 0.46);

  // 拱门、门框、门把手
  roundedBox(g, trim, 0.5, 0.63, 0.055, 0.22, [0, baseY + 0.37, 0.585]);
  roundedBox(g, wood, 0.36, 0.52, 0.05, 0.17, [0, baseY + 0.34, 0.61]);
  roundedBox(g, woodDark, 0.3, 0.08, 0.055, 0.04, [0, baseY + 0.59, 0.615]);
  sphere(g, BRASS(), 0.032, [0.1, baseY + 0.34, 0.645], [1, 1, 1], 12);

  // 门前台阶
  roundedBox(g, smoothMat(0xd9c69e, { roughness: 0.82 }), 0.62, 0.28, 0.085, 0.12, [0, baseY + 0.035, 0.8], [-Math.PI / 2, 0, 0]);
  roundedBox(g, smoothMat(0xe6d5b2, { roughness: 0.8 }), 0.52, 0.2, 0.065, 0.1, [0, baseY + 0.075, 0.69], [-Math.PI / 2, 0, 0]);

  // 环绕圆墙的三扇温暖拱窗
  [-0.6, 0.6, 2.35].forEach((angle, idx) => {
    const wg = new THREE.Group();
    const r = 0.625;
    wg.position.set(Math.sin(angle) * r, baseY + 0.77, Math.cos(angle) * r);
    wg.rotation.y = angle;
    g.add(wg);
    roundedBox(wg, trim, 0.26, 0.33, 0.05, 0.12, [0, 0, 0]);
    roundedBox(wg, warm, 0.19, 0.25, 0.04, 0.09, [0, 0, 0.018]);
    box(wg, trim, [0.026, 0.25, 0.055], [0, 0, 0.026]);
    box(wg, trim, [0.19, 0.026, 0.055], [0, 0.02, 0.026]);
    addGlowSprite(wg, 0xffcf80, 0.55, [0, 0, 0.22], 0.26);
    if (idx < 2) {
      // 窗下小花箱
      roundedBox(wg, wood, 0.27, 0.095, 0.1, 0.04, [0, -0.21, 0.05]);
      const fcol = idx === 0 ? 0xff9ec4 : 0xffd166;
      [-0.08, 0, 0.08].forEach((x, k) => {
        sphere(wg, smoothMat(0x5fb873, { roughness: 0.8 }), 0.045, [x, -0.155, 0.075 + k * 0.01], [1, 0.9, 1], 10);
        sphere(wg, smoothMat(fcol, { roughness: 0.55 }), 0.04, [x + 0.01, -0.105, 0.09], [1, 0.85, 1], 10);
      });
    }
  });

  // 烟囱 + 飘动的炊烟
  roundedBox(g, trim, 0.19, 0.44, 0.19, 0.05, [0.3, baseY + 1.55, -0.16]);
  roundedBox(g, roofDark, 0.25, 0.07, 0.25, 0.04, [0.3, baseY + 1.79, -0.16]);
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshStandardMaterial({
      color: 0xfff8ee, roughness: 1, transparent: true, opacity: 0.45, depthWrite: false,
    });
    const puff = addMesh(g, new THREE.SphereGeometry(0.07, 12, 10), m, [0.3, baseY + 1.86, -0.16]);
    puff.castShadow = false;
    puff.receiveShadow = false;
    smokePuffs.push({ mesh: puff, base: new THREE.Vector3(0.3, baseY + 1.86, -0.16), phase: i / 5 });
  }

  // 门口小路灯
  cyl(g, smoothMat(0x4b5065, { roughness: 0.4, metalness: 0.5 }), 0.025, 0.035, 0.52, [-0.74, baseY + 0.26, 0.46], [0, 0, 0], 10);
  sphere(g, glowMat(0xffd27a, 1.6), 0.085, [-0.74, baseY + 0.58, 0.46], [1, 1.05, 1], 16);
  addGlowSprite(g, 0xffc46b, 0.78, [-0.74, baseY + 0.58, 0.46], 0.48);

  // 门前小灌木
  sphere(g, TREE_LEAF_MATS[1], 0.2, [-0.88, baseY + 0.1, 0.32], [1.1, 0.85, 1], 16);
  sphere(g, TREE_LEAF_MATS[2], 0.15, [0.82, baseY + 0.08, 0.35], [1.1, 0.85, 1], 16);

  // 小旗
  cyl(g, smoothMat(0xd9c7a0, { roughness: 0.5, metalness: 0.3 }), 0.015, 0.02, 0.46, [0.06, baseY + 2.3, 0], [0, 0, 0], 8);
  roundedBox(g, smoothMat(0xff816d, { roughness: 0.55 }), 0.27, 0.14, 0.028, 0.04, [0.2, baseY + 2.43, 0], [0, 0, -0.12]);

  return g;
}

/* ---------- 02 学习成果 · 书堆和学士帽 ---------- */
function addBook(parent, w, d, t, color, pos, rotY) {
  const bg = new THREE.Group();
  bg.position.set(pos[0], pos[1], pos[2]);
  bg.rotation.y = rotY;
  parent.add(bg);
  const cover = smoothMat(color, { roughness: 0.48, metalness: 0.04, envMapIntensity: 0.65 });
  const dark = smoothMat(new THREE.Color(color).multiplyScalar(0.72).getHex(), { roughness: 0.55 });
  const page = smoothMat(0xfff6e2, { roughness: 0.85 });
  roundedBox(bg, cover, w, d, t, 0.065, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  box(bg, page, [w * 0.86, t * 0.56, 0.035], [0, 0, d / 2 + 0.004]);
  box(bg, dark, [0.045, t * 0.88, d * 0.86], [-w / 2 - 0.002, 0, 0]);
  box(bg, page, [w * 0.86, 0.012, 0.03], [0, t * 0.46, d / 2 + 0.004]);
  return bg;
}

function buildLearning() {
  const g = surfaceGroup(PLACES.learning.lon, PLACES.learning.lat, R, true);
  buildBase(g, 1.42, PLACES.learning.color);

  const y0 = FLOOR;
  const specs = [
    { w: 1.28, d: 0.92, t: 0.18, color: 0xef7c6d, rot: 0.07, y: y0 + 0.09 },
    { w: 1.15, d: 0.84, t: 0.17, color: 0x4c8ee8, rot: -0.06, y: y0 + 0.265 },
    { w: 1.04, d: 0.78, t: 0.17, color: 0xf5c45b, rot: 0.1, y: y0 + 0.435 },
    { w: 0.92, d: 0.7, t: 0.16, color: 0x8b7cf0, rot: -0.09, y: y0 + 0.6 },
  ];
  specs.forEach((b, i) => addBook(g, b.w, b.d, b.t, b.color, [i % 2 === 0 ? 0.02 : -0.01, b.y, 0], b.rot));

  const bookTop = y0 + 0.68;
  // 书签带
  box(g, smoothMat(0xe85252, { roughness: 0.5 }), [0.065, 0.34, 0.022], [0.26, bookTop - 0.05, 0.395], [0, 0, 0.09]);
  roundedBox(g, smoothMat(0xe85252, { roughness: 0.5 }), 0.1, 0.22, 0.024, 0.03, [0.3, bookTop - 0.16, 0.4], [0, 0, 0.12]);

  // 学士帽
  const capMat = smoothMat(0x232c47, { roughness: 0.48, envMapIntensity: 0.65 });
  cyl(g, capMat, 0.3, 0.34, 0.18, [0, bookTop + 0.105, 0], [0, 0, 0], 36);
  const capBoard = new THREE.Group();
  capBoard.position.set(0, bookTop + 0.22, 0);
  capBoard.rotation.y = Math.PI / 4;
  g.add(capBoard);
  roundedBox(capBoard, capMat, 0.98, 0.98, 0.065, 0.12, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  roundedBox(capBoard, smoothMat(0x2d3858, { roughness: 0.45 }), 0.88, 0.88, 0.02, 0.1, [0, 0.045, 0], [-Math.PI / 2, 0, 0]);
  sphere(g, BRASS(), 0.05, [0, bookTop + 0.3, 0], [1, 0.75, 1], 16);
  // 金色流苏
  const tasselMat = BRASS();
  limb(g, tasselMat, 0.014, [0.04, bookTop + 0.29, 0.02], [0.36, bookTop + 0.26, 0.2], 8);
  limb(g, tasselMat, 0.016, [0.36, bookTop + 0.26, 0.2], [0.4, bookTop - 0.08, 0.22], 8);
  sphere(g, tasselMat, 0.07, [0.4, bookTop - 0.15, 0.22], [1, 1.35, 1], 14);

  // 悬浮的发光小星球 / 原子
  atomOrb = new THREE.Group();
  atomOrb.position.set(0, bookTop + 0.78, 0);
  g.add(atomOrb);
  sphere(atomOrb, glowMat(0xffe28a, 1.8, { roughness: 0.3 }), 0.145, [0, 0, 0], [1, 1, 1], 22);
  addGlowSprite(atomOrb, 0xffd766, 0.95, [0, 0, 0], 0.55);
  const ringA = torus(atomOrb, BRASS(), 0.29, 0.013, [0, 0, 0], [0.9, 0.2, 0.3], 8, 48);
  const ringB = torus(atomOrb, BRASS(), 0.29, 0.013, [0, 0, 0], [-0.7, 0.8, -0.4], 8, 48);
  ringA.castShadow = false; ringB.castShadow = false;
  sphere(atomOrb, glowMat(0x8ff0ff, 1.4), 0.035, [0.29, 0, 0], [1, 1, 1], 10);

  // 几颗悬浮的小光点
  [[-0.72, bookTop + 0.45, 0.1], [0.72, bookTop + 0.62, 0.25], [0.6, bookTop + 0.95, -0.1]].forEach(([x, y, z], i) => {
    const sp = addGlowSprite(g, i === 1 ? 0x8ff0ff : 0xffe28a, 0.35, [x, y, z], 0.55);
    sp.userData.baseY = y;
    sp.userData.phase = i * 1.7;
    floaters.push({ obj: sp, baseY: y, phase: i * 1.7, amp: 0.06, type: 'sprite' });
  });

  return g;
}

/* ---------- 03 项目经历 · 笔记本电脑 + 服务器 ---------- */
function makeLaptopScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 400;
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 640, 400);
  bg.addColorStop(0, '#071a30');
  bg.addColorStop(0.55, '#0a2542');
  bg.addColorStop(1, '#0e3154');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 400);

  // 顶部窗口栏
  ctx.fillStyle = 'rgba(255,255,255,.06)';
  ctx.fillRect(0, 0, 640, 44);
  ['#ff7d7d', '#ffd166', '#66d49a'].forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(26 + i * 22, 22, 6, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(210,235,255,.75)';
  ctx.font = '600 17px "Consolas", monospace';
  ctx.fillText('xhzb-deploy — kubernetes', 108, 28);

  // 左侧栏
  ctx.fillStyle = 'rgba(255,255,255,.045)';
  ctx.fillRect(0, 44, 132, 356);
  ctx.fillStyle = 'rgba(160,220,255,.75)';
  ctx.font = '600 13px "Consolas", monospace';
  const menu = ['workspace', 'pods', 'services', 'secrets', 'logs', 'metrics'];
  menu.forEach((m, i) => {
    if (i === 1) {
      ctx.fillStyle = 'rgba(90,190,255,.22)';
      ctx.fillRect(10, 64 + i * 32, 112, 24);
      ctx.fillStyle = '#8fe9ff';
    } else {
      ctx.fillStyle = 'rgba(180,210,235,.62)';
    }
    ctx.fillText(m, 22, 81 + i * 32);
  });

  // 代码区
  const lines = [
    { w: 240, c: '#7ce7d3', y: 82, x: 166 },
    { w: 150, c: '#a9c8ff', y: 112, x: 190 },
    { w: 280, c: '#f4f8ff', y: 142, x: 190 },
    { w: 200, c: '#ffd166', y: 172, x: 214 },
    { w: 250, c: '#a9c8ff', y: 202, x: 190 },
    { w: 170, c: '#7ce7d3', y: 232, x: 214 },
    { w: 120, c: 'rgba(200,225,255,.5)', y: 262, x: 166 },
  ];
  lines.forEach((l) => {
    ctx.fillStyle = 'rgba(150,185,220,.32)';
    ctx.font = '13px "Consolas", monospace';
    ctx.fillText('›', l.x - 18, l.y + 3);
    ctx.fillStyle = l.c;
    ctx.beginPath();
    ctx.roundRect(l.x, l.y - 9, l.w, 11, 5);
    ctx.fill();
  });

  // 右下角小柱状图
  ctx.fillStyle = 'rgba(255,255,255,.06)';
  ctx.beginPath();
  ctx.roundRect(470, 278, 140, 86, 12);
  ctx.fill();
  const bars = [28, 46, 34, 60, 52, 70];
  bars.forEach((h, i) => {
    const grad = ctx.createLinearGradient(0, 350 - h, 0, 350);
    grad.addColorStop(0, '#7ce7d3');
    grad.addColorStop(1, 'rgba(124,231,211,.25)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(488 + i * 19, 350 - h, 11, h, 5);
    ctx.fill();
  });
  // 状态点
  ctx.fillStyle = '#66e0a3';
  ctx.beginPath();
  ctx.arc(590, 300, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.font = '11px "Consolas", monospace';
  ctx.fillText('running', 560, 304);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildProjects() {
  const g = surfaceGroup(PLACES.projects.lon, PLACES.projects.lat, R, true);
  buildBase(g, 1.5, PLACES.projects.color);

  const y0 = FLOOR;
  // 圆角工作台
  roundedBox(g, smoothMat(0xb98153, { roughness: 0.62, envMapIntensity: 0.5 }), 1.56, 0.98, 0.15, 0.18, [0, y0 + 0.06, 0], [-Math.PI / 2, 0, 0]);
  roundedBox(g, smoothMat(0xf2dfb4, { roughness: 0.72, envMapIntensity: 0.45 }), 1.44, 0.86, 0.04, 0.14, [0, y0 + 0.145, 0], [-Math.PI / 2, 0, 0]);
  const deskTop = y0 + 0.165;

  const lx = -0.16;
  // 笔记本电脑底座
  const silver = smoothMat(0xe1e8f2, { roughness: 0.28, metalness: 0.55, envMapIntensity: 1.0 });
  const silverDark = smoothMat(0xaab7c8, { roughness: 0.35, metalness: 0.45, envMapIntensity: 0.8 });
  roundedBox(g, silver, 0.98, 0.65, 0.075, 0.09, [lx, deskTop + 0.038, 0.02], [-Math.PI / 2, 0, 0]);
  roundedBox(g, smoothMat(0x27344c, { roughness: 0.55 }), 0.82, 0.36, 0.022, 0.055, [lx, deskTop + 0.082, 0.07], [-Math.PI / 2, 0, 0]);
  // 键盘行
  for (let r = 0; r < 3; r++) {
    box(g, smoothMat(0x44556f, { roughness: 0.55 }), [0.7, 0.012, 0.028], [lx, deskTop + 0.098, 0.0 + r * 0.075]);
  }
  // 触控板
  roundedBox(g, silverDark, 0.24, 0.13, 0.012, 0.04, [lx, deskTop + 0.083, 0.245], [-Math.PI / 2, 0, 0]);

  // 屏幕
  const sg = new THREE.Group();
  sg.position.set(lx, deskTop + 0.085, -0.2);
  sg.rotation.x = -0.2;
  g.add(sg);
  roundedBox(sg, silver, 0.98, 0.69, 0.06, 0.08, [0, 0.345, 0]);
  roundedBox(sg, smoothMat(0x0d1422, { roughness: 0.25, metalness: 0.25 }), 0.9, 0.6, 0.025, 0.055, [0, 0.345, 0.038]);
  const screenTex = makeLaptopScreenTexture();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.51), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.set(0, 0.35, 0.056);
  sg.add(screen);
  const screenGlow = addGlowSprite(sg, 0x6fd8ff, 0.9, [0, 0.35, 0.18], 0.18);
  screenGlow.material.depthTest = false;
  // 摄像头小点
  sphere(sg, smoothMat(0x1b2536, { roughness: 0.3 }), 0.016, [0, 0.66, 0.065], [1, 1, 1], 8);

  // 服务器机柜
  const sx = 0.66;
  const rackMat = smoothMat(0x2c3953, { roughness: 0.42, metalness: 0.25, envMapIntensity: 0.8 });
  roundedBox(g, rackMat, 0.34, 0.8, 0.42, 0.07, [sx, deskTop + 0.4, 0.02]);
  const ledColors = [0x6ee7b7, 0x60a5fa, 0xfbbf24, 0xff7b8a];
  for (let i = 0; i < 4; i++) {
    const rowY = deskTop + 0.68 - i * 0.165;
    roundedBox(g, smoothMat(0x182234, { roughness: 0.45 }), 0.26, 0.125, 0.03, 0.035, [sx, rowY, 0.225]);
    for (let j = 0; j < 3; j++) {
      const led = sphere(g, glowMat(ledColors[(i + j) % ledColors.length], 1.8), 0.016, [sx - 0.075 + j * 0.05, rowY, 0.245], [1, 1, 0.5], 10);
      led.castShadow = false;
    }
    box(g, smoothMat(0x33445e, { roughness: 0.5 }), [0.08, 0.022, 0.02], [sx + 0.06, rowY, 0.245]);
  }
  // 天线
  cyl(g, smoothMat(0xb7c3d4, { roughness: 0.22, metalness: 0.65 }), 0.012, 0.015, 0.34, [sx + 0.1, deskTop + 0.97, 0.02], [0, 0, 0], 10);
  sphere(g, glowMat(0x7fe9ff, 2.0), 0.038, [sx + 0.1, deskTop + 1.16, 0.02], [1, 1, 1], 12);
  addGlowSprite(g, 0x6fd8ff, 0.52, [sx + 0.1, deskTop + 1.16, 0.02], 0.5);

  // 小盆栽
  const potMat = smoothMat(0xd9a578, { roughness: 0.62 });
  cyl(g, potMat, 0.13, 0.1, 0.2, [-0.62, deskTop + 0.1, 0.3], [0, 0, 0], 22);
  cyl(g, smoothMat(0x3a2c26, { roughness: 1 }), 0.105, 0.105, 0.02, [-0.62, deskTop + 0.2, 0.3], [0, 0, 0], 20);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const leaf = capsule(g, TREE_LEAF_MATS[2], 0.05, 0.1, [-0.62 + Math.cos(a) * 0.09, deskTop + 0.34 + (i % 2) * 0.02, 0.3 + Math.sin(a) * 0.09], [Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45], 8);
    leaf.scale.set(1, 1, 0.6);
  }
  sphere(g, TREE_LEAF_MATS[1], 0.11, [-0.62, deskTop + 0.36, 0.3], [1, 0.9, 1], 16);

  // 咖啡杯
  const mugMat = smoothMat(0xfff2df, { roughness: 0.45 });
  cyl(g, mugMat, 0.075, 0.062, 0.13, [0.38, deskTop + 0.065, 0.33], [0, 0, 0], 20);
  torus(g, mugMat, 0.05, 0.016, [0.45, deskTop + 0.065, 0.33], [0, 0, 0], 8, 20);
  cyl(g, smoothMat(0x6b3e28, { roughness: 0.4 }), 0.06, 0.06, 0.012, [0.38, deskTop + 0.128, 0.33], [0, 0, 0], 20);

  // 悬浮小光点
  [[-0.8, deskTop + 0.85, 0.1], [0.25, deskTop + 1.02, -0.1]].forEach(([x, y, z], i) => {
    const sp = addGlowSprite(g, i === 0 ? 0x8ff0ff : 0xffe28a, 0.32, [x, y, z], 0.5);
    floaters.push({ obj: sp, baseY: y, phase: 1 + i * 2.1, amp: 0.055, type: 'sprite' });
  });

  return g;
}

/* ---------- 04 关于我 · 大橙子与橙子切片 ---------- */
function buildAbout() {
  const g = surfaceGroup(PLACES.about.lon, PLACES.about.lat, R, true);
  buildBase(g, 1.52, PLACES.about.color);

  // 橙子果皮纹理：轻微凹凸的油胞颗粒，让圆橙子更有真实质感
  const peelCanvas = document.createElement('canvas');
  peelCanvas.width = 256; peelCanvas.height = 256;
  const pctx = peelCanvas.getContext('2d');
  pctx.fillStyle = '#808080';
  pctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 256, y = rand() * 256, r = randRange(0.55, 1.8);
    pctx.beginPath();
    pctx.arc(x, y, r, 0, Math.PI * 2);
    pctx.fillStyle = rand() < 0.52
      ? `rgba(46,46,46,${randRange(0.12, 0.34)})`
      : `rgba(236,236,236,${randRange(0.08, 0.25)})`;
    pctx.fill();
  }
  for (let i = 0; i < 280; i++) {
    const x = rand() * 256, y = rand() * 256, r = randRange(1.2, 2.6);
    const gr = pctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(40,40,40,.22)');
    gr.addColorStop(1, 'rgba(40,40,40,0)');
    pctx.fillStyle = gr;
    pctx.beginPath();
    pctx.arc(x, y, r, 0, Math.PI * 2);
    pctx.fill();
  }
  const peelTex = new THREE.CanvasTexture(peelCanvas);
  peelTex.wrapS = THREE.RepeatWrapping;
  peelTex.wrapT = THREE.RepeatWrapping;
  peelTex.repeat.set(3, 2);

  const orangeMat = new THREE.MeshPhysicalMaterial({
    color: 0xff8a1c, roughness: 0.43, metalness: 0.0,
    clearcoat: 0.55, clearcoatRoughness: 0.3,
    sheen: 0.85, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xffd59a),
    envMapIntensity: 0.78,
    bumpMap: peelTex, bumpScale: 0.018,
  });
  const leafMat = new THREE.MeshPhysicalMaterial({
    color: 0x3fa34d, roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.35,
    envMapIntensity: 0.55, side: THREE.DoubleSide,
  });
  const leafMatDark = smoothMat(0x2e8742, { roughness: 0.58, envMapIntensity: 0.35 });
  const leafVeinMat = smoothMat(0xa9d97a, { roughness: 0.58 });
  const stemMat = smoothMat(0x6a4628, { roughness: 0.86, envMapIntensity: 0.25 });
  const calyxMat = smoothMat(0x357f3a, { roughness: 0.7 });

  // 橙子直立：底座局部 +Y 是垂直于地心向外的方向，果梗和叶子沿 +Y 向外生长；
  // 绕 Y 轴转 180°，让果皮露珠和切片正面也朝向底座前方
  const fruit = new THREE.Group();
  fruit.position.set(0, FLOOR + 0.755, 0);
  fruit.rotation.set(0, Math.PI, 0);
  g.add(fruit);

  // 轻微不规则的圆润橙子果身
  const bodyGeo = new THREE.SphereGeometry(0.82, 64, 46);
  const posAttr = bodyGeo.attributes.position;
  const vB = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    vB.fromBufferAttribute(posAttr, i);
    const n = vB.clone().normalize();
    const wobble = 1
      + 0.016 * Math.sin(n.x * 8.5 + 1.7) * Math.cos(n.z * 6.8)
      + 0.01 * Math.sin(n.y * 10.5 + n.x * 3.2);
    vB.setLength(0.82 * wobble);
    posAttr.setXYZ(i, vB.x, vB.y, vB.z);
  }
  bodyGeo.computeVertexNormals();
  const body = addMesh(fruit, bodyGeo, orangeMat, [0, 0, 0], [0, 0, 0], [1.02, 0.94, 1.0]);
  body.castShadow = true;

  // 落在底座上的柔和阴影（放在底座的平面上，不跟着橙子一起翻转）
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.82, 40),
    new THREE.MeshBasicMaterial({ color: 0x5b2a00, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide })
  );
  contactShadow.position.set(0.06, FLOOR + 0.012, 0.06);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.scale.set(1.1, 0.68, 1);
  contactShadow.castShadow = false;
  contactShadow.receiveShadow = false;
  g.add(contactShadow);

  // 果蒂周围的小萼片
  const topY = 0.765;
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.25;
    addMesh(
      fruit, new THREE.SphereGeometry(0.18, 16, 10), calyxMat,
      [Math.cos(a) * 0.155, topY - 0.025 + Math.sin(a) * 0.06, -0.03],
      [0, 0, a], [0.9, 0.42, 0.2]
    );
  }

  // 果梗
  cyl(fruit, stemMat, 0.06, 0.095, 0.23, [0.015, topY + 0.08, -0.02], [0, 0, -0.12], 14);
  sphere(fruit, stemMat, 0.075, [0.03, topY + 0.195, -0.02], [1, 0.55, 1], 14);

  // 主叶片 + 叶脉（向右上方舒展）
  const leafGeo = new THREE.SphereGeometry(0.5, 32, 16);
  const leafGroup = new THREE.Group();
  leafGroup.position.set(0.01, topY, -0.025);
  leafGroup.rotation.z = -0.5;
  fruit.add(leafGroup);
  addMesh(leafGroup, leafGeo, leafMat, [0, 0.34, -0.012], [0, 0, 0], [0.52, 1.04, 0.08]);
  cyl(leafGroup, leafVeinMat, 0.011, 0.018, 0.82, [0, 0.34, -0.062], [0, 0, 0], 8);
  [-0.17, 0.02, 0.21].forEach((yPos, i) => {
    const span = i === 1 ? 0.2 : 0.17;
    limb(leafGroup, leafVeinMat, 0.007, [0, yPos, -0.06], [span, yPos + 0.12, -0.054], 6);
    limb(leafGroup, leafVeinMat, 0.007, [0, yPos, -0.06], [-span, yPos + 0.12, -0.054], 6);
  });

  // 第二片小一点的叶子，向左上方舒展
  const leafGroup2 = new THREE.Group();
  leafGroup2.position.set(-0.01, topY, -0.035);
  leafGroup2.rotation.z = 0.56;
  leafGroup2.scale.setScalar(0.72);
  fruit.add(leafGroup2);
  addMesh(leafGroup2, leafGeo, leafMatDark, [0, 0.27, -0.008], [0, 0, 0], [0.38, 0.76, 0.065]);
  cyl(leafGroup2, leafVeinMat, 0.008, 0.013, 0.56, [0, 0.27, -0.05], [0, 0, 0], 8);

  // 果皮上的几滴露珠和柔和高光
  const dewMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: 0.34, roughness: 0.05, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2, depthWrite: false,
  });
  [
    [-0.27, 0.49, -0.57, 0.075],
    [0.36, 0.2, -0.66, 0.052],
    [0.08, 0.6, -0.5, 0.042],
    [-0.52, 0.08, -0.42, 0.036],
  ].forEach(([x, y, z, r]) => {
    const dew = sphere(fruit, dewMat, r, [x, y, z], [1, 1.16, 0.42], 16);
    dew.castShadow = false;
    dew.receiveShadow = false;
  });

  // 一片切开的橙子，斜靠在右下方，让“橙子”主题一眼就能认出来
  const slice = new THREE.Group();
  slice.position.set(0.9, -0.45, -0.24);
  slice.rotation.set(0.08, -0.32, -0.18);
  slice.scale.setScalar(0.78);
  fruit.add(slice);
  const rindMat = smoothMat(0xf28a16, { roughness: 0.46 });
  const pithMat = smoothMat(0xfff3dc, { roughness: 0.72 });
  const fleshMat = new THREE.MeshPhysicalMaterial({
    color: 0xffb132, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25, envMapIntensity: 0.45,
  });
  addMesh(slice, new THREE.CylinderGeometry(0.36, 0.36, 0.075, 40), rindMat, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(slice, new THREE.CylinderGeometry(0.325, 0.325, 0.08, 40), pithMat, [0, 0, -0.012], [Math.PI / 2, 0, 0]);
  addMesh(slice, new THREE.CylinderGeometry(0.285, 0.285, 0.086, 40), fleshMat, [0, 0, -0.02], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + Math.PI / 8;
    box(slice, pithMat, [0.024, 0.265, 0.014], [Math.cos(a) * 0.145, Math.sin(a) * 0.145, -0.066], [0, 0, a - Math.PI / 2]);
  }
  addMesh(slice, new THREE.CylinderGeometry(0.042, 0.042, 0.02, 18), pithMat, [0, 0, -0.067], [Math.PI / 2, 0, 0]);

  // 一点点温暖的氛围光
  addGlowSprite(g, 0xffb347, 2.6, [0, 0.42, 0], 0.12);

  // 记录橙子的初始朝向和位置：它固定在底座上，随星球一起转动，始终垂直于地心
  orangeFruit = fruit;
  orangeBasePos.copy(fruit.position);
  orangeBaseQuat.copy(fruit.quaternion);

  return g;
}

const _orangeSpinQ = new THREE.Quaternion();

function triggerOrangeEgg(now) {
  if (!orangeFruit) return;
  if (orangeEgg) return;
  orangeEgg = { start: now, dur: 1150 };
  spawnBurst(PLACES.about.normal, 0xffa53d, now);
  for (let i = 0; i < 4; i++) {
    // 额外几颗向上飘的橙子香气小光点
    const mat = new THREE.SpriteMaterial({
      map: getGlowTexture(), color: i % 2 ? 0xffe08a : 0xffb347,
      transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    const normal = PLACES.about.normal.clone();
    const fwd = frontTangent(normal);
    const right = new THREE.Vector3().crossVectors(normal, fwd).normalize();
    const basePos = normal.clone().multiplyScalar(R + 1.05);
    sp.position.copy(basePos);
    world.add(sp);
    bursts.push({
      sp, basePos, normal, right, fwd,
      vel: right.clone().multiplyScalar(randRange(-0.6, 0.6)).addScaledVector(fwd, randRange(-0.3, 0.4)).addScaledVector(normal, randRange(0.5, 0.9)),
      start: now + i * 45, dur: randRange(0.7, 0.95), size: randRange(0.22, 0.32),
    });
  }
}

function updateOrangeBillboard(now) {
  if (!orangeFruit) return;
  let spinAngle = 0, lift = 0, pulse = 1;
  if (orangeEgg) {
    const t = (now - orangeEgg.start) / orangeEgg.dur;
    if (t >= 1) {
      orangeEgg = null;
    } else {
      const e = easeOutCubic(clamp(t, 0, 1));
      // 点击彩蛋：绕果梗轴（径向轴）转一圈，并沿着垂直于地心的方向轻轻跳一下
      spinAngle = e * Math.PI * 2;
      lift = Math.abs(Math.sin(clamp(t, 0, 1) * Math.PI * 2)) * 0.34 * (1 - t * 0.1);
      pulse = 1 + Math.sin(clamp(t, 0, 1) * Math.PI) * 0.085;
    }
  }
  _orangeSpinQ.setFromAxisAngle(Y_AXIS, spinAngle);
  orangeFruit.quaternion.copy(_orangeSpinQ).multiply(orangeBaseQuat);
  orangeFruit.position.copy(orangeBasePos);
  orangeFruit.position.y += lift;
  orangeFruit.scale.setScalar(pulse);
}

/* ---------- 05 联系方式 · 红邮筒与信封 ---------- */
function buildContact() {
  const g = surfaceGroup(PLACES.contact.lon, PLACES.contact.lat, R, true);
  buildBase(g, 1.32, PLACES.contact.color);

  const y0 = FLOOR;
  const woodMat = smoothMat(0x9a6a45, { roughness: 0.7 });
  const woodDark = smoothMat(0x7b5235, { roughness: 0.75 });
  const post = roundedBox(g, woodMat, 0.17, 0.92, 0.17, 0.05, [0, y0 + 0.46, 0]);
  roundedBox(g, woodDark, 0.3, 0.14, 0.3, 0.06, [0, y0 + 0.06, 0]);
  // 支撑斜撑
  limb(g, woodDark, 0.04, [0, y0 + 0.28, -0.02], [0, y0 + 0.72, -0.26], 8);

  const redPaint = new THREE.MeshPhysicalMaterial({
    color: 0xe45946, roughness: 0.32, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.25, envMapIntensity: 0.85,
  });
  const redDark = smoothMat(0xbe4335, { roughness: 0.45, envMapIntensity: 0.6 });
  const mailY = y0 + 1.12;
  // 圆角邮筒主体 + 光滑圆顶
  roundedBox(g, redPaint, 0.74, 0.5, 0.9, 0.14, [0, mailY, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.37, 0.37, 0.9, 40), redPaint, [0, mailY + 0.24, 0], [Math.PI / 2, 0, 0]);
  // 前面板
  roundedBox(g, redDark, 0.52, 0.31, 0.035, 0.09, [0, mailY - 0.03, 0.445]);
  roundedBox(g, smoothMat(0x3a2320, { roughness: 0.5 }), 0.34, 0.065, 0.025, 0.03, [0, mailY + 0.115, 0.468]);
  // 投进去一半的信封
  const envMat = smoothMat(0xfff8e9, { roughness: 0.65 });
  const env1 = roundedBox(g, envMat, 0.38, 0.21, 0.028, 0.03, [0.015, mailY + 0.17, 0.48], [0, 0, 0.12]);
  box(g, smoothMat(0xd9b97c, { roughness: 0.7 }), [0.24, 0.016, 0.031], [0.03, mailY + 0.19, 0.495], [0, 0, 0.12]);
  // 小旗
  cyl(g, smoothMat(0xf5b83d, { roughness: 0.4, metalness: 0.25 }), 0.028, 0.032, 0.47, [0.45, mailY + 0.26, 0.1], [0, 0, 0], 10);
  roundedBox(g, smoothMat(0xf59e0b, { roughness: 0.45 }), 0.23, 0.15, 0.05, 0.05, [0.57, mailY + 0.44, 0.1], [0, 0, -0.08]);
  sphere(g, BRASS(), 0.045, [0.45, mailY + 0.51, 0.1], [1, 1, 1], 12);

  // 悬浮的大信封
  const letter = new THREE.Group();
  letter.position.set(-0.06, y0 + 2.06, 0.08);
  letter.rotation.set(0.05, -0.1, -0.14);
  g.add(letter);
  roundedBox(letter, envMat, 0.62, 0.4, 0.055, 0.045, [0, 0, 0]);
  const flapGeo = new THREE.BufferGeometry();
  flapGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.31, 0.2, 0.03, 0, -0.03, 0.03, 0.31, 0.2, 0.03,
  ], 3));
  flapGeo.computeVertexNormals();
  const flap = new THREE.Mesh(flapGeo, new THREE.MeshStandardMaterial({ color: 0xf2ddb7, roughness: 0.7, side: THREE.DoubleSide }));
  flap.castShadow = true;
  letter.add(flap);
  // 火漆封蜡
  sphere(letter, new THREE.MeshPhysicalMaterial({ color: 0xe85d4a, roughness: 0.3, clearcoat: 0.7 }), 0.065, [0, -0.015, 0.045], [1, 1, 0.42], 16);
  // 邮票
  roundedBox(letter, smoothMat(0xf6c45e, { roughness: 0.6 }), 0.13, 0.16, 0.018, 0.02, [0.2, 0.1, 0.036]);
  const letterGlow = addGlowSprite(letter, 0xffe29a, 0.95, [0, 0, 0.1], 0.25);
  letterGlow.material.depthWrite = false;
  floaters.push({ obj: letter, baseY: y0 + 2.06, phase: 0.7, amp: 0.075, type: 'group', baseRotZ: -0.14 });

  // 旁边的小挂灯
  cyl(g, smoothMat(0x4b5065, { roughness: 0.4, metalness: 0.5 }), 0.024, 0.03, 0.62, [-0.72, y0 + 0.31, 0.36], [0, 0, 0], 10);
  sphere(g, glowMat(0xffd27a, 1.6), 0.09, [-0.72, y0 + 0.69, 0.36], [1, 1.05, 1], 18);
  addGlowSprite(g, 0xffc46b, 0.8, [-0.72, y0 + 0.69, 0.36], 0.45);
  sphere(g, BRASS(), 0.04, [-0.72, y0 + 0.8, 0.36], [1, 1, 1], 12);

  return g;
}

function registerLandmark(id, group) {
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.placeId = id;
      if (obj.userData.isHit) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
      pickables.push(obj);
    }
  });
  world.add(group);
}

function buildLandmarks() {
  registerLandmark('home', buildHome());
  registerLandmark('learning', buildLearning());
  registerLandmark('projects', buildProjects());
  registerLandmark('about', buildAbout());
  registerLandmark('contact', buildContact());
}

/* ============================================================
   背面的小秘密：风车、帐篷营地、雪山
   ============================================================ */
function buildBacksideSecrets() {
  // 风车
  {
    const g = surfaceGroup(166, 10, R, true);
    buildBase(g, 1.2, 0xfbbf24);
    cyl(g, smoothMat(0xe6d0a6, { roughness: 0.8 }), 0.48, 0.55, 0.35, [0, FLOOR + 0.18, 0], [0, 0, 0], 36);
    cyl(g, smoothMat(0xfaf0dc, { roughness: 0.75, envMapIntensity: 0.45 }), 0.3, 0.47, 1.45, [0, FLOOR + 1.05, 0], [0, 0, 0], 36);
    torus(g, smoothMat(0xd9b383, { roughness: 0.6 }), 0.46, 0.04, [0, FLOOR + 0.85, 0], [Math.PI / 2, 0, 0], 10, 40);
    torus(g, smoothMat(0xd9b383, { roughness: 0.6 }), 0.33, 0.035, [0, FLOOR + 1.6, 0], [Math.PI / 2, 0, 0], 10, 40);
    addCone(g, smoothMat(0xd9614e, { roughness: 0.5, envMapIntensity: 0.65 }), 0.46, 0.52, [0, FLOOR + 2.02, 0], [0, 0, 0], 36);
    sphere(g, BRASS(), 0.055, [0, FLOOR + 2.3, 0], [1, 1, 1], 14);
    // 门窗
    roundedBox(g, smoothMat(0x8f5d3d, { roughness: 0.65 }), 0.22, 0.38, 0.06, 0.09, [0, FLOOR + 0.58, 0.45]);
    const win = new THREE.Group();
    win.position.set(0.18, FLOOR + 1.25, 0.29);
    win.rotation.y = 0.3;
    g.add(win);
    roundedBox(win, smoothMat(0xf2e0be, { roughness: 0.6 }), 0.2, 0.26, 0.045, 0.08, [0, 0, 0]);
    roundedBox(win, glowMat(0xffd58a, 1.1), 0.14, 0.19, 0.035, 0.06, [0, 0, 0.018]);
    addGlowSprite(win, 0xffcf80, 0.45, [0, 0, 0.16], 0.28);

    const blades = new THREE.Group();
    blades.position.set(0, FLOOR + 1.62, 0.54);
    g.add(blades);
    sphere(blades, smoothMat(0xd9614e, { roughness: 0.45, metalness: 0.2 }), 0.1, [0, 0, 0], [1, 1, 1], 16);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = i * Math.PI / 2;
      blades.add(arm);
      roundedBox(arm, smoothMat(0xfaf0dc, { roughness: 0.62 }), 0.15, 0.86, 0.055, 0.045, [0, 0.5, 0]);
      box(arm, smoothMat(0xd9b98d, { roughness: 0.65 }), [0.035, 0.8, 0.065], [0, 0.5, 0.005]);
      roundedBox(arm, smoothMat(0xfaf0dc, { roughness: 0.62 }), 0.28, 0.44, 0.048, 0.04, [0.1, 0.68, 0]);
    }
    windmillBlades.push(blades);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    world.add(g);
  }

  // 帐篷营地 + 篝火
  {
    const g = surfaceGroup(-75, -52, R, true);
    buildBase(g, 1.68, 0xffc266);
    // 圆锥小帐篷
    addCone(g, smoothMat(0xf2a36c, { roughness: 0.68, envMapIntensity: 0.45 }), 0.92, 1.08, [0, FLOOR + 0.54, 0], [0, 0.3, 0], 30);
    cyl(g, smoothMat(0xffe6c4, { roughness: 0.7 }), 0.34, 0.44, 0.08, [0, FLOOR + 0.12, 0], [0, 0, 0], 24);
    // 门帘
    roundedBox(g, smoothMat(0x5b3b33, { roughness: 0.8 }), 0.28, 0.52, 0.04, 0.11, [0, FLOOR + 0.33, 0.47], [0.12, 0.3, 0]);
    // 帐篷顶旗
    cyl(g, smoothMat(0x8a6a4a, { roughness: 0.7 }), 0.018, 0.024, 0.4, [0, FLOOR + 1.45, 0], [0, 0, 0], 8);
    roundedBox(g, smoothMat(0xff816d, { roughness: 0.55 }), 0.22, 0.11, 0.02, 0.03, [0.1, FLOOR + 1.55, 0], [0, 0, -0.1]);

    // 篝火
    const fireX = 0, fireZ = 1.08;
    [-1, 1].forEach((s) => {
      const log = cyl(g, smoothMat(0x7b5235, { roughness: 0.8 }), 0.065, 0.075, 0.42, [fireX + s * 0.11, FLOOR + 0.11, fireZ], [0, 0, s * 0.7], 12);
    });
    addCone(g, glowMat(0xffa63d, 1.8), 0.16, 0.42, [fireX, FLOOR + 0.33, fireZ], [0, 0.3, 0], 16);
    addCone(g, glowMat(0xffe08a, 2.0), 0.09, 0.3, [fireX + 0.02, FLOOR + 0.36, fireZ + 0.02], [0, 0.6, 0], 14);
    campfireGlow = addGlowSprite(g, 0xffa64d, 1.15, [fireX, FLOOR + 0.35, fireZ], 0.6);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      sphere(g, smoothMat(0x98a2a8, { roughness: 0.85 }), 0.085, [fireX + Math.cos(a) * 0.36, FLOOR + 0.06, fireZ + Math.sin(a) * 0.36], [1.1, 0.65, 1], 14);
    }
    // 小木桩凳
    cyl(g, smoothMat(0x8d5f3e, { roughness: 0.78 }), 0.16, 0.18, 0.22, [-0.62, FLOOR + 0.11, fireZ + 0.1], [0, 0, 0], 20);
    cyl(g, smoothMat(0x7b5235, { roughness: 0.8 }), 0.15, 0.17, 0.2, [0.64, FLOOR + 0.1, fireZ - 0.06], [0, 0, 0], 20);

    // 一棵小树
    cyl(g, TREE_TRUNK_MATS[0], 0.05, 0.07, 0.5, [-1.0, FLOOR + 0.25, 0.4], [0, 0, 0], 10);
    sphere(g, TREE_LEAF_MATS[2], 0.3, [-1.0, FLOOR + 0.72, 0.4], [1, 0.95, 1], 20);
    sphere(g, TREE_LEAF_MATS[1], 0.2, [-0.84, FLOOR + 0.85, 0.42], [1, 0.9, 1], 16);

    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    world.add(g);
  }

  // 雪山
  {
    const g = surfaceGroup(-150, 24, R, false);
    // 山脚岩石基座和积雪缓坡：向下深扎进球面，山体不再悬空
    const snowFootRock = smoothMat(0x6f887d, { roughness: 0.92, envMapIntensity: 0.25 });
    const snowFoot = smoothMat(0xeaf2ec, { roughness: 0.74, envMapIntensity: 0.45 });
    addMesh(g, new THREE.CylinderGeometry(1.52, 1.92, 0.82, 48), snowFootRock, [0, -0.27, 0]);
    addMesh(g, new THREE.CylinderGeometry(0.95, 1.5, 0.34, 44), snowFoot, [0, 0.12, 0]);
    const mountainRockMats = [
      smoothMat(0x7d9188, { roughness: 0.92 }), smoothMat(0x687f76, { roughness: 0.92 }), smoothMat(0xdfe9e2, { roughness: 0.78 })
    ];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + randRange(-0.2, 0.2);
      const dist = randRange(1.15, 1.62);
      const s = randRange(0.12, 0.22);
      addMesh(g, getGroundRockGeo(), mountainRockMats[i % 3], [Math.cos(a) * dist, 0.03 + s * 0.25, Math.sin(a) * dist], [rand() * 2, rand() * 3, rand() * 2], [s * 1.2, s * 0.75, s]);
    }
    addCone(g, smoothMat(0x6d9485, { roughness: 0.86, envMapIntensity: 0.35 }), 1.25, 2.3, [0, 1.15, 0], [0, 0.2, 0], 32);
    addCone(g, smoothMat(0xf7faf4, { roughness: 0.55, envMapIntensity: 0.6 }), 0.53, 0.78, [0, 2.01, 0], [0, 0.2, 0], 32);
    addCone(g, smoothMat(0x5b8274, { roughness: 0.86 }), 0.85, 1.55, [0.95, 0.78, 0.25], [0, 0.7, 0], 28);
    addCone(g, smoothMat(0xf7faf4, { roughness: 0.55 }), 0.33, 0.48, [0.95, 1.45, 0.25], [0, 0.7, 0], 28);
    addCone(g, smoothMat(0x638a7b, { roughness: 0.86 }), 0.62, 1.1, [-0.78, 0.55, -0.2], [0, 0.5, 0], 24);
    addCone(g, smoothMat(0xf7faf4, { roughness: 0.55 }), 0.25, 0.35, [-0.78, 1.04, -0.2], [0, 0.5, 0], 24);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    world.add(g);
  }
}

/* ============================================================
   向导小星
   ============================================================ */
function createBubbleEl() {
  const el = document.createElement('div');
  el.className = 'npc-bubble';
  el.setAttribute('aria-hidden', 'true');
  pinsRoot.appendChild(el);
  return el;
}

function buildGuide() {
  guide = new THREE.Group();
  guideModel = new THREE.Group();
  guide.add(guideModel);

  const white = smoothMat(0xf7faff, { roughness: 0.38, metalness: 0.05, envMapIntensity: 0.8 });
  const softWhite = smoothMat(0xe4ecf6, { roughness: 0.5, envMapIntensity: 0.7 });
  const dark = smoothMat(0x18243d, { roughness: 0.55 });
  const packMat = smoothMat(0x9bb1cc, { roughness: 0.5, envMapIntensity: 0.65 });
  guideAccentMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 0.65, roughness: 0.35, metalness: 0.25, envMapIntensity: 0.8,
  });

  // 腿和靴子
  [-0.11, 0.11].forEach((x) => {
    limb(guideModel, dark, 0.07, [x, 0.3, 0], [x, 0.14, 0.01], 12);
    sphere(guideModel, softWhite, 0.095, [x, 0.085, 0.04], [1.05, 0.7, 1.4], 16);
    box(guideModel, dark, [0.15, 0.03, 0.21], [x, 0.025, 0.04]);
  });
  // 身体
  addMesh(guideModel, new THREE.CapsuleGeometry(0.2, 0.2, 8, 24), white, [0, 0.47, 0], [0, 0, 0], [1.05, 1, 0.88]);
  // 胸口控制面板
  roundedBox(guideModel, smoothMat(0x22314d, { roughness: 0.35, metalness: 0.2 }), 0.21, 0.14, 0.035, 0.045, [0, 0.47, 0.175]);
  sphere(guideModel, guideAccentMat, 0.028, [-0.055, 0.49, 0.2], [1, 1, 0.5], 10);
  sphere(guideModel, glowMat(0xffd166, 1.4), 0.024, [0.0, 0.49, 0.2], [1, 1, 0.5], 10);
  sphere(guideModel, glowMat(0xff8f8f, 1.3), 0.024, [0.055, 0.49, 0.2], [1, 1, 0.5], 10);
  // 腰带
  torus(guideModel, dark, 0.2, 0.03, [0, 0.33, 0], [Math.PI / 2, 0, 0], 10, 32);
  // 背包
  roundedBox(guideModel, packMat, 0.34, 0.4, 0.17, 0.09, [0, 0.5, -0.21]);
  roundedBox(guideModel, white, 0.24, 0.14, 0.05, 0.05, [0, 0.43, -0.31]);
  roundedBox(guideModel, guideAccentMat, 0.22, 0.035, 0.045, 0.02, [0, 0.62, -0.305]);
  // 手臂、手套
  limb(guideModel, white, 0.075, [-0.23, 0.57, 0], [-0.32, 0.34, 0.07], 12);
  limb(guideModel, white, 0.075, [0.23, 0.57, 0], [0.32, 0.34, 0.07], 12);
  sphere(guideModel, guideAccentMat, 0.07, [-0.33, 0.29, 0.08], [1, 0.9, 1], 14);
  sphere(guideModel, guideAccentMat, 0.07, [0.33, 0.29, 0.08], [1, 0.9, 1], 14);
  torus(guideModel, guideAccentMat, 0.078, 0.018, [-0.245, 0.56, 0], [Math.PI / 2, 0, 0.4], 8, 24);
  torus(guideModel, guideAccentMat, 0.078, 0.018, [0.245, 0.56, 0], [Math.PI / 2, 0, -0.4], 8, 24);
  // 头盔
  sphere(guideModel, white, 0.24, [0, 0.79, 0], [1.02, 1, 1], 32);
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a1e3a, roughness: 0.05, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.35,
  });
  sphere(guideModel, visorMat, 0.165, [0, 0.8, 0.115], [1, 0.75, 0.62], 28);
  // 面罩高光
  const vGlint = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.025), new THREE.MeshBasicMaterial({ color: 0xc9f4ff, transparent: true, opacity: 0.55 }));
  vGlint.position.set(-0.045, 0.86, 0.21);
  vGlint.rotation.z = 0.4;
  guideModel.add(vGlint);
  torus(guideModel, guideAccentMat, 0.168, 0.022, [0, 0.8, 0.128], [0, 0, 0], 10, 40);
  // 小天线
  cyl(guideModel, softWhite, 0.015, 0.02, 0.16, [0.16, 1.06, -0.02], [0, 0, -0.3], 8);
  sphere(guideModel, guideAccentMat, 0.04, [0.205, 1.14, -0.02], [1, 1, 1], 12);
  addGlowSprite(guideModel, 0x22d3ee, 0.5, [0.205, 1.14, -0.02], 0.55);
  // 背包顶部小灯
  addGlowSprite(guideModel, 0x7fe9ff, 0.45, [0, 0.72, -0.25], 0.35);

  guideModel.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  guideModel.scale.setScalar(1.12);

  // 点击热区
  guideHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 10, 8),
    new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, opacity: 0, depthWrite: false })
  );
  guideHit.position.set(0, 0.58, 0.02);
  guideHit.userData.npcId = 'guide';
  guide.add(guideHit);
  npcPickables.push(guideHit);

  guideBubbleEl = createBubbleEl();
  guideDir.copy(dirFromLL(GUIDE_HOME.lon, GUIDE_HOME.lat));
  guideStartDir.copy(guideDir);
  orientOnSphere(guide, guideDir, frontTangent(guideDir), GUIDE_HOME.offset, null);
  world.add(guide);
}

function orientOnSphere(root, dir, fwdDir, offset, smoothFactor) {
  const normal = dir.clone().normalize();
  root.position.copy(normal).multiplyScalar(R + offset);
  let fwd = fwdDir.clone().projectOnPlane(normal);
  if (fwd.lengthSq() < 1e-4) fwd.copy(frontTangent(normal));
  fwd.normalize();
  const right = new THREE.Vector3().crossVectors(normal, fwd).normalize();
  const targetQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, normal, fwd));
  if (smoothFactor && smoothFactor > 0) root.quaternion.slerp(targetQ, clamp(smoothFactor, 0, 1));
  else root.quaternion.copy(targetQ);
}

function placeOnSphere(obj, dirUnit, offset = 0.03, faceFront = true) {
  const normal = dirUnit.clone().normalize();
  obj.position.copy(normal).multiplyScalar(R + offset);
  if (faceFront) {
    const fwd = frontTangent(normal);
    const right = new THREE.Vector3().crossVectors(normal, fwd).normalize();
    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, normal, fwd));
  } else {
    obj.quaternion.setFromUnitVectors(Y_AXIS, normal);
  }
}

/* ============================================================
   NPC：小羊、小兔、小狐狸、小机器人
   ============================================================ */
function buildSheepModel() {
  const g = new THREE.Group();
  const wool = smoothMat(0xfff7eb, { roughness: 0.95, envMapIntensity: 0.25 });
  const woolShade = smoothMat(0xf1e3ce, { roughness: 0.95 });
  const face = smoothMat(0x4c3a35, { roughness: 0.72 });
  const legMat = smoothMat(0x3c2f2c, { roughness: 0.7 });
  const pink = smoothMat(0xf0a3a3, { roughness: 0.6 });
  const eyeWhite = smoothMat(0xffffff, { roughness: 0.25 });

  sphere(g, wool, 0.36, [0, 0.43, 0], [1.05, 0.92, 1.2], 28);
  // 毛茸茸的云朵轮廓
  const puffs = [
    [0.24, 0.5, 0.16, 0.22], [-0.24, 0.48, 0.14, 0.22], [0.2, 0.56, -0.17, 0.22], [-0.2, 0.55, -0.18, 0.22],
    [0, 0.67, -0.05, 0.24], [0.08, 0.38, 0.34, 0.2], [-0.1, 0.42, 0.35, 0.2], [0, 0.5, -0.44, 0.22],
    [0.3, 0.42, 0, 0.18], [-0.3, 0.42, 0, 0.18],
  ];
  puffs.forEach(([x, y, z, r]) => sphere(g, wool, r, [x, y, z], [1, 0.95, 1], 20));

  // 深色小脸
  sphere(g, face, 0.235, [0, 0.54, 0.4], [0.95, 1.02, 1.04], 28);
  // 头顶白毛
  sphere(g, wool, 0.15, [-0.08, 0.69, 0.36], [1, 0.85, 1], 18);
  sphere(g, wool, 0.14, [0.09, 0.68, 0.37], [1, 0.85, 1], 18);
  sphere(g, wool, 0.12, [0, 0.75, 0.34], [1, 0.8, 1], 18);
  // 耳朵
  [-1, 1].forEach((s) => {
    sphere(g, face, 0.11, [s * 0.24, 0.62, 0.34], [1.0, 0.45, 0.65], 16);
    sphere(g, pink, 0.065, [s * 0.25, 0.62, 0.37], [1.0, 0.35, 0.5], 12);
  });
  // 眼睛
  [-0.095, 0.095].forEach((x) => {
    sphere(g, eyeWhite, 0.05, [x, 0.57, 0.575], [1, 1.1, 0.55], 14);
    sphere(g, smoothMat(0x1c1512, { roughness: 0.2 }), 0.03, [x + 0.008, 0.572, 0.6], [1, 1.1, 0.5], 12);
    sphere(g, eyeWhite, 0.012, [x + 0.02, 0.585, 0.614], [1, 1, 0.5], 8);
  });
  // 鼻子
  sphere(g, pink, 0.042, [0, 0.5, 0.63], [1.15, 0.75, 0.6], 12);
  // 四条小短腿
  [[-0.2, 0.24], [0.2, 0.24], [-0.2, -0.24], [0.2, -0.24]].forEach(([x, z]) => {
    cyl(g, legMat, 0.06, 0.075, 0.28, [x, 0.16, z], [0, 0, 0], 14);
    sphere(g, legMat, 0.075, [x, 0.035, z + 0.02], [1, 0.55, 1.2], 12);
  });
  // 尾巴
  sphere(g, wool, 0.13, [0, 0.55, -0.55], [1, 1, 1], 18);
  // 金色小铃铛
  sphere(g, BRASS(), 0.055, [0, 0.38, 0.56], [1, 0.95, 0.8], 16);
  torus(g, smoothMat(0xc94b3c, { roughness: 0.6 }), 0.19, 0.028, [0, 0.38, 0.35], [Math.PI / 2 - 0.35, 0, 0], 8, 28);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.scale.setScalar(1.12);
  return { model: g, parts: {} };
}

function buildBunnyModel() {
  const g = new THREE.Group();
  const white = smoothMat(0xfff8f1, { roughness: 0.82, envMapIntensity: 0.3 });
  const cream = smoothMat(0xffeadb, { roughness: 0.8 });
  const pink = smoothMat(0xffb6c8, { roughness: 0.65 });
  const eyeMat = smoothMat(0x2a211f, { roughness: 0.2 });
  const scarf = smoothMat(0x74b8ff, { roughness: 0.6 });

  sphere(g, white, 0.3, [0, 0.38, 0], [0.95, 1.08, 1.05], 26);
  sphere(g, cream, 0.21, [0, 0.38, 0.19], [0.9, 1.0, 0.55], 20);
  // 头
  const head = new THREE.Group();
  head.position.set(0, 0.71, 0.07);
  g.add(head);
  sphere(head, white, 0.26, [0, 0, 0], [1.03, 0.98, 0.98], 28);
  // 长耳朵
  [-1, 1].forEach((s) => {
    const ear = new THREE.Group();
    ear.position.set(s * 0.105, 0.2, -0.01);
    ear.rotation.z = -s * 0.15;
    ear.rotation.x = -0.08;
    head.add(ear);
    addMesh(ear, new THREE.CapsuleGeometry(0.065, 0.32, 6, 18), white, [0, 0.23, 0]);
    addMesh(ear, new THREE.CapsuleGeometry(0.038, 0.26, 6, 14), pink, [0, 0.23, 0.04], [0, 0, 0], [0.85, 1, 0.55]);
  });
  // 眼睛、鼻子、嘴
  [-0.09, 0.09].forEach((x) => {
    sphere(head, eyeMat, 0.038, [x, 0.02, 0.236], [1, 1.18, 0.55], 14);
    sphere(head, smoothMat(0xffffff, { roughness: 0.2 }), 0.013, [x + 0.015, 0.038, 0.262], [1, 1, 0.5], 8);
    sphere(head, new THREE.MeshStandardMaterial({ color: 0xf7a6b6, roughness: 0.85, transparent: true, opacity: 0.6, depthWrite: false }), 0.05, [x * 1.85, -0.065, 0.205], [1, 0.62, 0.3], 12).castShadow = false;
  });
  sphere(head, pink, 0.032, [0, -0.045, 0.255], [1.15, 0.8, 0.65], 12);
  // 小门牙
  roundedBox(head, smoothMat(0xffffff, { roughness: 0.4 }), 0.038, 0.045, 0.02, 0.012, [0, -0.095, 0.25]);
  // 围巾
  torus(head, scarf, 0.17, 0.038, [0, -0.22, 0], [Math.PI / 2, 0, 0], 10, 32);
  // 前爪
  [-0.15, 0.15].forEach((x) => {
    sphere(g, white, 0.08, [x, 0.42, 0.25], [0.95, 0.8, 1.25], 14);
  });
  // 脚
  [-0.16, 0.16].forEach((x) => {
    sphere(g, white, 0.12, [x, 0.08, 0.09], [1.0, 0.56, 1.55], 18);
    sphere(g, pink, 0.05, [x, 0.08, 0.25], [0.9, 0.45, 0.55], 12);
  });
  // 尾巴
  sphere(g, white, 0.13, [0, 0.4, -0.32], [1, 1, 1], 18);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.scale.setScalar(1.1);
  return { model: g, parts: { head } };
}

function buildFoxModel() {
  const g = new THREE.Group();
  const orange = smoothMat(0xf28d50, { roughness: 0.72, envMapIntensity: 0.35 });
  const orangeDark = smoothMat(0xd8723d, { roughness: 0.75 });
  const white = smoothMat(0xfff7ee, { roughness: 0.8 });
  const dark = smoothMat(0x3a2a27, { roughness: 0.6 });
  const eyeMat = smoothMat(0x271c1a, { roughness: 0.2 });
  const pink = smoothMat(0xf3a6a0, { roughness: 0.7 });

  sphere(g, orange, 0.27, [0, 0.38, 0], [0.9, 0.96, 1.24], 26);
  sphere(g, white, 0.21, [0, 0.4, 0.2], [0.85, 0.92, 0.62], 20);
  // 头
  const head = new THREE.Group();
  head.position.set(0, 0.64, 0.3);
  g.add(head);
  sphere(head, orange, 0.235, [0, 0, 0], [1.06, 0.96, 1.0], 26);
  // 白色脸颊 / 口鼻
  sphere(head, white, 0.155, [0, -0.075, 0.17], [1.18, 0.72, 0.86], 20);
  sphere(head, dark, 0.037, [0, -0.045, 0.325], [1.05, 0.82, 0.7], 12);
  // 尖耳朵
  [-1, 1].forEach((s) => {
    const ear = addCone(head, orange, 0.115, 0.26, [s * 0.155, 0.22, -0.03], [0, 0, -s * 0.22], 16);
    addCone(head, dark, 0.06, 0.13, [s * 0.16, 0.19, 0.026], [0, 0, -s * 0.22], 12);
    addCone(head, pink, 0.04, 0.09, [s * 0.16, 0.165, 0.055], [0, 0, -s * 0.22], 10);
  });
  // 眼睛
  [-0.092, 0.092].forEach((x) => {
    sphere(head, eyeMat, 0.037, [x, 0.03, 0.208], [1, 1.12, 0.55], 14);
    sphere(head, smoothMat(0xffffff, { roughness: 0.2 }), 0.012, [x + 0.014, 0.047, 0.232], [1, 1, 0.5], 8);
  });
  // 腿
  [[-0.16, 0.22], [0.16, 0.22], [-0.16, -0.22], [0.16, -0.22]].forEach(([x, z]) => {
    cyl(g, dark, 0.055, 0.065, 0.25, [x, 0.14, z], [0, 0, 0], 12);
    sphere(g, dark, 0.065, [x, 0.03, z + 0.02], [1, 0.55, 1.25], 12);
  });
  // 大尾巴（可以摇摆）
  const tail = new THREE.Group();
  tail.position.set(0, 0.44, -0.3);
  g.add(tail);
  sphere(tail, orange, 0.19, [0, 0.06, -0.2], [0.95, 0.9, 1.4], 22);
  sphere(tail, orangeDark, 0.16, [0, 0.15, -0.42], [0.9, 0.85, 1.2], 20);
  sphere(tail, white, 0.13, [0, 0.25, -0.58], [0.85, 0.85, 1.05], 18);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.scale.setScalar(1.14);
  return { model: g, parts: { head, tail } };
}

function buildRobotModel() {
  const g = new THREE.Group();
  const shell = new THREE.MeshPhysicalMaterial({
    color: 0xf2f6fc, roughness: 0.26, metalness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1.05,
  });
  const dark = smoothMat(0x283650, { roughness: 0.35, metalness: 0.35, envMapIntensity: 0.8 });
  const accent = glowMat(0x5edcff, 1.4);
  const accentSoft = smoothMat(0x64d4f2, { roughness: 0.4, metalness: 0.25, envMapIntensity: 0.8 });

  // 悬浮底座和小光环
  torus(g, accent, 0.24, 0.028, [0, 0.1, 0], [Math.PI / 2, 0, 0], 10, 40);
  addGlowSprite(g, 0x5edcff, 0.75, [0, 0.12, 0], 0.38);
  sphere(g, accentSoft, 0.14, [0, 0.16, 0], [1, 0.6, 1], 18);
  // 身体
  addMesh(g, new THREE.CapsuleGeometry(0.21, 0.22, 8, 24), shell, [0, 0.52, 0], [0, 0, 0], [1.05, 1, 0.9]);
  roundedBox(g, dark, 0.22, 0.14, 0.04, 0.045, [0, 0.53, 0.185]);
  sphere(g, accent, 0.035, [0, 0.535, 0.215], [1, 1, 0.5], 12);
  torus(g, accentSoft, 0.185, 0.028, [0, 0.37, 0], [Math.PI / 2, 0, 0], 8, 32);
  // 手臂
  [-1, 1].forEach((s) => {
    limb(g, shell, 0.06, [s * 0.24, 0.66, 0], [s * 0.37, 0.5, 0.03], 10);
    sphere(g, accentSoft, 0.075, [s * 0.39, 0.45, 0.04], [1, 0.9, 1], 14);
    torus(g, accent, 0.066, 0.016, [s * 0.25, 0.64, 0], [Math.PI / 2, 0, s * 0.4], 8, 20);
  });
  // 头部
  const head = new THREE.Group();
  head.position.set(0, 0.96, 0);
  g.add(head);
  roundedBox(head, shell, 0.44, 0.31, 0.36, 0.13, [0, 0, 0]);
  roundedBox(head, smoothMat(0x0a1528, { roughness: 0.12, metalness: 0.4, envMapIntensity: 1.0 }), 0.34, 0.19, 0.035, 0.08, [0, 0.005, 0.175]);
  // 发光的眼睛和微笑
  [-0.085, 0.085].forEach((x) => {
    const eye = sphere(head, glowMat(0x7fe9ff, 2.2), 0.042, [x, 0.035, 0.198], [1, 1.25, 0.45], 14);
    eye.castShadow = false;
  });
  const mouth = torus(head, glowMat(0x7fe9ff, 1.8), 0.045, 0.011, [0, -0.045, 0.2], [0, 0, Math.PI], 8, 20);
  mouth.scale.set(1.15, 0.55, 1);
  mouth.castShadow = false;
  // 小天线
  cyl(head, shell, 0.015, 0.02, 0.2, [0.13, 0.24, -0.03], [0, 0, -0.25], 8);
  sphere(head, accent, 0.04, [0.18, 0.34, -0.03], [1, 1, 1], 12);
  addGlowSprite(head, 0x7fe9ff, 0.48, [0.18, 0.34, -0.03], 0.55);
  // 两侧小耳罩
  [-0.235, 0.235].forEach((x) => {
    sphere(g, accentSoft, 0.07, [x, 0.96, 0], [0.5, 1, 1], 14);
    torus(g, dark, 0.052, 0.018, [x * 1.06, 0.96, 0], [0, Math.PI / 2, 0], 8, 20);
  });
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.scale.setScalar(1.0);
  return { model: g, parts: { head } };
}

function createNPC(id, builder) {
  const home = NPC_HOMES[id];
  const root = new THREE.Group();
  const built = builder();
  root.add(built.model);
  const dir = dirFromLL(home.lon, home.lat);
  orientOnSphere(root, dir, frontTangent(dir), home.offset, null);

  // 点击热区
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(id === 'sheep' ? 0.74 : 0.66, 10, 8),
    new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, opacity: 0, depthWrite: false })
  );
  hit.position.set(0, 0.5, 0.05);
  hit.userData.npcId = id;
  hit.castShadow = false; hit.receiveShadow = false;
  root.add(hit);
  npcPickables.push(hit);
  world.add(root);

  const npc = {
    id, name: home.name, speech: home.bubble, hoverText: home.hoverText, color: home.color, accent: home.color,
    root, model: built.model, parts: built.parts,
    homeDir: dir.clone(), dir: dir.clone(), walk: null,
    nextMoveAt: performance.now() + randRange(700, 2200),
    hover: false, bubbleEl: createBubbleEl(), bubbleText: '', bubbleUntil: 0,
    hoverTextCur: '', interactStart: 0, interactType: '', interactionCursor: 0,
    phase: rand() * 6.28, hop: home.hop, offset: home.offset, speed: home.speed,
    baseModelY: 0, faceDir: frontTangent(dir).clone(),
  };
  // 给小羊、小兔等保留初始朝向
  npc.root.userData.npcId = id;
  npcById[id] = npc;
  npcs.push(npc);
  return npc;
}

function buildNPCs() {
  createNPC('sheep', buildSheepModel);
  createNPC('bunny', buildBunnyModel);
  createNPC('fox', buildFoxModel);
  createNPC('robot', buildRobotModel);
}

/* ============================================================
   月亮、云朵、热气球、蝴蝶、萤火虫
   ============================================================ */
function buildMoonsAndClouds() {
  const moonSpecs = [
    { color: 0xc8b6ff, radius: 0.56, pos: [8.8, 4.9, -4.2].map((v) => v * SKY_SCALE), phase: 0.4 },
    { color: 0x9fe8d8, radius: 0.42, pos: [-9.2, -4.1, -3.8].map((v) => v * SKY_SCALE), phase: 2.1 },
    { color: 0xffe0a3, radius: 0.32, pos: [7.7, -6.5, -3.0].map((v) => v * SKY_SCALE), phase: 4.2 },
  ];
  moonSpecs.forEach((spec) => {
    const mat = smoothMat(spec.color, { roughness: 0.82, envMapIntensity: 0.35 });
    const mesh = addMesh(scene, new THREE.SphereGeometry(spec.radius, 32, 24), mat, spec.pos);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    // 小陨石坑
    for (let i = 0; i < 4; i++) {
      const crater = new THREE.Mesh(
        new THREE.CircleGeometry(spec.radius * randRange(0.12, 0.2), 14),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(spec.color).multiplyScalar(0.82).getHex(), roughness: 0.9 })
      );
      const phi = rand() * Math.PI * 2;
      const theta = rand() * Math.PI * 0.7;
      const nr = new THREE.Vector3(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
      crater.position.copy(nr).multiplyScalar(spec.radius * 1.005);
      crater.lookAt(nr.clone().multiplyScalar(2));
      crater.scale.set(1, 0.7, 1);
      mesh.add(crater);
    }
    addGlowSprite(mesh, spec.color, spec.radius * 4.5, [0, 0, 0], 0.16);
    moons.push({ mesh, base: mesh.position.clone(), phase: spec.phase, speed: 0.55 + rand() * 0.25 });
  });

  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xf9fbff, roughness: 1, metalness: 0, transparent: true, opacity: 0.93, envMapIntensity: 0.5,
  });
  const cloudSpecs = [
    { pos: [-8.7, 6.4, -1.8].map((v) => v * SKY_SCALE), scale: 0.9 },
    { pos: [8.8, 5.8, -2.6].map((v) => v * SKY_SCALE), scale: 0.78 },
    { pos: [-7.3, -6.8, -1.4].map((v) => v * SKY_SCALE), scale: 0.7 },
    { pos: [7.2, -7.2, -2.1].map((v) => v * SKY_SCALE), scale: 0.64 },
    { pos: [-6.4, 1.9, -4.2].map((v) => v * SKY_SCALE), scale: 0.5 },
    { pos: [6.1, 3.5, 5.4].map((v) => v * SKY_SCALE), scale: 0.46 },
    { pos: [-8.4, -1.8, 4.8].map((v) => v * SKY_SCALE), scale: 0.4 },
  ];
  cloudSpecs.forEach((spec, idx) => {
    const g = new THREE.Group();
    const puffs = [
      [0, 0, 0, 0.54, 0.38, 0.4],
      [0.5, -0.03, 0.03, 0.4, 0.32, 0.34],
      [-0.44, -0.05, 0.02, 0.35, 0.27, 0.3],
      [0.14, 0.2, -0.02, 0.34, 0.28, 0.3],
      [-0.2, 0.14, 0.02, 0.3, 0.24, 0.28],
      [0.36, 0.08, 0.1, 0.25, 0.22, 0.26],
    ];
    puffs.forEach(([x, y, z, sx, sy, sz], pi) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), cloudMat);
      puff.position.set(x + (pi === 5 ? 0.08 : 0), y, z);
      puff.scale.set(sx, sy, sz);
      g.add(puff);
    });
    g.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    g.scale.setScalar(spec.scale);
    scene.add(g);
    clouds.push({
      mesh: g, base: g.position.clone(), baseY: spec.pos[1],
      angle: Math.atan2(spec.pos[2], spec.pos[0]),
      radius: Math.hypot(spec.pos[0], spec.pos[2]),
      speed: (idx % 2 === 0 ? 1 : -1) * (0.013 + idx * 0.0016),
      phase: idx * 1.7, amp: 0.12 + (idx % 3) * 0.025,
    });
  });
}

function buildBalloons() {
  const specs = [
    { color: 0xff8f7a, band: 0xffe5d4, pos: [-9.9, 3.7, 1.2].map((v) => v * SKY_SCALE), scale: 0.58, phase: 0.8 },
    { color: 0xffd166, band: 0xfff3d2, pos: [9.4, -2.6, 1.8].map((v) => v * SKY_SCALE), scale: 0.48, phase: 2.6 },
  ];
  specs.forEach((spec) => {
    const g = new THREE.Group();
    const envMat = smoothMat(spec.color, { roughness: 0.55, envMapIntensity: 0.6 });
    sphere(g, envMat, 1, [0, 0, 0], [1, 1.16, 1], 32);
    sphere(g, smoothMat(spec.band, { roughness: 0.6 }), 1.01, [0, 0.04, 0], [0.98, 0.22, 0.98], 28);
    sphere(g, smoothMat(spec.band, { roughness: 0.6 }), 0.55, [0, -1.03, 0], [1.05, 0.55, 1.05], 22);
    roundedBox(g, smoothMat(0x9a6a45, { roughness: 0.75 }), 0.34, 0.24, 0.34, 0.06, [0, -1.42, 0]);
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + Math.PI / 4;
      limb(g, smoothMat(0xd9c7a0, { roughness: 0.7 }), 0.014, [Math.cos(a) * 0.3, -1.16, Math.sin(a) * 0.3], [Math.cos(a) * 0.12, -1.34, Math.sin(a) * 0.12], 6);
    }
    g.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    g.scale.setScalar(spec.scale);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    scene.add(g);
    balloons.push({ mesh: g, base: g.position.clone(), phase: spec.phase, amp: 0.32 });
  });
}

function buildBirds() {
  const wingGeoCache = {};
  const makeWingGeo = (side) => {
    const key = side > 0 ? 'r' : 'l';
    if (wingGeoCache[key]) return wingGeoCache[key];
    const s = side;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0.1, 0, 0, -0.12, s * 0.34, 0.03, 0.06,
      0, 0, -0.12, s * 0.66, 0.06, -0.08, s * 0.34, 0.03, 0.06,
    ], 3));
    geo.computeVertexNormals();
    wingGeoCache[key] = geo;
    return geo;
  };
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xfbfdff, roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.5 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.7, envMapIntensity: 0.5 });
  const beakMat = smoothMat(0xffb24d, { roughness: 0.5 });
  const tailMat = smoothMat(0xdbe6f0, { roughness: 0.75, side: THREE.DoubleSide });
  const specs = [
    { r: 7.5 * SKY_SCALE, y: 2.9 * SKY_SCALE, speed: 0.17, phase: 0.2 },
    { r: 7.9 * SKY_SCALE, y: 3.6 * SKY_SCALE, speed: 0.15, phase: 1.3 },
    { r: 7.3 * SKY_SCALE, y: 1.9 * SKY_SCALE, speed: 0.19, phase: 2.4 },
    { r: 8.3 * SKY_SCALE, y: -2.6 * SKY_SCALE, speed: 0.14, phase: 3.5 },
    { r: 7.7 * SKY_SCALE, y: -3.4 * SKY_SCALE, speed: 0.18, phase: 4.4 },
    { r: 8.0 * SKY_SCALE, y: -1.8 * SKY_SCALE, speed: 0.16, phase: 5.2 },
    { r: 7.1 * SKY_SCALE, y: 0.6 * SKY_SCALE, speed: 0.21, phase: 0.9 },
  ];
  specs.forEach((spec, idx) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), bodyMat);
    body.scale.set(0.82, 0.72, 1.85);
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 9), bodyMat);
    head.position.set(0, 0.055, 0.26);
    g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.15, 8), beakMat);
    beak.position.set(0, 0.045, 0.39);
    beak.rotation.x = Math.PI / 2;
    g.add(beak);
    const tail = new THREE.BufferGeometry();
    tail.setAttribute('position', new THREE.Float32BufferAttribute([-0.09, 0.02, -0.22, 0.09, 0.02, -0.22, 0, 0.06, -0.48], 3));
    tail.computeVertexNormals();
    g.add(new THREE.Mesh(tail, tailMat));
    const wingR = new THREE.Mesh(makeWingGeo(1), wingMat);
    wingR.position.set(0.085, 0.04, 0.02);
    g.add(wingR);
    const wingL = new THREE.Mesh(makeWingGeo(-1), wingMat);
    wingL.position.set(-0.085, 0.04, 0.02);
    g.add(wingL);
    g.scale.setScalar(0.8 + (idx % 3) * 0.07);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    scene.add(g);
    birds.push({
      group: g, wingL, wingR, baseY: spec.y, radius: spec.r,
      angle: spec.phase, speed: spec.speed, phase: spec.phase,
      flapSpeed: 0.95 + (idx % 4) * 0.12,
    });
  });
}

function makeButterflyTexture(colorHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const col = '#' + new THREE.Color(colorHex).getHexString();
  ctx.fillStyle = col;
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 3;
  // 左上、右上、左下、右下四片翅膀
  [[-1, -1], [1, -1], [-1, 0.55], [1, 0.55]].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.ellipse(64 + sx * 25, 58 + sy * 22, sx > 0 ? 25 : 25, sy < 0 ? 27 : 17, sx * sy * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  // 小圆点
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  [[43, 46], [85, 46], [46, 83], [82, 83]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); });
  // 身体
  ctx.fillStyle = '#3d2c2a';
  ctx.beginPath();
  ctx.ellipse(64, 66, 5, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3d2c2a';
  ctx.beginPath(); ctx.moveTo(62, 48); ctx.quadraticCurveTo(54, 32, 48, 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(66, 48); ctx.quadraticCurveTo(74, 32, 80, 34); ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildButterflies() {
  const specs = [
    { lon: -8, lat: 22, color: 0xff9ec7, radius: 0.72, speed: 0.7, phase: 0.2 },
    { lon: 18, lat: -18, color: 0xffe27a, radius: 0.55, speed: 0.55, phase: 2.4 },
    { lon: -24, lat: -12, color: 0x8fd8ff, radius: 0.62, speed: 0.62, phase: 4.1 },
    { lon: 30, lat: 4, color: 0xd6b4ff, radius: 0.58, speed: 0.52, phase: 1.3 },
    { lon: -2, lat: -30, color: 0xffb38a, radius: 0.5, speed: 0.6, phase: 3.3 },
    { lon: 26, lat: -28, color: 0x9ff0c8, radius: 0.66, speed: 0.58, phase: 5.1 },
    { lon: -45, lat: 28, color: 0xffc4e1, radius: 0.55, speed: 0.64, phase: 2.9 },
    { lon: 64, lat: 22, color: 0xffe58a, radius: 0.6, speed: 0.5, phase: 0.7 },
  ];
  specs.forEach((spec) => {
    const mat = new THREE.SpriteMaterial({ map: makeButterflyTexture(spec.color), transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.setScalar(0.28);
    scene.add(sprite);
    const dir = dirFromLL(spec.lon, spec.lat);
    const normal = dir.clone().normalize();
    const fwd = frontTangent(normal);
    const right = new THREE.Vector3().crossVectors(normal, fwd).normalize();
    butterflies.push({ sprite, dir, normal, right, fwd, radius: spec.radius, speed: spec.speed, phase: spec.phase });
  });
}

function buildFireflies() {
  const count = 48;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const lon = rand() * 360 - 180;
    const lat = THREE.MathUtils.radToDeg(Math.asin(rand() * 2 - 1));
    const dir = dirFromLL(lon, lat);
    const r = R + randRange(0.35, 1.7);
    const p = dir.multiplyScalar(r);
    positions[i * 3] = p.x; positions[i * 3 + 1] = p.y; positions[i * 3 + 2] = p.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  firefliesMat = new THREE.PointsMaterial({
    color: 0xffe6a3, size: 0.3, map: getGlowTexture(), transparent: true, opacity: 0.8,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
  });
  fireflies = new THREE.Points(geo, firefliesMat);
  scene.add(fireflies);
}

/* ============================================================
   烟花（2D 高清 Canvas，每几秒自动绽放）
   ============================================================ */
const fx = {
  ctx: null, w: 0, h: 0, dpr: 1,
  rockets: [], particles: [], meteors: [], nextLaunch: 0, nextMeteor: 0, glowCache: new Map(),
  palette: [
    { hex: '#ffd166', rgb: '255,209,102' },
    { hex: '#ff8b7b', rgb: '255,139,123' },
    { hex: '#7fe7ff', rgb: '127,231,255' },
    { hex: '#b9a1ff', rgb: '185,161,255' },
    { hex: '#9ff0c8', rgb: '159,240,200' },
    { hex: '#ff9bd0', rgb: '255,155,208' },
    { hex: '#fff7e0', rgb: '255,247,224' },
  ],
};

function initFireworks() {
  if (!fireworksCanvas) return;
  fx.ctx = fireworksCanvas.getContext('2d');
  resizeFireworks();
  fx.nextLaunch = performance.now() + 1200;
  // 第一颗流星在开场后 9 秒左右划过，之后每 2 分钟一颗
  fx.nextMeteor = performance.now() + 9000;
}

const METEOR_INTERVAL = 120000;

function spawnMeteor(now, overrideDur) {
  const W = fx.w, H = fx.h;
  if (!W || !H) return;
  const fromLeft = Math.random() < 0.5;
  fx.meteors.push({
    x0: fromLeft ? W * (0.04 + Math.random() * 0.16) : W * (0.8 + Math.random() * 0.16),
    y0: H * (0.08 + Math.random() * 0.13),
    travelX: (fromLeft ? 1 : -1) * W * (0.5 + Math.random() * 0.16),
    travelY: H * (0.11 + Math.random() * 0.09),
    start: now,
    dur: overrideDur || (2500 + Math.random() * 700),
    scale: clamp(Math.min(W, H) / 900, 0.65, 1.25),
    seed: Math.random() * 10,
  });
}

function resizeFireworks() {
  if (!fireworksCanvas || !fx.ctx) return;
  fx.dpr = Math.min(window.devicePixelRatio || 1, 2);
  fx.w = window.innerWidth;
  fx.h = window.innerHeight;
  fireworksCanvas.width = Math.round(fx.w * fx.dpr);
  fireworksCanvas.height = Math.round(fx.h * fx.dpr);
  fx.ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
}

function getFxGlow(colorObj) {
  if (fx.glowCache.has(colorObj.hex)) return fx.glowCache.get(colorObj.hex);
  const c = document.createElement('canvas');
  c.width = 48; c.height = 48;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
  g.addColorStop(0, 'rgba(255,255,255,.95)');
  g.addColorStop(0.22, `rgba(${colorObj.rgb},.95)`);
  g.addColorStop(0.55, `rgba(${colorObj.rgb},.32)`);
  g.addColorStop(1, `rgba(${colorObj.rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 48, 48);
  fx.glowCache.set(colorObj.hex, c);
  return c;
}

function pickFxColor() { return fx.palette[Math.floor(Math.random() * fx.palette.length)]; }

function scheduleNextLaunch(now) {
  const base = reduceMotion ? 7000 : 4200;
  fx.nextLaunch = now + base + Math.random() * 1900;
}

function launchFireworkRocket(now, delay = 0, opts = {}) {
  const W = fx.w, H = fx.h;
  const scale = clamp(Math.min(W, H) / 900, 0.55, 1.2);
  const side = Math.random();
  let tx, ty;
  if (opts.tx !== undefined) {
    tx = opts.tx; ty = opts.ty;
  } else if (side < 0.36) {
    tx = W * (0.08 + Math.random() * 0.22);
    ty = H * (0.12 + Math.random() * 0.26);
  } else if (side < 0.72) {
    tx = W * (0.7 + Math.random() * 0.22);
    ty = H * (0.12 + Math.random() * 0.26);
  } else {
    tx = W * (0.36 + Math.random() * 0.28);
    ty = H * (0.07 + Math.random() * 0.14);
  }
  const fromSide = tx < W * 0.5 ? 1 : -1;
  const sx = tx + fromSide * W * (0.03 + Math.random() * 0.08);
  const sy = H + 12;
  const colorA = opts.color || pickFxColor();
  const colorB = opts.color2 || pickFxColor();
  const type = opts.type || ['peony', 'ring', 'willow', 'double', 'peony'][Math.floor(Math.random() * 5)];
  fx.rockets.push({
    sx, sy, tx, ty, x: sx, y: sy, start: now + delay, delay,
    dur: 820 + Math.random() * 380, colorA, colorB, type, scale,
    trail: [], lastX: sx, lastY: sy, exploded: false, seed: Math.random() * 1000,
  });
}

function launchFireworkBurst(now) {
  // 每次放 1 或 2 发，间隔 180~420ms
  const count = Math.random() < 0.35 ? 2 : 1;
  launchFireworkRocket(now, 0);
  if (count === 2) launchFireworkRocket(now, 180 + Math.random() * 240);
}

function explodeRocket(rocket, now) {
  const { tx, ty, colorA, colorB, type, scale } = rocket;
  const randDir = () => Math.random() * Math.PI * 2;
  const addParticle = (angle, speed, color, life, opts = {}) => {
    let col = color;
    if (typeof col === 'string') {
      const hex = col.toLowerCase();
      col = fx.palette.find((c) => c.hex.toLowerCase() === hex) || fx.palette[6];
    }
    fx.particles.push({
      x: tx, y: ty, px: tx, py: ty,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      color: col, life, maxLife: life,
      size: (opts.size || 1) * scale,
      gravity: opts.gravity !== undefined ? opts.gravity : 46 * scale,
      friction: opts.friction !== undefined ? opts.friction : 1.55,
      glitter: opts.glitter !== undefined ? opts.glitter : Math.random() < 0.22,
      twinkle: Math.random() * 10,
    });
  };
  const baseSpeed = (type === 'ring' ? 150 : type === 'willow' ? 135 : 148) * scale;

  if (type === 'ring') {
    const n = reduceMotion ? 26 : 48;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      addParticle(a, baseSpeed * (0.95 + Math.random() * 0.1) * (i % 2 ? 1.02 : 0.98), i % 2 ? colorA : colorB, 1.5 + Math.random() * 0.55, { gravity: 30 * scale, friction: 1.35, size: 0.9 });
    }
    for (let i = 0; i < 18; i++) addParticle(randDir(), baseSpeed * (0.2 + Math.random() * 0.45), colorA, 1.1 + Math.random() * 0.6, { size: 0.8, glitter: true });
  } else if (type === 'willow') {
    const n = reduceMotion ? 30 : 58;
    for (let i = 0; i < n; i++) {
      const a = randDir();
      const sp = baseSpeed * (0.45 + Math.random() * 0.65);
      addParticle(a, sp, Math.random() < 0.3 ? colorB : colorA, 2.1 + Math.random() * 0.9, { gravity: 82 * scale, friction: 0.95, size: 0.95, glitter: Math.random() < 0.4 });
    }
  } else if (type === 'double') {
    const n = reduceMotion ? 28 : 52;
    for (let i = 0; i < n; i++) {
      const a = randDir();
      addParticle(a, baseSpeed * (0.35 + Math.random() * 0.45), colorA, 1.35 + Math.random() * 0.6, { size: 1.05 });
    }
    for (let i = 0; i < n * 0.6; i++) {
      const a = randDir();
      addParticle(a, baseSpeed * (1.25 + Math.random() * 0.35), colorB, 1.1 + Math.random() * 0.55, { size: 0.78, gravity: 38 * scale });
    }
  } else {
    const n = reduceMotion ? 32 : 64;
    for (let i = 0; i < n; i++) {
      const a = randDir();
      const sp = baseSpeed * (0.35 + Math.pow(Math.random(), 0.55) * 0.78);
      addParticle(a, sp, Math.random() < 0.22 ? colorB : colorA, 1.35 + Math.random() * 0.7, { size: 0.85 + Math.random() * 0.35 });
    }
    for (let i = 0; i < 16; i++) addParticle(randDir(), baseSpeed * (0.4 + Math.random() * 1.1), '#fff7e0', 0.8 + Math.random() * 0.5, { size: 0.55, glitter: true, gravity: 25 * scale });
  }
}

function updateFireworks(now, dt, active) {
  if (!fx.ctx) return;
  const ctx = fx.ctx;
  if (!active) {
    ctx.clearRect(0, 0, fx.w, fx.h);
    return;
  }
  if (!fx.nextLaunch) fx.nextLaunch = now + 1000;
  if (now >= fx.nextLaunch) {
    launchFireworkBurst(now);
    scheduleNextLaunch(now);
  }
  if (!fx.nextMeteor) fx.nextMeteor = now + 9000;
  if (now >= fx.nextMeteor) {
    spawnMeteor(now);
    fx.nextMeteor = now + METEOR_INTERVAL;
  }
  ctx.clearRect(0, 0, fx.w, fx.h);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 流星：拖着长长的暖白色尾巴划过夜空
  for (let i = fx.meteors.length - 1; i >= 0; i--) {
    const m = fx.meteors[i];
    const t = (now - m.start) / m.dur;
    if (t >= 1) { fx.meteors.splice(i, 1); continue; }
    if (t < 0) continue;
    const easeAt = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 1.35);
    const e = easeAt(t);
    const headX = m.x0 + m.travelX * e;
    const headY = m.y0 + m.travelY * e;
    const tailE = easeAt(t - 0.34);
    const tailX = m.x0 + m.travelX * tailE;
    const tailY = m.y0 + m.travelY * tailE;
    const fade = Math.sin(clamp(t, 0, 1) * Math.PI) * 0.95 + 0.05;
    ctx.save();
    ctx.globalAlpha = fade;
    // 外层柔光带
    ctx.strokeStyle = 'rgba(255,224,170,.2)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 8.5 * m.scale;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(headX, headY);
    ctx.stroke();
    const grad = ctx.createLinearGradient(tailX, tailY, headX, headY);
    grad.addColorStop(0, 'rgba(255,225,170,0)');
    grad.addColorStop(0.42, 'rgba(255,230,182,.34)');
    grad.addColorStop(0.8, 'rgba(255,246,219,.8)');
    grad.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = (3.4 + Math.sin(clamp(t, 0, 1) * Math.PI) * 1.7) * m.scale;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(headX, headY);
    ctx.stroke();
    // 细一点的第二层光带
    ctx.globalAlpha = fade * 0.6;
    ctx.lineWidth = 1.4 * m.scale;
    ctx.beginPath();
    ctx.moveTo(tailX + 1.8, tailY - 1.2);
    ctx.lineTo(headX + 1.8, headY - 1.2);
    ctx.stroke();
    // 流星头部光晕
    const glow = getFxGlow({ hex: '#fff6dc', rgb: '255,246,220' });
    const gs = 22 * m.scale;
    ctx.globalAlpha = fade;
    ctx.drawImage(glow, headX - gs, headY - gs, gs * 2, gs * 2);
    const glowCore = getFxGlow({ hex: '#ffffff', rgb: '255,255,255' });
    const gc = 9 * m.scale;
    ctx.drawImage(glowCore, headX - gc, headY - gc, gc * 2, gc * 2);
    ctx.fillStyle = 'rgba(255,255,255,.98)';
    ctx.beginPath();
    ctx.arc(headX, headY, 2.8 * m.scale, 0, Math.PI * 2);
    ctx.fill();
    // 尾迹上散落的小星屑
    for (let k = 0; k < 7; k++) {
      const u = clamp(t - 0.04 - k * 0.038, 0, 1);
      const ue = easeAt(u);
      const sx = m.x0 + m.travelX * ue + Math.sin(m.seed + k * 2.1 + t * 5) * (2 + k * 1.3) * m.scale;
      const sy = m.y0 + m.travelY * ue + Math.cos(m.seed * 1.7 + k * 1.4 + t * 4) * (1.5 + k * 0.9) * m.scale;
      const sr = (1.9 - k * 0.2) * m.scale;
      ctx.fillStyle = `rgba(255,238,200,${(0.55 - k * 0.065) * fade})`;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(0.6, sr), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 火箭尾焰
  for (let i = fx.rockets.length - 1; i >= 0; i--) {
    const r = fx.rockets[i];
    if (now < r.start) continue;
    const t = clamp((now - r.start) / r.dur, 0, 1);
    const e = 1 - Math.pow(1 - t, 2.2);
    const drift = Math.sin(t * Math.PI * 1.3 + r.seed) * 28 * (1 - t);
    r.lastX = r.x; r.lastY = r.y;
    r.x = r.sx + (r.tx - r.sx) * e + drift;
    r.y = r.sy + (r.ty - r.sy) * e + Math.sin(t * Math.PI) * 22;
    const prev = r.trail[r.trail.length - 1];
    if (prev && Math.hypot(prev.x - r.x, prev.y - r.y) > 90) r.trail.length = 0;
    r.trail.push({ x: r.x, y: r.y });
    if (r.trail.length > 9) r.trail.shift();
    // 尾迹
    ctx.strokeStyle = `rgba(${r.colorA.rgb},.3)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    r.trail.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
    ctx.stroke();
    // 火箭头部光点
    const glow = getFxGlow(r.colorA);
    const sz = 13 * r.scale;
    ctx.drawImage(glow, r.x - sz, r.y - sz, sz * 2, sz * 2);
    // 尾迹小星火
    for (let k = 0; k < 3; k++) {
      const px = r.x + (Math.random() - 0.5) * 9;
      const py = r.y + Math.random() * 14;
      ctx.fillStyle = `rgba(${r.colorA.rgb},${0.35 + Math.random() * 0.45})`;
      ctx.fillRect(px, py, 1.8, 1.8);
    }
    if (t >= 1) {
      explodeRocket(r, now);
      fx.rockets.splice(i, 1);
    }
  }

  // 爆炸粒子
  const dragBase = Math.pow(0.94, dt * 60);
  for (let i = fx.particles.length - 1; i >= 0; i--) {
    const p = fx.particles[i];
    p.life -= dt;
    if (p.life <= 0) { fx.particles.splice(i, 1); continue; }
    p.px = p.x; p.py = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    const dr = Math.pow(0.5, p.friction * dt);
    p.vx *= dr;
    p.vy *= dr;
    const ratio = p.life / p.maxLife;
    let alpha = Math.pow(clamp(ratio, 0, 1), 0.7);
    if (p.glitter) alpha *= 0.55 + 0.45 * Math.abs(Math.sin(now * 0.02 + p.twinkle));
    // 粒子拖尾
    const trailRatio = clamp(ratio * 1.05, 0, 1);
    ctx.strokeStyle = `rgba(${p.color.rgb},${alpha * 0.32})`;
    ctx.lineWidth = Math.max(1, p.size * 1.5);
    ctx.beginPath();
    ctx.moveTo(p.px, p.py);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    // 光晕
    const glow = getFxGlow(p.color);
    const glowSize = (p.size * (0.8 + (1 - trailRatio) * 1.5)) * 9;
    ctx.globalAlpha = alpha;
    ctx.drawImage(glow, p.x - glowSize, p.y - glowSize, glowSize * 2, glowSize * 2);
    // 白亮核心
    if (p.size > 0.6 && ratio > 0.25) {
      ctx.fillStyle = `rgba(255,255,255,${alpha * 0.85})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.7, p.size * 1.15), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/* ============================================================
   图钉、气泡与场景交互
   ============================================================ */
function showToast(text, duration = 1300) {
  if (!toastEl) return;
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), duration);
}

function dismissOpeningTitle() {
  if (!openingTitleEl || openingTitleEl.classList.contains('is-leaving')) return;
  clearTimeout(openingTitleTimer);
  openingTitleEl.classList.add('is-leaving');
  const delay = reduceMotion ? 80 : 1350;
  openingTitleRemoveTimer = setTimeout(() => {
    if (openingTitleEl && openingTitleEl.parentNode) openingTitleEl.parentNode.removeChild(openingTitleEl);
  }, delay);
}

function setActiveNav(id) {
  navButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.target === id));
}

function setActivePin(id) {
  Object.entries(pinEls).forEach(([pid, el]) => el.classList.toggle('active', pid === id));
}

function createPins() {
  pinEls = {};
  Object.entries(PLACES).forEach(([id, p]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pin';
    btn.dataset.place = id;
    btn.style.setProperty('--accent', p.css);
    btn.setAttribute('aria-label', `${p.label}：${p.sub}，点击进入`);
    btn.innerHTML = `<span class="pin-icon" aria-hidden="true">${PIN_ICONS[id]}</span><span class="pin-copy"><strong><em>${p.index}</em>${p.label}</strong><small>${p.sub}</small></span>`;
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (busy || !overlay.hidden) return;
      focusPlace(id, true);
    });
    btn.addEventListener('pointerenter', () => setHoverPlace(id));
    btn.addEventListener('pointerleave', () => setHoverPlace(null));
    pinsRoot.appendChild(btn);
    pinEls[id] = btn;
  });
}

function setHoverPlace(id) {
  hoverPlace = id;
  Object.entries(pinEls).forEach(([pid, el]) => {
    el.classList.toggle('active', pid === hoverPlace || pid === activePanel);
  });
  if (hoverNpc) return;
  canvas.classList.toggle('pointing', !!hoverPlace);
}

function updateHoverNpcs(npc) {
  const prev = hoverNpc;
  hoverNpc = npc;
  if (prev && prev !== npc) prev.hover = false;
  if (guide && (!npc || npc.id !== 'guide')) guideHover = false;
  if (npc) {
    if (npc.id === 'guide') guideHover = true;
    else npc.hover = true;
  }
  canvas.classList.toggle('pointing', !!hoverPlace || !!hoverNpc);
}

function updatePins() {
  if (!camera || !world) return;
  const w = width, h = height;
  world.updateMatrixWorld();
  camera.updateMatrixWorld();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  Object.entries(PLACES).forEach(([id, p]) => {
    const el = pinEls[id];
    if (!el) return;
    v.copy(p.pos).applyMatrix4(world.matrixWorld);
    v.y += p.pinLift;
    n.copy(p.normal).applyQuaternion(world.quaternion);
    const ndc = v.clone().project(camera);
    const x = (ndc.x * 0.5 + 0.5) * w;
    const y = (-ndc.y * 0.5 + 0.5) * h;
    const facing = n.z;
    // 避开顶部导航和底部工具栏：地标转到边缘时图钉自动淡出，不压在按钮上
    const withinSafe = y >= 126 && y <= h - 66 && x >= 18 && x <= w - 18;
    const visible = facing > 0.08 && ndc.z < 1 && withinSafe;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    const op = visible ? clamp((facing - 0.08) / 0.2, 0, 1) : 0;
    el.style.opacity = op.toFixed(2);
    el.style.pointerEvents = visible && overlay.hidden && !busy ? 'auto' : 'none';
    el.style.visibility = op > 0.01 ? 'visible' : 'hidden';
  });
}

function updateBubbles(now) {
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const items = npcs.map((npc) => ({
    el: npc.bubbleEl, bubbleUntil: npc.bubbleUntil, speech: npc.bubbleText, hover: npc.hover,
    hoverText: feedMode ? '点我投喂～' : npc.hoverText,
    root: npc.root, dir: npc.dir, lift: 0.72,
  })).concat([{
    el: guideBubbleEl, bubbleUntil: guideBubbleUntil, speech: guideBubbleSpeech, hover: guideHover,
    hoverText: feedMode ? '向导小星靠星光充电～' : '你好呀，我是向导小星～',
    root: guide, dir: guideDir, lift: 0.72,
  }]);
  items.forEach((item) => {
    const el = item.el;
    if (!el) return;
    let text = '';
    if (item.bubbleUntil && now < item.bubbleUntil) text = item.speech;
    else if (item.hover) text = item.hoverText;
    if (!text) {
      el.classList.remove('show');
      return;
    }
    if (el.dataset.text !== text) {
      el.textContent = text;
      el.dataset.text = text;
    }
    n.copy(item.dir).applyQuaternion(world.quaternion);
    if (n.z < 0.12) { el.classList.remove('show'); return; }
    v.copy(item.root.position).applyMatrix4(world.matrixWorld);
    v.y += item.lift;
    const ndc = v.clone().project(camera);
    if (ndc.z > 1) { el.classList.remove('show'); return; }
    const x = (ndc.x * 0.5 + 0.5) * width;
    const y = (-ndc.y * 0.5 + 0.5) * height;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    el.classList.add('show');
  });
}
let guideBubbleSpeech = '你好呀，我是向导小星！';

/* ============================================================
   NPC 行为、点击互动与小粒子
   ============================================================ */
const IDENTITY_Q = new THREE.Quaternion();

function isFreeNpcDir(dir, self) {
  for (const p of Object.values(PLACES)) {
    if (angleBetween(dir, p.normal) < THREE.MathUtils.degToRad(17.5)) return false;
  }
  if (lakeDir && angleBetween(dir, lakeDir) < THREE.MathUtils.degToRad(28)) return false;
  if (guideDir && guideDir.lengthSq() > 0.5 && angleBetween(dir, guideDir) < THREE.MathUtils.degToRad(9.5)) return false;
  for (const other of npcs) {
    if (self && other === self) continue;
    if (angleBetween(dir, other.dir) < THREE.MathUtils.degToRad(9.5)) return false;
  }
  return true;
}

function isNpcArcClear(from, to, self) {
  const probe = new THREE.Vector3();
  for (let i = 1; i <= 9; i++) {
    probe.copy(from).lerp(to, i / 10).normalize();
    if (!isFreeNpcDir(probe, self)) return false;
  }
  return true;
}

function pickRandomNpcDir(baseDir, minDeg, maxDeg, self) {
  const up = baseDir.clone().normalize();
  const helper = Math.abs(up.y) < 0.9 ? Y_AXIS : X_AXIS;
  const t1 = new THREE.Vector3().crossVectors(up, helper).normalize();
  const t2 = new THREE.Vector3().crossVectors(up, t1).normalize();
  let fallback = null;
  for (let i = 0; i < 80; i++) {
    const ang = THREE.MathUtils.degToRad(randRange(minDeg, maxDeg));
    const phi = rand() * Math.PI * 2;
    const dir = up.clone().multiplyScalar(Math.cos(ang))
      .addScaledVector(t1, Math.sin(ang) * Math.cos(phi))
      .addScaledVector(t2, Math.sin(ang) * Math.sin(phi))
      .normalize();
    if (!isFreeNpcDir(dir, self)) continue;
    if (!fallback) fallback = dir;
    if (isNpcArcClear(up, dir, self)) return dir;
  }
  return fallback;
}

function startNpcWalk(npc, flee, now) {
  const base = npc.dir.clone().normalize();
  const mode = flee ? 'flee' : (rand() < 0.66 ? 'run' : 'stroll');
  const range = mode === 'flee' ? [22, 46] : mode === 'run' ? [10, 34] : [5, 20];
  const target = pickRandomNpcDir(base, range[0], range[1], npc);
  if (!target) {
    npc.nextMoveAt = now + randRange(500, 1100);
    return;
  }
  if (angleBetween(base, target) < THREE.MathUtils.degToRad(2)) {
    npc.nextMoveAt = now + randRange(700, 1400);
    return;
  }
  const from = base.clone();
  const to = target;
  const qFull = new THREE.Quaternion().setFromUnitVectors(from, to);
  const deg = THREE.MathUtils.radToDeg(angleBetween(from, to));
  const dur = flee
    ? clamp(deg * 30, 720, 1300)
    : mode === 'run'
      ? clamp(deg * 40, 950, 1900)
      : clamp(deg * 72, 1200, 2600);
  npc.walk = {
    from, to, qFull, start: now, dur, deg,
    flee: !!flee, mode,
  };
}

function spawnBurst(dir, accent, now) {
  const normal = dir.clone().normalize();
  const fwd = frontTangent(normal);
  const right = new THREE.Vector3().crossVectors(normal, fwd).normalize();
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.SpriteMaterial({
      map: getGlowTexture(), color: i % 2 === 0 ? accent : 0xffffff,
      transparent: true, opacity: 0.9, roughness: 1,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    const basePos = normal.clone().multiplyScalar(R + 0.15);
    sp.position.copy(basePos);
    world.add(sp);
    const a = (i / 8) * Math.PI * 2 + rand() * 0.5;
    const speed = randRange(0.45, 0.85);
    bursts.push({
      sp,
      basePos,
      normal, right, fwd,
      vel: right.clone().multiplyScalar(Math.cos(a) * speed).addScaledVector(fwd, Math.sin(a) * speed).addScaledVector(normal, randRange(0.55, 1.0)),
      start: now, dur: randRange(0.45, 0.68), size: randRange(0.22, 0.38),
    });
  }
}

function setFeedMode(on) {
  feedMode = !!on;
  const btn = $('#feedNpc');
  if (btn) {
    btn.setAttribute('aria-pressed', feedMode ? 'true' : 'false');
    btn.title = feedMode ? '退出投喂模式' : '投喂小动物';
    btn.setAttribute('aria-label', feedMode ? '退出投喂模式' : '投喂小动物');
  }
  canvas.classList.toggle('feeding', feedMode);
  if (feedMode) showToast('投喂模式：点一只小动物喂它吃吧～', 2000);
}

function feedNPC(npc, now) {
  if (!npc) return;
  if (feedMode) setFeedMode(false);
  npc.interactType = 'feed';
  npc.interactStart = now;
  npc.bubbleText = (NPC_LINES[npc.id] && NPC_LINES[npc.id].feed) || '谢谢你投喂我，真好吃！';
  npc.bubbleUntil = now + 2900;
  npc.walk = null;
  npc.nextMoveAt = now + randRange(3600, 4400);
  npc.faceDir.copy(frontTangent(npc.dir));
  npc.hover = false;
  if (hoverNpc === npc) hoverNpc = null;
  spawnBurst(npc.dir, 0xffd166, now);
  spawnBurst(npc.dir, 0xff9ecb, now);
  showToast((npc.name || '小动物') + ' 吃得好开心，谢谢你投喂！', 1700);
}

function interactNPC(npc, now) {
  if (feedMode) { feedNPC(npc, now); return; }
  const type = NPC_ACTIONS[npc.interactionCursor % NPC_ACTIONS.length];
  npc.interactionCursor = (npc.interactionCursor + 1) % NPC_ACTIONS.length;
  npc.interactType = type;
  npc.bubbleText = (NPC_LINES[npc.id] && NPC_LINES[npc.id][type]) || npc.speech;
  npc.bubbleUntil = now + 2400;
  npc.interactStart = now;
  npc.hover = false;
  if (hoverNpc === npc) hoverNpc = null;

  if (type === 'flee') {
    startNpcWalk(npc, true, now);
    spawnBurst(npc.dir, npc.color, now);
  } else {
    // 停下来面对镜头，做个小动作再继续去星球上跑动
    npc.walk = null;
    npc.nextMoveAt = now + randRange(2300, 3200);
    npc.faceDir.copy(frontTangent(npc.dir));
    const burstColor = type === 'greet' ? 0xffd166 : type === 'spin' ? 0xff9ecb : 0x9be7dc;
    spawnBurst(npc.dir, burstColor, now);
  }
}

function interactGuide(now) {
  guideBubbleSpeech = '你好呀，我是向导小星！';
  guideBubbleUntil = now + 2200;
  guideSpin = { start: now, dur: 650 };
  guideHover = false;
  if (hoverNpc && hoverNpc.id === 'guide') hoverNpc = null;
  spawnBurst(guideDir, 0x22d3ee, now);
}

function updateNPCList(now, dt) {
  npcs.forEach((npc) => {
    // 定时散步
    if (!npc.walk && now >= npc.nextMoveAt) {
      startNpcWalk(npc, false, now);
    }
    let hop = 0;
    let tiltZ = 0;
    let tiltX = 0;
    let spinY = 0;
    const facingFront = frontTangent(npc.dir);

    if (npc.walk) {
      const w = npc.walk;
      const t = clamp((now - w.start) / w.dur, 0, 1);
      const e = easeInOutCubic(t);
      const q = new THREE.Quaternion().slerpQuaternions(IDENTITY_Q, w.qFull, e);
      npc.dir.copy(w.from).applyQuaternion(q).normalize();
      // 走动时面向行进方向
      let fwd = w.to.clone().projectOnPlane(npc.dir);
      if (fwd.lengthSq() < 1e-6) fwd = facingFront.clone();
      fwd.normalize();
      npc.faceDir = fwd.clone();
      const isRun = w.mode === 'run';
      const hops = w.flee
        ? Math.max(4.2, (w.deg || 24) / 4.2)
        : isRun ? Math.max(3.4, (w.deg || 16) / 4.8)
          : Math.max(1.8, (w.deg || 10) / 6);
      const hopAmp = w.flee
        ? Math.max(0.16, npc.hop)
        : isRun ? Math.max(0.115, npc.hop * 0.95) : npc.hop * 0.62;
      hop = Math.abs(Math.sin(t * Math.PI * hops)) * hopAmp;
      const amp = w.flee ? 1 : isRun ? 0.72 : 0.36;
      tiltX = Math.sin(t * Math.PI * hops * 2) * 0.1 * amp;
      tiltZ = Math.sin(t * Math.PI * hops) * 0.09 * amp;
      if (t >= 1) {
        npc.dir.copy(w.to).normalize();
        npc.walk = null;
        npc.nextMoveAt = now + (w.flee ? randRange(1500, 3000) : randRange(650, 2100));
        npc.faceDir = frontTangent(npc.dir);
        hop = 0; tiltX = 0; tiltZ = 0;
      }
    } else {
      // 空闲时缓慢转向镜头，轻轻呼吸摆动
      npc.faceDir.lerp(frontTangent(npc.dir), 1 - Math.exp(-dt * 2.5)).normalize();
      hop = Math.sin(now * 0.0028 + npc.phase) * 0.018 + 0.012;
      tiltZ = Math.sin(now * 0.002 + npc.phase) * 0.02;
    }

    // 点击后的互动动作：打招呼 / 转圈 / 跳舞 / 逃跑 轮流出现
    let spinAngle = 0;
    let interactHop = 0;
    let tiltXAdd = 0;
    let tiltZAdd = 0;
    if (npc.interactStart) {
      const age = now - npc.interactStart;
      const dur = npc.interactType === 'feed' ? 1250 : 920;
      if (age >= 0 && age < dur) {
        const it = age / dur;
        const e = easeOutCubic(it);
        if (npc.interactType === 'greet') {
          interactHop = Math.abs(Math.sin(it * Math.PI * 3)) * 0.24 * (1 - it * 0.35);
          tiltXAdd = Math.sin(it * Math.PI * 6) * 0.12 * (1 - it);
        } else if (npc.interactType === 'spin') {
          spinAngle = e * Math.PI * 2;
          interactHop = Math.abs(Math.sin(it * Math.PI * 2)) * 0.26 * (1 - it * 0.2);
          tiltZAdd = Math.sin(it * Math.PI * 2) * 0.06 * (1 - it);
        } else if (npc.interactType === 'dance') {
          interactHop = Math.abs(Math.sin(it * Math.PI * 4)) * 0.19 * (1 - it * 0.3);
          tiltZAdd = Math.sin(it * Math.PI * 8) * 0.22 * (1 - it * 0.2);
          spinAngle = Math.sin(it * Math.PI * 2) * 0.28;
        } else if (npc.interactType === 'feed') {
          // 投喂：开心地蹦三下、晃晃身子、转一小圈
          interactHop = Math.abs(Math.sin(it * Math.PI * 3)) * 0.24 * (1 - it * 0.25) + Math.sin(it * Math.PI) * 0.06;
          tiltZAdd = Math.sin(it * Math.PI * 6) * 0.16 * (1 - it * 0.2);
          tiltXAdd = Math.sin(it * Math.PI * 4) * 0.08 * (1 - it);
          spinAngle = Math.sin(it * Math.PI * 2) * 0.42 * (1 - it * 0.3);
        }
      } else if (age >= dur) {
        npc.interactStart = 0;
      }
    }

    // 朝向
    orientOnSphere(npc.root, npc.dir, npc.faceDir, npc.offset, npc.walk ? 1 - Math.exp(-dt * 11) : 1 - Math.exp(-dt * 5));
    // 各模型局部动画
    npc.model.position.y = hop + interactHop + (npc.id === 'robot' ? 0.08 + Math.sin(now * 0.003 + npc.phase) * 0.04 : 0);
    npc.model.rotation.set(tiltX + tiltXAdd, spinAngle, tiltZ + tiltZAdd);
    // 局部小部件
    if (npc.id === 'fox' && npc.parts.tail) {
      npc.parts.tail.rotation.y = Math.sin(now * 0.004 + npc.phase) * 0.28;
      npc.parts.tail.rotation.x = Math.sin(now * 0.003 + 1) * 0.08;
    }
    if (npc.id === 'bunny' && npc.parts.head) {
      npc.parts.head.rotation.z = Math.sin(now * 0.0025 + npc.phase) * 0.045;
      npc.parts.head.rotation.x = Math.sin(now * 0.003 + npc.phase) * 0.03;
    }
    if (npc.id === 'sheep' && npc.parts.head) {
      npc.parts.head.rotation.x = Math.sin(now * 0.002 + npc.phase) * 0.03;
    }
  });
}

function updateBursts(now, dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    const t = (now - b.start) / 1000;
    const prog = clamp(t / b.dur, 0, 1);
    if (prog >= 1) {
      world.remove(b.sp);
      if (b.sp.material) b.sp.material.dispose();
      bursts.splice(i, 1);
      continue;
    }
    const dist = prog * 0.85;
    b.sp.position.copy(b.basePos)
      .addScaledVector(b.vel, dist)
      .addScaledVector(b.normal, Math.sin(prog * Math.PI) * 0.12);
    const scale = b.size * (0.5 + Math.sin(prog * Math.PI) * 1.0) * (1 - prog * 0.25);
    b.sp.scale.setScalar(scale);
    b.sp.material.opacity = (1 - prog) * 0.95;
  }
}

function updateGuide(now, dt) {
  if (!guide) return;
  let hop = 0;
  if (walk) {
    const t = clamp((now - walk.start) / walk.dur, 0, 1);
    const e = easeInOutCubic(t);
    const q = new THREE.Quaternion().slerpQuaternions(IDENTITY_Q, walk.qFull, e);
    guideDir.copy(walk.from).applyQuaternion(q).normalize();
    const hopAmp = 0.085 * (1 - t * 0.35);
    hop = Math.abs(Math.sin(t * Math.PI * 6)) * hopAmp;
    let fwd = walk.to.clone().projectOnPlane(guideDir);
    if (fwd.lengthSq() < 1e-6) fwd = frontTangent(guideDir);
    fwd.normalize();
    orientOnSphere(guide, guideDir, fwd, GUIDE_HOME.offset + hop, 1 - Math.exp(-dt * 12));
    if (t >= 1) {
      guideDir.copy(walk.to);
      walk = null;
      placeOnSphere(guide, guideDir, GUIDE_HOME.offset, true);
      delete canvas.dataset.guide;
    }
  } else {
    const idleFwd = frontTangent(guideDir);
    orientOnSphere(guide, guideDir, idleFwd, GUIDE_HOME.offset + Math.sin(now * 0.002 + 0.5) * 0.012, 1 - Math.exp(-dt * 4));
  }
  let spinY = 0;
  if (guideSpin) {
    const t = clamp((now - guideSpin.start) / guideSpin.dur, 0, 1);
    spinY = easeInOutCubic(t) * Math.PI * 2;
    guideModel.position.y = Math.abs(Math.sin(t * Math.PI * 2)) * 0.22 * (1 - t * 0.3);
    guideModel.rotation.z = Math.sin(t * Math.PI * 4) * 0.12 * (1 - t);
    if (t >= 1) {
      guideSpin = null;
      guideModel.position.y = 0;
      guideModel.rotation.z = 0;
    }
  } else if (!walk) {
    guideModel.position.y = Math.sin(now * 0.0025) * 0.012;
  }
  guideModel.rotation.y = spinY;
}

/* ============================================================
   场景内物体动画
   ============================================================ */
function updateAmbient(now, dt) {
  // 星星缓慢漂移
  if (starGroup) starGroup.rotation.y += dt * 0.004;
  // 表面云层
  if (cloudShell) cloudShell.rotation.y += dt * 0.0085;
  // 风车
  windmillBlades.forEach((blades) => { blades.rotation.z += dt * 0.78; });
  // 原子小星星
  if (atomOrb) {
    atomOrb.rotation.y += dt * 0.7;
    atomOrb.rotation.x = Math.sin(now * 0.0008) * 0.22;
  }
  // 炊烟
  smokePuffs.forEach((p) => {
    const t = ((now * 0.00023) + p.phase) % 1;
    const wobble = Math.sin((t + p.phase) * 7.5) * 0.075;
    p.mesh.position.set(p.base.x + wobble, p.base.y + t * 0.78, p.base.z + Math.cos((t + p.phase) * 5.2) * 0.05);
    p.mesh.scale.setScalar(0.6 + t * 1.25);
    p.mesh.material.opacity = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.5 * (1 - t * 0.55);
  });
  // 篝火跳动
  if (campfireGlow) {
    const f = 0.62 + Math.sin(now * 0.012) * 0.1 + Math.sin(now * 0.019 + 1.3) * 0.06;
    campfireGlow.material.opacity = f * 0.6;
    campfireGlow.scale.setScalar(1.05 + Math.sin(now * 0.016) * 0.1);
  }
  // 池塘与大湖的水波
  pondRipples.forEach((r) => {
    const t = ((now * 0.00018 * r.speed * 4.5) + r.phase) % 1;
    const sc = 0.36 + t * 0.72;
    r.mesh.scale.set(sc * (r.sx || 1), sc * (r.sz || 0.72), 1);
    r.mesh.material.opacity = Math.sin(t * Math.PI) * 0.34;
  });
  // 大湖水面高光缓慢呼吸、轻轻漂移
  lakeGlints.forEach((g) => {
    g.mesh.material.opacity = g.baseOp * (0.72 + Math.sin(now * 0.0015 + g.phase) * 0.28);
    g.mesh.position.x = g.baseX + Math.sin(now * 0.00035 + g.phase) * g.amp;
  });
  // 大湖里的天鹅沿湖心缓缓绕游
  lakeSwans.forEach((s) => {
    const a = now * 0.00018 * s.speed * 4.2 + s.phase;
    s.group.position.set(s.cx + Math.cos(a) * s.rx, s.baseY + Math.sin(now * 0.002 + s.phase) * 0.008, s.cz + Math.sin(a) * s.rz);
    s.group.rotation.y = -a - Math.PI / 2;
    s.group.rotation.z = Math.sin(now * 0.0024 + s.phase) * 0.028;
  });
  // 垂钓：浮漂轻轻点头、入水处涟漪扩散、小鱼偶尔跃出水面
  if (fishingBobber) {
    fishingBobber.position.y = -0.02 + Math.sin(now * 0.0032) * 0.009;
  }
  if (fishingRipple) {
    const t = ((now * 0.00022) % 1);
    const sc = 0.32 + t * 0.74;
    fishingRipple.mesh.scale.set(sc, sc, 1);
    fishingRipple.mesh.material.opacity = Math.sin(t * Math.PI) * 0.5;
  }
  if (fishingFish) {
    const fcyc = ((now - fishingStart) % 6800) / 6800;
    if (fcyc > 0.34 && fcyc < 0.52) {
      const jt = (fcyc - 0.34) / 0.18;
      fishingFish.visible = true;
      fishingFish.position.set(0.94 + jt * 0.52, 0.08 + Math.sin(jt * Math.PI) * 0.62, -1.04 + jt * 0.14);
      fishingFish.rotation.y = 0.36;
      fishingFish.rotation.z = 0.2 + Math.cos(jt * Math.PI) * 0.95;
      fishingFish.rotation.x = Math.sin(jt * Math.PI) * 0.25;
    } else if (fishingFish.visible) {
      fishingFish.visible = false;
    }
  }
  // 卫星
  moons.forEach((m) => {
    m.mesh.position.y = m.base.y + Math.sin(now * 0.00045 * m.speed + m.phase) * 0.28;
    m.mesh.rotation.y += dt * 0.16;
  });
  // 云朵：绕着星球缓慢飘动
  clouds.forEach((c) => {
    c.angle += dt * c.speed;
    c.mesh.position.x = Math.cos(c.angle) * c.radius;
    c.mesh.position.z = Math.sin(c.angle) * c.radius;
    c.mesh.position.y = c.baseY + Math.sin(now * 0.00028 + c.phase) * c.amp;
    c.mesh.rotation.y = -c.angle * 0.65 + Math.sin(now * 0.0002 + c.phase) * 0.12;
  });
  // 小鸟绕着星球飞翔、扇动翅膀
  birds.forEach((b) => {
    b.angle += dt * b.speed;
    const x = Math.cos(b.angle) * b.radius;
    const z = Math.sin(b.angle) * b.radius;
    const y = b.baseY + Math.sin(b.angle * 2 + b.phase) * 0.5;
    b.group.position.set(x, y, z);
    const nextA = b.angle + 0.07;
    b.group.lookAt(
      Math.cos(nextA) * b.radius,
      b.baseY + Math.sin(nextA * 2 + b.phase) * 0.5,
      Math.sin(nextA) * b.radius
    );
    const wingLift = 0.1 + Math.sin(now * 0.011 * b.flapSpeed + b.phase) * 0.52;
    b.wingL.rotation.z = -wingLift;
    b.wingR.rotation.z = wingLift;
  });
  // 湖里的小鸭子绕着水面慢慢游
  pondDucks.forEach((d) => {
    const a = now * 0.00021 * d.speed + d.phase;
    const baseY = d.baseY !== undefined ? d.baseY : 0.1;
    d.group.position.set((d.cx || 0) + Math.cos(a) * d.rx, baseY + Math.sin(now * 0.0022 + d.phase) * 0.008, (d.cz || 0) + Math.sin(a) * d.rz);
    d.group.rotation.y = -a - Math.PI / 2;
    d.group.rotation.z = Math.sin(now * 0.0026 + d.phase) * 0.035;
  });
  // 热气球
  balloons.forEach((b) => {
    b.mesh.position.y = b.base.y + Math.sin(now * 0.0005 + b.phase) * b.amp;
    b.mesh.position.x = b.base.x + Math.sin(now * 0.00032 + b.phase * 0.7) * 0.18;
    b.mesh.rotation.z = Math.sin(now * 0.0004 + b.phase) * 0.035;
  });
  // 悬浮物
  floaters.forEach((f) => {
    if (f.type === 'sprite' || f.type === 'group') {
      f.obj.position.y = f.baseY + Math.sin(now * 0.0018 + f.phase) * f.amp;
      if (f.type === 'group') f.obj.rotation.z = (f.baseRotZ || 0) + Math.sin(now * 0.0013 + f.phase) * 0.09;
    }
  });
  // 蝴蝶
  butterflies.forEach((b) => {
    const a = now * 0.001 * b.speed + b.phase;
    const p = b.dir.clone().multiplyScalar(R + 0.5 + Math.sin(a * 2.3) * 0.16)
      .addScaledVector(b.right, Math.cos(a) * b.radius)
      .addScaledVector(b.fwd, Math.sin(a * 1.3) * b.radius * 0.72);
    b.sprite.position.copy(p);
    const flap = 0.68 + Math.abs(Math.sin(now * 0.012 + b.phase)) * 0.42;
    b.sprite.scale.set(0.28 * flap, 0.28, 1);
  });
  // 萤火虫呼吸
  if (firefliesMat) firefliesMat.opacity = 0.55 + Math.sin(now * 0.0022) * 0.22;
  if (fireflies) fireflies.rotation.y += dt * 0.012;
  // 路边小灯笼轻轻呼吸
  pathLanterns.forEach((l) => {
    const glow = l.group.children.find((c) => c.isSprite);
    if (glow) glow.material.opacity = 0.34 + Math.sin(now * 0.0026 + l.phase) * 0.1;
  });
}

/* ============================================================
   导航、弹层与翻转星球
   ============================================================ */
function safeReplaceHash(id) {
  try {
    if (id) history.replaceState(null, '', `#${id}`);
    else history.replaceState(null, '', location.pathname + location.search);
  } catch (err) { /* 忽略 */ }
}

function openPanel(id) {
  dismissOpeningTitle();
  const p = PLACES[id];
  if (!p) return;
  activePanel = id;
  panels.forEach((panel) => { panel.hidden = panel.dataset.panel !== id; });
  detailEyebrow.textContent = `${p.index} / ${p.label}`;
  overlay.setAttribute('aria-label', `${p.label}板块详情`);
  overlay.hidden = false;
  overlay.scrollTop = 0;
  document.body.classList.add('panel-open');
  safeReplaceHash(id);
  try { detailClose.focus({ preventScroll: true }); } catch (err) { /* noop */ }
  setActiveNav(id);
  if (pinEls[id]) {
    Object.values(pinEls).forEach((el) => el.classList.remove('active'));
    pinEls[id].classList.add('active');
  }
  if (guideAccentMat) {
    guideAccentMat.color.setHex(p.color);
    guideAccentMat.emissive.setHex(p.color);
  }
}

function closePanel() {
  if (overlay.hidden) return;
  overlay.hidden = true;
  activePanel = null;
  document.body.classList.remove('panel-open');
  safeReplaceHash('');
  clock.getDelta();
  try { canvas.focus({ preventScroll: true }); } catch (err) { /* noop */ }
}

function quaternionToFace(normalLocal) {
  const current = world.quaternion.clone();
  const worldDir = normalLocal.clone().applyQuaternion(current).normalize();
  const targetDir = camera.position.clone().normalize();
  const qAlign = new THREE.Quaternion().setFromUnitVectors(worldDir, targetDir);
  return qAlign.multiply(current).normalize();
}

function focusPlace(id, openAfter = true) {
  if (!world || busy || !PLACES[id] || !overlay.hidden) return;
  const p = PLACES[id];
  if (id === 'about') triggerOrangeEgg(performance.now());
  setActiveNav(id);
  Object.values(pinEls).forEach((el) => el.classList.remove('active'));
  if (pinEls[id]) pinEls[id].classList.add('active');
  if (guideAccentMat) {
    guideAccentMat.color.setHex(p.color);
    guideAccentMat.emissive.setHex(p.color);
  }
  const to = quaternionToFace(p.normal);
  if (reduceMotion) {
    world.quaternion.copy(to);
    if (openAfter) openPanel(id);
    return;
  }
  flip = {
    from: world.quaternion.clone(), to, start: performance.now(), dur: id === 'about' ? 1240 : 880, id, open: openAfter,
  };
  busy = true;
  spin.x = 0; spin.y = 0;
  resetAnim = null;
  dragActive = false;
  canvas.classList.remove('dragging', 'pointing');
  showToast(id === 'about' ? '橙子转了个圈，好运 +1！' : `正在转向「${p.label}」…`, id === 'about' ? 1450 : 950);
}

function handleInitialHash() {
  const hash = (location.hash || '').replace('#', '');
  if (PLACES[hash]) {
    setTimeout(() => { if (!busy) focusPlace(hash, true); }, 520);
  }
}

function bindUI() {
  // 用户一操作就提前收起开场大字，避免挡住浏览
  window.addEventListener('pointerdown', dismissOpeningTitle, { capture: true, passive: true });
  window.addEventListener('keydown', dismissOpeningTitle, { capture: true });
  window.addEventListener('wheel', dismissOpeningTitle, { capture: true, passive: true });
  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!overlay.hidden) return;
      focusPlace(btn.dataset.target, true);
    });
  });

  const brand = $('.brand');
  if (brand) {
    brand.addEventListener('click', (event) => {
      event.preventDefault();
      if (!overlay.hidden) closePanel();
      focusPlace('home', true);
    });
  }

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.goto;
      if (!PLACES[id]) return;
      closePanel();
      setActiveNav(id);
      focusPlace(id, true);
    });
  });

  detailClose.addEventListener('click', closePanel);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && feedMode && overlay.hidden) {
      setFeedMode(false);
      showToast('已退出投喂模式', 900);
      return;
    }
    if (event.key === 'Escape' && !overlay.hidden) {
      closePanel();
      return;
    }
    if (!overlay.hidden || busy) return;
    if (document.activeElement !== canvas) return;
    const yawStep = 0.12;
    const pitchStep = 0.08;
    if (event.key === 'ArrowLeft') { spin.x = 0; spin.y = 0; world.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, -yawStep)); }
    if (event.key === 'ArrowRight') { spin.x = 0; spin.y = 0; world.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, yawStep)); }
    if (event.key === 'ArrowUp') { spin.x = 0; spin.y = 0; world.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, -pitchStep)); }
    if (event.key === 'ArrowDown') { spin.x = 0; spin.y = 0; world.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, pitchStep)); }
    if (event.key === '+' || event.key === '=') setZoom(zoomFactor * 0.86);
    if (event.key === '-') setZoom(zoomFactor * 1.16);
  });

  $('#zoomOut').addEventListener('click', () => setZoom(zoomFactor * 1.16));
  $('#zoomIn').addEventListener('click', () => setZoom(zoomFactor * 0.86));

  $('#resetView').addEventListener('click', () => {
    if (busy) return;
    spin.x = 0; spin.y = 0;
    zoomFactor = 1;
    targetDist = baseDist;
    autoRotate = false;
    $('#autoRotate').setAttribute('aria-pressed', 'false');
    if (reduceMotion) {
      world.quaternion.copy(initialQuat);
    } else {
      resetAnim = {
        from: world.quaternion.clone(), to: initialQuat.clone(), start: performance.now(), dur: 720,
      };
    }
    showToast('已恢复全景', 1100);
  });

  $('#autoRotate').addEventListener('click', (event) => {
    autoRotate = !autoRotate;
    event.currentTarget.setAttribute('aria-pressed', autoRotate ? 'true' : 'false');
    showToast(autoRotate ? '自动旋转：开' : '自动旋转：关', 900);
  });

  const feedBtn = $('#feedNpc');
  if (feedBtn) {
    feedBtn.addEventListener('click', () => setFeedMode(!feedMode));
  }

  // 「关于我」资料卡上的橙子也能点：转个圈 + 好运 +1
  const orangeAvatarEl = $('#orangeAvatar');
  if (orangeAvatarEl) {
    orangeAvatarEl.addEventListener('click', () => {
      orangeAvatarEl.classList.remove('egg-pop');
      void orangeAvatarEl.offsetWidth;
      orangeAvatarEl.classList.add('egg-pop');
      triggerOrangeEgg(performance.now());
      showToast('橙子转了个圈，好运 +1！', 1800);
    });
    orangeAvatarEl.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        orangeAvatarEl.click();
      }
    });
  }

  window.addEventListener('wheel', (event) => {
    if (!overlay.hidden || busy) return;
    event.preventDefault();
    setZoom(zoomFactor * (1 + event.deltaY * 0.00095));
  }, { passive: false });

  window.addEventListener('resize', resize);
}

function setZoom(next) {
  // 放大和缩小的可用范围都比之前更大：可以贴近看橙子和池塘，也可以拉远看整颗星球
  zoomFactor = clamp(next, 0.5, 1.65);
  targetDist = baseDist * zoomFactor;
}

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  if (!renderer || !camera) return;
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  baseDist = computeBaseDist();
  targetDist = baseDist * zoomFactor;
  currentDist = targetDist;
  camera.position.set(0, 0, currentDist);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  resizeFireworks();
}

function computeBaseDist() {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const aspect = camera.aspect || 1.6;
  const fitFov = aspect >= 1 ? vFov : 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  // 星球扩大到 1.5 倍后，桌面端比之前更大更饱满；手机端仍保持整颗星球完整入画
  const boundRadius = aspect >= 1 ? 10.85 : 10.55;
  return (boundRadius / Math.sin(fitFov / 2)) * 1.02;
}

/* ============================================================
   画布指针交互
   ============================================================ */
function bindSceneEvents() {
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointerleave', () => {
    if (!dragActive) {
      setHoverPlace(null);
      updateHoverNpcs(null);
    }
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
}

function onPointerDown(event) {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  if (!overlay.hidden || busy) return;
  if (resetAnim) resetAnim = null;
  try { canvas.setPointerCapture(event.pointerId); } catch (err) { /* noop */ }
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (activePointers.size === 1) {
    dragActive = true;
    gesture = {
      pointerId: event.pointerId,
      startX: event.clientX, startY: event.clientY,
      lastX: event.clientX, lastY: event.clientY,
      lastDx: 0, lastDy: 0, moved: 0,
      pendingX: 0, pendingY: 0,
      hadPinch: false, pinchDist: 0, pinchZoom: 1,
    };
    spin.x = 0; spin.y = 0;
    canvas.classList.add('dragging');
    setHoverPlace(null);
    updateHoverNpcs(null);
  } else if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    gesture.hadPinch = true;
    gesture.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    gesture.pinchZoom = zoomFactor;
    dragActive = false;
    canvas.classList.remove('dragging');
  }
}

function onPointerMove(event) {
  if (!activePointers.has(event.pointerId)) {
    if (!dragActive && overlay.hidden && !busy) updateHover(event.clientX, event.clientY);
    return;
  }
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (activePointers.size >= 2) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (gesture.hadPinch && gesture.pinchDist > 0 && dist > 0) {
      setZoom(gesture.pinchZoom * (gesture.pinchDist / dist));
    }
    return;
  }

  if (!dragActive || event.pointerId !== gesture.pointerId) return;
  const dx = event.clientX - gesture.lastX;
  const dy = event.clientY - gesture.lastY;
  gesture.lastX = event.clientX;
  gesture.lastY = event.clientY;
  gesture.lastDx = dx;
  gesture.lastDy = dy;
  gesture.moved += Math.hypot(dx, dy);
  if (gesture.moved > 3) {
    gesture.pendingX += dx;
    gesture.pendingY += dy;
  }
}

function onPointerUp(event) {
  if (!activePointers.has(event.pointerId)) return;
  activePointers.delete(event.pointerId);
  try { canvas.releasePointerCapture(event.pointerId); } catch (err) { /* noop */ }

  if (activePointers.size === 0) {
    const wasDrag = dragActive;
    const hadPinch = gesture.hadPinch;
    const moved = gesture.moved;
    const dx = gesture.lastDx;
    const dy = gesture.lastDy;
    dragActive = false;
    gesture.hadPinch = false;
    gesture.pinchDist = 0;
    canvas.classList.remove('dragging');

    if (wasDrag && !hadPinch) {
      if (moved < 6) {
        gesture.pendingX = 0; gesture.pendingY = 0;
        handleSceneClick(event.clientX, event.clientY);
      } else {
        // 松开时把这一帧还没转完的拖动量补齐，避免出现拖完还回弹一下的感觉
        if (gesture.pendingX || gesture.pendingY) {
          applyDragDelta(gesture.pendingX, gesture.pendingY);
          gesture.pendingX = 0; gesture.pendingY = 0;
        }
        spin.y = clamp(dx * 0.0055 * 0.85, -0.12, 0.12);
        spin.x = clamp(dy * 0.0038 * 0.85, -0.08, 0.08);
        if (Math.abs(dx) + Math.abs(dy) < 1) { spin.x = 0; spin.y = 0; }
      }
    } else {
      gesture.pendingX = 0; gesture.pendingY = 0;
    }
  }
}

function applyDragDelta(dx, dy) {
  const yaw = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, dx * 0.0055);
  const pitch = new THREE.Quaternion().setFromAxisAngle(X_AXIS, dy * 0.0038);
  yaw.multiply(pitch);
  world.quaternion.premultiply(yaw).normalize();
}

function updateRayFromEvent(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
}

function findInteractiveHit(clientX, clientY) {
  world.updateMatrixWorld();
  camera.updateMatrixWorld();
  updateRayFromEvent(clientX, clientY);
  const groundHits = raycaster.intersectObject(planetMesh, false);
  const groundDist = groundHits.length ? groundHits[0].distance : Infinity;
  const candidates = [];

  raycaster.intersectObjects(pickables, false).forEach((hit) => {
    const id = hit.object.userData.placeId;
    if (!id || hit.distance > groundDist + 0.45) return;
    const place = PLACES[id];
    const n = place.normal.clone().applyQuaternion(world.quaternion);
    if (n.z < 0.04) return;
    candidates.push({ type: 'place', id, distance: hit.distance });
  });
  raycaster.intersectObjects(npcPickables, false).forEach((hit) => {
    const id = hit.object.userData.npcId;
    if (!id || hit.distance > groundDist + 0.6) return;
    candidates.push({ type: 'npc', id, distance: hit.distance });
  });
  candidates.sort((a, b) => a.distance - b.distance);
  return { hit: candidates[0] || null, ground: groundHits[0] || null };
}

function handleSceneClick(clientX, clientY) {
  if (busy || !overlay.hidden) return;
  const result = findInteractiveHit(clientX, clientY);
  const now = performance.now();
  if (result.hit) {
    if (result.hit.type === 'place') {
      focusPlace(result.hit.id, true);
    } else if (result.hit.type === 'npc') {
      if (result.hit.id === 'guide') {
        if (feedMode) showToast('向导小星靠星光充电，不用投喂啦～', 1600);
        else interactGuide(now);
      } else if (npcById[result.hit.id]) interactNPC(npcById[result.hit.id], now);
    }
    return;
  }
  if (result.ground) {
    startWalkTo(result.ground.point);
  }
}

function updateHover(clientX, clientY) {
  if (busy || !overlay.hidden) return;
  const result = findInteractiveHit(clientX, clientY);
  if (result.hit && result.hit.type === 'place') {
    updateHoverNpcs(null);
    setHoverPlace(result.hit.id);
  } else if (result.hit && result.hit.type === 'npc') {
    setHoverPlace(null);
    if (result.hit.id === 'guide') updateHoverNpcs({ id: 'guide' });
    else updateHoverNpcs(npcById[result.hit.id] || null);
  } else {
    setHoverPlace(null);
    updateHoverNpcs(null);
  }
}

function startWalkTo(worldPoint) {
  if (!guide) return;
  const localPoint = world.worldToLocal(worldPoint.clone()).normalize();
  const from = guideDir.clone();
  const to = localPoint;
  if (from.distanceTo(to) < 0.02) return;
  const qFull = new THREE.Quaternion().setFromUnitVectors(from, to);
  walk = {
    from, to, qFull,
    start: performance.now(),
    dur: reduceMotion ? 120 : randRange(820, 1050),
  };
  canvas.dataset.guide = 'walking';
}

/* ============================================================
   动画循环
   ============================================================ */
function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);

  // 弹层打开时暂停场景模拟与渲染，节省电量
  if (!overlay.hidden) {
    if (fx.ctx) fx.ctx.clearRect(0, 0, fx.w, fx.h);
    return;
  }

  // 翻转星球到目标地标
  if (flip) {
    const t = Math.min(1, (now - flip.start) / flip.dur);
    const e = easeInOutCubic(t);
    world.quaternion.slerpQuaternions(flip.from, flip.to, e).normalize();
    if (t >= 1) {
      world.quaternion.copy(flip.to).normalize();
      const finished = flip;
      flip = null;
      busy = false;
      if (finished.open) openPanel(finished.id);
    }
  } else if (resetAnim) {
    const t = Math.min(1, (now - resetAnim.start) / resetAnim.dur);
    const e = easeOutCubic(t);
    world.quaternion.slerpQuaternions(resetAnim.from, resetAnim.to, e).normalize();
    if (t >= 1) {
      world.quaternion.copy(resetAnim.to).normalize();
      resetAnim = null;
    }
  } else if (!busy) {
    if (dragActive) {
      // 拖动增量在帧里平滑消费：鼠标/触摸事件再碎也不会一卡一卡的
      if (activePointers.size === 1 && (gesture.pendingX || gesture.pendingY)) {
        const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 42);
        const sx = gesture.pendingX * k;
        const sy = gesture.pendingY * k;
        applyDragDelta(sx, sy);
        gesture.pendingX -= sx;
        gesture.pendingY -= sy;
        if (Math.abs(gesture.pendingX) < 0.02) gesture.pendingX = 0;
        if (Math.abs(gesture.pendingY) < 0.02) gesture.pendingY = 0;
      }
      spin.x = 0; spin.y = 0;
    } else {
      if (Math.abs(spin.x) > 0.0001 || Math.abs(spin.y) > 0.0001) {
        const q = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, spin.y)
          .multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, spin.x));
        world.quaternion.premultiply(q).normalize();
        const decay = Math.pow(0.93, dt * 60);
        spin.x *= decay;
        spin.y *= decay;
        if (Math.abs(spin.x) < 0.00012) spin.x = 0;
        if (Math.abs(spin.y) < 0.00012) spin.y = 0;
      } else if (autoRotate) {
        world.rotateOnWorldAxis(Y_AXIS, 0.12 * dt);
      }
    }
  }

  // 相机平滑
  currentDist += (targetDist - currentDist) * (1 - Math.exp(-dt * 8));
  camera.position.set(0, 0, currentDist);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();

  // 场景动态
  updateGuide(now, dt);
  updateNPCList(now, dt);
  updateBursts(now, dt);
  updateAmbient(now, dt);

  world.updateMatrixWorld();
  updateOrangeBillboard(now);
  updatePins();
  updateBubbles(now);
  // 阴影贴图每 3 帧刷新一次，减少一半以上的阴影绘制开销
  shadowTick++;
  if (shadowTick % 3 === 0) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  updateFireworks(now, Math.min(rawDt, 0.12), true);

  if (!firstFrameRendered) {
    firstFrameRendered = true;
    requestAnimationFrame(() => {
      if (loadingEl) loadingEl.classList.add('done');
      setTimeout(() => { if (loadingEl && loadingEl.parentNode) loadingEl.parentNode.removeChild(loadingEl); }, 500);
      clearTimeout(openingTitleTimer);
      if (!openingTitleHold) {
        openingTitleTimer = setTimeout(dismissOpeningTitle, reduceMotion ? 1200 : 2800);
      }
    });
  }
}

boot().catch((err) => {
  console.error('Planet boot failed:', err);
  if (loadingEl) {
    loadingEl.innerHTML = '<div class="loader"><p>小星球加载失败，请刷新页面重试</p></div>';
  }
});
