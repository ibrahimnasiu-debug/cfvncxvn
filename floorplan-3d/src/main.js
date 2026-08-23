import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import {
  ROOMS, PERIMETER_SEGMENTS, TYPE_STYLE, LIFT_CORE, STAIR_CORE,
  WALL_HEIGHT, WALL_THICK, PARAPET_HEIGHT, PARAPET_THICK, SLAB_THICK, BUILDING,
} from './data.js';

const CENTER_X = (BUILDING.x0 + BUILDING.x1) / 2;
const CENTER_Y = (BUILDING.y0 + BUILDING.y1) / 2;

// Convert plan (x, y-depth) -> world (x, z) centred on the building.
const toWorldX = (x) => x - CENTER_X;
const toWorldZ = (y) => y - CENTER_Y;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfd9ec);
scene.fog = new THREE.Fog(0xbfd9ec, 30, 90);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(14, 16, 20);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('app').appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0px';
labelRenderer.domElement.style.pointerEvents = 'none';
document.getElementById('app').appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, labelRenderer.domElement);
controls.target.set(0, 1, 0);
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 4;
controls.maxDistance = 60;
controls.update();

// ---------- lighting ----------
scene.add(new THREE.HemisphereLight(0xffffff, 0x8d8d75, 0.9));
const sun = new THREE.DirectionalLight(0xfff3dd, 1.4);
sun.position.set(20, 30, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -18;
sun.shadow.camera.right = 18;
sun.shadow.camera.top = 14;
sun.shadow.camera.bottom = -14;
sun.shadow.camera.far = 70;
scene.add(sun);

// ---------- ground ----------
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0x7fa06b }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.15;
ground.receiveShadow = true;
scene.add(ground);

// ---------- groups so we can toggle floors 2/3/roof-ish views ----------
const buildingGroup = new THREE.Group();
scene.add(buildingGroup);
const wallsGroup = new THREE.Group();
const furnitureGroup = new THREE.Group();
const labelsGroup = new THREE.Group();
buildingGroup.add(wallsGroup, furnitureGroup, labelsGroup);

// ---------- materials ----------
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xbfe3f0, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0,
});
const railMat = new THREE.MeshStandardMaterial({ color: 0x333333 });
const slabMat = new THREE.MeshStandardMaterial({ color: 0xcfcfc7 });

function wallMaterial(hex) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9 });
}

// ---------- helpers ----------
function rectCenterSize(r) {
  return {
    cx: toWorldX((r.x0 + r.x1) / 2),
    cz: toWorldZ((r.y0 + r.y1) / 2),
    sx: r.x1 - r.x0,
    sz: r.y1 - r.y0,
  };
}

function addBox({ cx, cy, cz, sx, sy, sz, material, castShadow = true, receiveShadow = true }) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(cx, cy, cz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  wallsGroup.add(mesh);
  return mesh;
}

// Axis-aligned wall segment between two plan points (either same x or same y).
function addWallSegment(x0, y0, x1, y1, height, thickness, material, baseY = 0) {
  const isVertical = Math.abs(x1 - x0) < 1e-6; // runs north-south (plan y varies)
  const length = isVertical ? Math.abs(y1 - y0) : Math.abs(x1 - x0);
  if (length < 1e-3) return;
  const cx = toWorldX((x0 + x1) / 2);
  const cz = toWorldZ((y0 + y1) / 2);
  addBox({
    cx, cy: baseY + height / 2, cz,
    sx: isVertical ? thickness : length,
    sy: height,
    sz: isVertical ? length : thickness,
    material,
  });
}

function addRoomWalls(room, skipSides = []) {
  const style = TYPE_STYLE[room.type];
  const mat = wallMaterial(style.wall);
  const { x0, y0, x1, y1 } = room;
  if (!skipSides.includes('N')) addWallSegment(x0, y0, x1, y0, WALL_HEIGHT, WALL_THICK, mat);
  if (!skipSides.includes('S')) addWallSegment(x0, y1, x1, y1, WALL_HEIGHT, WALL_THICK, mat);
  if (!skipSides.includes('W')) addWallSegment(x0, y0, x0, y1, WALL_HEIGHT, WALL_THICK, mat);
  if (!skipSides.includes('E')) addWallSegment(x1, y0, x1, y1, WALL_HEIGHT, WALL_THICK, mat);
}

