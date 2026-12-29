import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

// 1. Procedural Pixel Texture Generator
function createBlockTexture(baseColor, noiseColors, isLeaves = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 16, 16);

  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() < 0.45) {
        ctx.fillStyle = noiseColors[Math.floor(Math.random() * noiseColors.length)];
        ctx.fillRect(x, y, 1, 1);
      }
      if (isLeaves && Math.random() < 0.2) {
        ctx.clearRect(x, y, 1, 1);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const materials = {
  dirt: new THREE.MeshLambertMaterial({
    map: createBlockTexture('#6b4423', ['#59371b', '#7d512d', '#4a2c14'])
  }),
  cobble: new THREE.MeshLambertMaterial({
    map: createBlockTexture('#6e6e6e', ['#525252', '#8a8a8a', '#3d3d3d'])
  }),
  stone: new THREE.MeshLambertMaterial({
    map: createBlockTexture('#888888', ['#7a7a7a', '#969696', '#808080'])
  }),
  wood: new THREE.MeshLambertMaterial({
    map: createBlockTexture('#5c3a21', ['#4a2e19', '#6e472b', '#3b2312'])
  }),
  leaves: new THREE.MeshLambertMaterial({
    map: createBlockTexture('#2d6e32', ['#225726', '#3a8740', '#1b471e'], true),
    transparent: true,
    alphaTest: 0.5
  })
};

// 2. Scene, Camera, Renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 20, 60);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 3, 5);

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Lighting
scene.add(new THREE.AmbientLight(0xffffff, 0.7));
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(15, 30, 15);
scene.add(sun);

// 3. World Generation (Flat Stone Floor)
const blockGeo = new THREE.BoxGeometry(1, 1, 1);
const blocks = [];

function addBlock(x, y, z, type) {
  const mesh = new THREE.Mesh(blockGeo, materials[type]);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  blocks.push(mesh);
}

const worldSize = 16; // 32x32 flat stone platform
for (let x = -worldSize; x < worldSize; x++) {
  for (let z = -worldSize; z < worldSize; z++) {
    addBlock(x, 0, z, 'stone');
  }
}

// 4. Controls & Creative Flying
const controls = new PointerLockControls(camera, document.body);
const instructions = document.getElementById('instructions');

instructions.addEventListener('click', () => controls.lock());
controls.addEventListener('lock', () => (instructions.style.display = 'none'));
controls.addEventListener('unlock', () => (instructions.style.display = 'flex'));

const keys = {};
let selectedBlock = 'dirt';
const blockTypes = ['dirt', 'cobble', 'stone', 'wood', 'leaves'];
const slots = document.querySelectorAll('.slot');

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.key >= '1' && e.key <= '5') {
    const idx = parseInt(e.key) - 1;
    selectedBlock = blockTypes[idx];
    slots.forEach((s, i) => s.classList.toggle('active', i === idx));
  }
});
document.addEventListener('keyup', (e) => (keys[e.code] = false));

// 5. Block Breaking & Placing (Raycasting)
const raycaster = new THREE.Raycaster();
raycaster.far = 7;

window.addEventListener('mousedown', (e) => {
  if (!controls.isLocked) return;

  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = raycaster.intersectObjects(blocks);
  if (hits.length === 0) return;

  const hit = hits[0];
  if (e.button === 0) {
    // Left click: Break block
    scene.remove(hit.object);
    blocks.splice(blocks.indexOf(hit.object), 1);
  } else if (e.button === 2) {
    // Right click: Place block adjacent to hit face
    const pos = hit.object.position.clone().add(hit.face.normal);
    addBlock(pos.x, pos.y, pos.z, selectedBlock);
  }
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

// 6. Game Loop
let prevTime = performance.now();
function animate() {
  requestAnimationFrame(animate);

  const time = performance.now();
  const delta = (time - prevTime) / 1000;
  prevTime = time;

  if (controls.isLocked) {
    const speed = 8 * delta;
    if (keys['KeyW']) controls.moveForward(speed);
    if (keys['KeyS']) controls.moveForward(-speed);
    if (keys['KeyA']) controls.moveRight(-speed);
    if (keys['KeyD']) controls.moveRight(speed);
    if (keys['Space']) camera.position.y += speed;
    if (keys['ShiftLeft'] || keys['ShiftRight']) camera.position.y -= speed;
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
