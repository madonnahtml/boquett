import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'https://unpkg.com/three@0.160.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://unpkg.com/three@0.160.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://unpkg.com/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { FontLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'https://unpkg.com/three@0.160.0/examples/jsm/geometries/TextGeometry.js';

// Scene
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
let CAMERA_Y = -1.2;
let LOOK_AT_Y = 1.0;
camera.position.set(0, CAMERA_Y - 0.5, 6.5);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

// Postprocessing (REDUCED BLOOM)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.05,   // was 0.35 — this removes the blinding aura
  0.3,
  0.9
));

// Lighting
scene.add(new THREE.AmbientLight(0xffffff, 0.75)); // slightly brighter ambient

const spot = new THREE.SpotLight(0xffffff, 2.8, 12, Math.PI / 5, 0.3);
spot.position.set(0, 3, 2);
spot.target.position.set(0, 0.5, 0);
scene.add(spot);
scene.add(spot.target);

scene.add(new THREE.DirectionalLight(0xff6688, 1.4).position.set(-2, 1, -1));

// Soft white fill light to brighten bouquet (NEW)
const bouquetFill = new THREE.PointLight(0xffffff, 1.2, 6);
bouquetFill.position.set(0, 0.6, 0.6);
scene.add(bouquetFill);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableRotate = true;
controls.enableZoom = false;
controls.enablePan = false;
controls.minPolarAngle = Math.PI * 0.35;
controls.maxPolarAngle = Math.PI * 0.60;
controls.enableDamping = true;

// Clock
const clock = new THREE.Clock();
let mixer;
let modelGroup = new THREE.Group();
scene.add(modelGroup);

// Sky
const skyGeo = new THREE.SphereGeometry(30, 64, 64);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: {
    time: { value: 0 },
    color1: { value: new THREE.Color("#ffb3c6") },
    color2: { value: new THREE.Color("#ffe6f0") }
  },
  vertexShader: `
    varying vec3 vPos;
    void main() {
      vPos = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    varying vec3 vPos;
    uniform float time;
    uniform vec3 color1;
    uniform vec3 color2;

    void main() {
      float h = normalize(vPos).y * 0.5 + 0.5;
      float wave = sin(h * 4.0 + time * 0.3) * 0.05;
      vec3 col = mix(color1, color2, h + wave);
      gl_FragColor = vec4(col, 1.0);
    }
  `
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

// Petals
const petalCount = 120;
const petalGeo = new THREE.BufferGeometry();
const petalPositions = new Float32Array(petalCount * 3);
for (let i = 0; i < petalCount * 3; i++) petalPositions[i] = (Math.random() - 0.5) * 6;
petalGeo.setAttribute("position", new THREE.BufferAttribute(petalPositions, 3));
scene.add(new THREE.Points(petalGeo, new THREE.PointsMaterial({
  color: 0xff99cc,
  size: 0.05,
  transparent: true,
  opacity: 0.7
})));

// Hearts (DIMMED)
const heartCount = 40;
const heartGeo = new THREE.BufferGeometry();
const heartPositions = new Float32Array(heartCount * 3);
for (let i = 0; i < heartCount * 3; i++) heartPositions[i] = (Math.random() - 0.5) * 8;
heartGeo.setAttribute("position", new THREE.BufferAttribute(heartPositions, 3));

const heartTexture = new THREE.TextureLoader().load("heart.png");
const heartMat = new THREE.PointsMaterial({
  size: 0.35, // was 0.45
  map: heartTexture,
  transparent: true,
  alphaTest: 0.1,
  depthWrite: false,
  color: 0xffffff,
  opacity: 0.7 // dimmed
});
const hearts = new THREE.Points(heartGeo, heartMat);
scene.add(hearts);

// Sparkles (DIMMED)
const sparkleCount = 80;
const sparkleGeo = new THREE.BufferGeometry();
const sparklePositions = new Float32Array(sparkleCount * 3);
for (let i = 0; i < sparkleCount * 3; i++) sparklePositions[i] = (Math.random() - 0.5) * 4;
sparkleGeo.setAttribute("position", new THREE.BufferAttribute(sparklePositions, 3));

var sparkleMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.05,
  transparent: true,
  opacity: 0.35 // was 0.8 — this removes sparkle bloom explosion
});
var sparkles = new THREE.Points(sparkleGeo, sparkleMat);
scene.add(sparkles);

// Text
let textMesh;
const fontLoader = new FontLoader();
fontLoader.load("Lucy Said Ok Personal Use_Italic.json", (font) => {
  const textGeo = new TextGeometry("Michalina", {
    font: font,
    size: 1.6,
    height: 0.04,
    curveSegments: 24,
    bevelEnabled: false
  });

  textGeo.computeBoundingBox();
  const width = textGeo.boundingBox.max.x - textGeo.boundingBox.min.x;

  textMesh = new THREE.Mesh(textGeo, new THREE.MeshBasicMaterial({ color: 0xffe6f2 }));
  textMesh.position.set(-width / 2, 0.3, -2.4);
  scene.add(textMesh);

  // Soft circular glow behind text (DIMMED)
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = 256;
  glowCanvas.height = 256;

  const ctx = glowCanvas.getContext("2d");
  const gradient = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);

  gradient.addColorStop(0, "rgba(255, 255, 255, 0.01)"); // was 0.07
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);

  const glowTexture = new THREE.CanvasTexture(glowCanvas);

  const textGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      depthWrite: false
    })
  );

  textGlow.scale.set(1.2, 0.5, 1); // smaller glow
  textGlow.position.set(0, 0.3, -2.65); // pushed back
  scene.add(textGlow);
});

// Fog
scene.fog = new THREE.Fog(0xfff5fa, 10, 26);

// Load Model
const loader = new GLTFLoader();
loader.load('./model/lilliesBouquet.glb', (gltf) => {
  const model = gltf.scene;

  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.sub(center);

  model.position.z = -0.4;

  const size = box.getSize(new THREE.Vector3()).length();
  const scale = (2 / size) * 2.2;
  model.scale.setScalar(scale);

  modelGroup.add(model);

  // Brighten bouquet WITHOUT glow
  model.traverse((child) => {
    if (child.isMesh && child.material) {
      child.material.color.multiplyScalar(1.01); // brighter petals
      child.material.emissiveIntensity = 0;      // no glow
      child.material.needsUpdate = true;
    }
  });

  if (gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(model);
    gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
  }
});

// Intro zoom
let introProgress = 0;
let introDuration = 3.0;
let introDone = false;

// Animate
function animate() {
  requestAnimationFrame(animate);

  const delta = clock.getDelta();
  if (mixer) mixer.update(delta);

  skyMat.uniforms.time.value += 0.01;

  let ease = 1;

  if (!introDone) {
    introProgress += delta;
    const t = Math.min(introProgress / introDuration, 1);
    ease = 1 - Math.pow(1 - t, 3);

    camera.position.z = 6.5 - ease * 4.2;
    camera.position.y = (CAMERA_Y - 0.2) + ease * 0.9;

    if (textMesh) {
      textMesh.material.transparent = true;
      textMesh.material.opacity = ease;
    }

    if (t >= 1) introDone = true;
  }

  heartMat.size = 0.45 + Math.sin(clock.elapsedTime * 3) * 0.05;

  const heartPos = heartGeo.attributes.position;
  for (let i = 0; i < heartPos.count; i++) {
    heartPos.array[i * 3 + 1] += 0.002;
    if (heartPos.array[i * 3 + 1] > 4) heartPos.array[i * 3 + 1] = -4;
  }
  heartPos.needsUpdate = true;

  sparkleMat.opacity = 0.35 + Math.sin(clock.elapsedTime * 4) * 0.15;

  if (introDone) {
    camera.position.x += Math.sin(clock.elapsedTime * 0.2) * 0.002;
    camera.position.y += Math.sin(clock.elapsedTime * 0.15) * 0.002;
  }

  modelGroup.rotation.y += 0.003;

  camera.lookAt(0, LOOK_AT_Y, 0);

  controls.update();
  composer.render();
}

animate();

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});