function addParapet(room) {
  const sides = ['N', 'S', 'W', 'E'].filter((s) => s !== room.openSide);
  const { x0, y0, x1, y1 } = room;
  const rail = (a0, b0, a1, b1) => {
    addWallSegment(a0, b0, a1, b1, PARAPET_HEIGHT, PARAPET_THICK, glassMat);
    // top handrail
    const isVertical = Math.abs(a1 - a0) < 1e-6;
    const length = isVertical ? Math.abs(b1 - b0) : Math.abs(a1 - a0);
    addBox({
      cx: toWorldX((a0 + a1) / 2),
      cy: PARAPET_HEIGHT + 0.02,
      cz: toWorldZ((b0 + b1) / 2),
      sx: isVertical ? 0.1 : length,
      sy: 0.05,
      sz: isVertical ? length : 0.1,
      material: railMat,
    });
  };
  if (sides.includes('N')) rail(x0, y0, x1, y0);
  if (sides.includes('S')) rail(x0, y1, x1, y1);
  if (sides.includes('W')) rail(x0, y0, x0, y1);
  if (sides.includes('E')) rail(x1, y0, x1, y1);
}

function addFloorSlab(room) {
  const style = TYPE_STYLE[room.type];
  const { cx, cz, sx, sz } = rectCenterSize(room);
  addBox({
    cx, cy: -SLAB_THICK / 2, cz, sx, sy: SLAB_THICK, sz,
    material: new THREE.MeshStandardMaterial({ color: style.floor, roughness: 0.85 }),
  });
}

function addLabel(room) {
  const div = document.createElement('div');
  div.className = 'room-label';
  div.innerHTML = `<strong>${room.name}</strong>${room.area ? `<br>${room.area}` : ''}`;
  const label = new CSS2DObject(div);
  const { cx, cz } = rectCenterSize(room);
  label.position.set(cx, 2.6, cz);
  labelsGroup.add(label);
}

// ---------- furniture ----------
function furnitureMat(hex) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.7 });
}
const woodMat = furnitureMat(0x8a5a3b);
const fabricMat = furnitureMat(0x5c7ea3);
const whiteMat = furnitureMat(0xffffff);
const counterMat = furnitureMat(0x555f66);

function local(room, u, v) {
  // u, v in [0,1] within the room footprint
  return {
    x: room.x0 + u * (room.x1 - room.x0),
    y: room.y0 + v * (room.y1 - room.y0),
  };
}

function placeFurniture(room) {
  const kind = room.furniture;
  if (!kind) return;
  const put = (u, v, sx, sy, sz, mat, ry = 0) => {
    const p = local(room, u, v);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    mesh.position.set(toWorldX(p.x), sy / 2, toWorldZ(p.y));
    mesh.rotation.y = ry;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    furnitureGroup.add(mesh);
  };

  if (kind === 'bed') {
    put(0.28, 0.32, 1.6, 0.5, 2.0, woodMat);
    put(0.28, 0.15, 1.5, 0.15, 0.5, whiteMat);
  } else if (kind === 'toilet') {
    put(0.2, 0.15, 0.4, 0.75, 0.4, whiteMat);
    put(0.75, 0.2, 0.6, 0.5, 0.5, whiteMat);
  } else if (kind === 'core') {
    // handled separately (lift + stairs)
  } else if (kind === 'kitchen') {
    put(0.5, 0.08, 3.4, 0.9, 0.6, counterMat);
    put(0.15, 0.7, 1.0, 0.75, 0.7, woodMat); // study desk
  } else if (kind === 'living') {
    put(0.25, 0.5, 2.2, 0.45, 0.9, fabricMat); // sofa
    put(0.5, 0.5, 1.3, 0.35, 0.7, woodMat); // coffee table
    put(0.78, 0.25, 1.8, 0.75, 1.0, woodMat); // dining table
  } else if (kind === 'laundry') {
    put(0.3, 0.2, 0.6, 0.85, 0.6, whiteMat);
    put(0.7, 0.2, 0.6, 0.85, 0.6, whiteMat);
  }
}

