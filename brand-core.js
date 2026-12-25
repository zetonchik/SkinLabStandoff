import * as THREE from 'three';

const canvas = document.getElementById('brandCoreCanvas');
const trigger = document.getElementById('brandCore');
const label = document.getElementById('brandCoreState');
if (canvas && trigger) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(96, 96, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
  camera.position.set(0, 0, 4.3);

  scene.add(new THREE.HemisphereLight(0xb9eaff, 0x111923, 1.6));
  const key = new THREE.DirectionalLight(0xe5f7ff, 2.2);
  key.position.set(2.5, 3, 4);
  scene.add(key);
  const rim = new THREE.PointLight(0x48dfff, 2.8, 8);
  rim.position.set(-2, 0.5, -1.5);
  scene.add(rim);

  const core = new THREE.Group();
  scene.add(core);
  const metal = new THREE.MeshStandardMaterial({ color: 0x71899a, metalness: 0.88, roughness: 0.28 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x182b3a, metalness: 0.82, roughness: 0.34 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x50dff5, metalness: 0.72, roughness: 0.22, emissive: 0x0a5268, emissiveIntensity: 0.55 });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 1), metal);
  core.add(body);
  const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), darkMetal);
  core.add(inner);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.025, 8, 48), cyan);
  ring.rotation.set(0.8, 0.35, 0.2);
  core.add(ring);

  const fins = [];
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.12), i === 1 ? cyan : darkMetal);
    fin.geometry.translate(0, 0.42, 0);
    core.add(fin);
    fins.push(fin);
  }
  const states = [
    [{a:0.34,r:0.25,s:0.78},{a:2.44,r:0.25,s:0.78},{a:4.53,r:0.25,s:0.78}],
    [{a:0.05,r:0.52,s:1.12},{a:2.14,r:0.52,s:1.12},{a:4.24,r:0.52,s:1.12}],
    [{a:0.8,r:0.4,s:0.94},{a:2.9,r:0.4,s:0.94},{a:5.0,r:0.4,s:0.94}]
  ];
  let state = 0, targetState = 0, hovered = false;
  const pointer = new THREE.Vector2();
  const clock = new THREE.Clock();
  trigger.addEventListener('click', () => {
    targetState = (targetState + 1) % states.length;
    if (label) label.textContent = 'CORE / 0' + (targetState + 1);
  });
  trigger.addEventListener('pointermove', e => {
    const r = trigger.getBoundingClientRect();
    pointer.set(((e.clientX-r.left)/r.width-.5)*2, ((e.clientY-r.top)/r.height-.5)*2);
  });
  trigger.addEventListener('pointerenter', () => { hovered = true; });
  trigger.addEventListener('pointerleave', () => { hovered = false; pointer.set(0,0); });

  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  function tick() {
    requestAnimationFrame(tick);
    const t = clock.getElapsedTime();
    core.rotation.y += 0.0045;
    core.rotation.x += (pointer.y * 0.12 - core.rotation.x) * 0.035;
    core.rotation.z += (-pointer.x * 0.10 - core.rotation.z) * 0.035;
    core.position.y = Math.sin(t * 0.8) * 0.035;
    const target = states[targetState];
    fins.forEach((fin, i) => {
      const p = target[i];
      const angle = p.a + t * 0.05;
      const wanted = new THREE.Vector3(Math.cos(angle)*p.r, Math.sin(angle)*p.r, 0);
      fin.position.lerp(wanted, 0.075);
      fin.rotation.z += (angle - fin.rotation.z) * 0.075;
      const sc = p.s * (hovered ? 1.035 : 1);
      fin.scale.lerp(new THREE.Vector3(1, sc, 1), 0.075);
    });
    body.rotation.y = Math.sin(t * 0.45) * 0.12;
    inner.rotation.x += 0.003;
    ring.rotation.y += 0.006;
    renderer.render(scene, camera);
  }
  tick();
}
