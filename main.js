import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.158/build/three.module.js";

/* ---------- SCENE ---------- */
const scene = new THREE.Scene();

/* ---------- CAMERA ---------- */
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.z = 6;

/* ---------- RENDERER ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

/* ---------- PARTICLES (GPU) ---------- */
const COUNT = 100000;
const positions = new Float32Array(COUNT * 3);
const randoms = new Float32Array(COUNT);

for (let i = 0; i < COUNT; i++) {
  const i3 = i * 3;
  positions[i3] = (Math.random() - 0.5) * 6;
  positions[i3 + 1] = (Math.random() - 0.5) * 6;
  positions[i3 + 2] = (Math.random() - 0.5) * 6;
  randoms[i] = Math.random();
}

const geometry = new THREE.BufferGeometry();
geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
geometry.setAttribute("aRandom", new THREE.BufferAttribute(randoms, 1));

/* ---------- SHADERS ---------- */
const material = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xffffff) },
    uScale: { value: 1 }
  },
  vertexShader: `
    uniform float uTime;
    uniform float uScale;
    attribute float aRandom;
    varying float vRandom;

    void main() {
      vRandom = aRandom;

      vec3 pos = position;
      float wave = sin(uTime + aRandom * 10.0) * 0.3;
      pos += normalize(pos) * wave * uScale;

      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = 2.0;
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    varying float vRandom;

    void main() {
      float d = distance(gl_PointCoord, vec2(0.5));
      if (d > 0.5) discard;
      gl_FragColor = vec4(uColor, 1.0 - d * 2.0);
    }
  `,
  transparent: true,
  blending: THREE.AdditiveBlending
});

const particles = new THREE.Points(geometry, material);
scene.add(particles);

/* ---------- TOUCH CONTROLS ---------- */
let rotationX = 0;
let rotationY = 0;
let scaleFactor = 1;
let lastX = 0;
let lastY = 0;
let startDist = null;

window.addEventListener("touchstart", (e) => {
  if (e.touches.length === 1) {
    lastX = e.touches[0].clientX;
    lastY = e.touches[0].clientY;
  }
  if (e.touches.length === 2) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    startDist = Math.sqrt(dx * dx + dy * dy);
  }
});

window.addEventListener("touchmove", (e) => {
  e.preventDefault();

  if (e.touches.length === 1) {
    const dx = e.touches[0].clientX - lastX;
    const dy = e.touches[0].clientY - lastY;
    rotationY += dx * 0.005;
    rotationX += dy * 0.005;
    lastX = e.touches[0].clientX;
    lastY = e.touches[0].clientY;
  }

  if (e.touches.length === 2 && startDist) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    scaleFactor = THREE.MathUtils.clamp(dist / startDist, 0.5, 3);
  }
}, { passive: false });

window.addEventListener("touchend", () => {
  startDist = null;
});

// Tap → change color
window.addEventListener("click", () => {
  material.uniforms.uColor.value.setHSL(Math.random(), 1, 0.6);
});

/* ---------- ANIMATE ---------- */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  material.uniforms.uTime.value = clock.getElapsedTime();
  material.uniforms.uScale.value = scaleFactor;

  particles.rotation.x = rotationX;
  particles.rotation.y = rotationY;

  renderer.render(scene, camera);
}
animate();

/* ---------- RESIZE ---------- */
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});