function buildLiftAndStairs() {
  const liftMat = furnitureMat(0x9aa0a6);
  const { x0, y0, x1, y1 } = LIFT_CORE;
  addBox({
    cx: toWorldX((x0 + x1) / 2), cy: WALL_HEIGHT / 2, cz: toWorldZ((y0 + y1) / 2),
    sx: x1 - x0, sy: WALL_HEIGHT, sz: y1 - y0, material: liftMat,
  });
  const doorMat = furnitureMat(0x4a4f57);
  addBox({
    cx: toWorldX((x0 + x1) / 2), cy: 1.05, cz: toWorldZ(y1) + 0.03,
    sx: (x1 - x0) * 0.7, sy: 2.1, sz: 0.04, material: doorMat,
  });

  const { x0: sx0, y0: sy0, x1: sx1, y1: sy1, steps } = STAIR_CORE;
  const stepDepth = (sy1 - sy0) / steps;
  const stepHeight = WALL_HEIGHT / steps;
  const stepMat = furnitureMat(0xb0aca2);
  for (let i = 0; i < steps; i++) {
    const y0i = sy0 + i * stepDepth;
    addBox({
      cx: toWorldX((sx0 + sx1) / 2),
      cy: stepHeight * (i + 0.5),
      cz: toWorldZ(y0i + stepDepth / 2),
      sx: sx1 - sx0, sy: stepHeight, sz: stepDepth,
      material: stepMat,
    });
  }
}

// ---------- build ----------
function build() {
  for (const room of ROOMS) {
    addFloorSlab(room);
    if (room.wallMode === 'full') addRoomWalls(room);
    else if (room.wallMode === 'balcony') addParapet(room);
    placeFurniture(room);
    addLabel(room);
  }
  buildLiftAndStairs();

  const extMat = wallMaterial(0xf5f0e6);
  for (const seg of PERIMETER_SEGMENTS) {
    addWallSegment(seg.x0, seg.y0, seg.x1, seg.y1, WALL_HEIGHT, WALL_THICK * 1.4, extMat);
  }

  // overall slab under the whole footprint (ties the floor together visually)
  const { cx, cz, sx, sz } = rectCenterSize(BUILDING);
  addBox({
    cx, cy: -SLAB_THICK - 0.05, cz, sx: sx + 0.4, sy: 0.1, sz: sz + 0.4,
    material: slabMat, receiveShadow: true,
  });
}
build();

// ---------- roof ----------
let roofOn = true;
const roofMat = new THREE.MeshStandardMaterial({ color: 0x6b4a3a, roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
const { cx: rcx, cz: rcz, sx: rsx, sz: rsz } = rectCenterSize(BUILDING);
const roof = new THREE.Mesh(new THREE.BoxGeometry(rsx + 0.6, 0.18, rsz + 0.6), roofMat);
roof.position.set(rcx, WALL_HEIGHT + 0.1, rcz);
roof.castShadow = true;
buildingGroup.add(roof);

// ---------- UI ----------
const roofBtn = document.getElementById('toggle-roof');
roofBtn.addEventListener('click', () => {
  roofOn = !roofOn;
  roof.visible = roofOn;
  roofBtn.textContent = roofOn ? 'Hide Roof' : 'Show Roof';
});

const labelsBtn = document.getElementById('toggle-labels');
let labelsOn = true;
labelsBtn.addEventListener('click', () => {
  labelsOn = !labelsOn;
  labelsGroup.visible = labelsOn;
  labelsBtn.textContent = labelsOn ? 'Hide Labels' : 'Show Labels';
});

const views = {
  iso: () => { camera.position.set(14, 16, 20); controls.target.set(0, 1, 0); },
  top: () => { camera.position.set(0.01, 26, 0.01); controls.target.set(0, 0, 0); },
  front: () => { camera.position.set(0, 4, 22); controls.target.set(0, 2, 0); },
};
document.getElementById('view-iso').addEventListener('click', views.iso);
document.getElementById('view-top').addEventListener('click', views.top);
document.getElementById('view-front').addEventListener('click', views.front);

// ---------- resize ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- loop ----------
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}
animate();
