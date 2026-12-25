import * as THREE from 'three';

const canvas = document.getElementById('brandCoreCanvas');
const trigger = document.getElementById('brandCore');
const label = document.getElementById('brandCoreState');
if (!canvas || !trigger) {
  // The main interface remains fully usable if WebGL is unavailable.
} else {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (error) {
    console.warn('SKIN LAB core renderer unavailable:', error);
  }
  if (renderer) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
    camera.position.set(0, 0, 4.5);
    scene.add(new THREE.HemisphereLight(0xd7f5ff, 0x101827, 1.8));

    const key = new THREE.DirectionalLight(0xf4fbff, 3.2);
    key.position.set(2.5, 3.5, 4);
    scene.add(key);
    const rim = new THREE.PointLight(0x35dfff, 5.2, 9);
    rim.position.set(-2.2, 0.4, -1.5);
    const front = new THREE.PointLight(0x8beeff, 2.8, 7);
    front.position.set(0.1, 0.4, 3.2);
    scene.add(front);
    scene.add(rim);
    const warm = new THREE.PointLight(0x8c9dff, 1.8, 7);
    warm.position.set(1.6, -2, 1.4);
    scene.add(warm);

    const orb = new THREE.Group();
    scene.add(orb);
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0x3d91b5, metalness: 0.62, roughness: 0.22,
      emissive: 0x062d40, emissiveIntensity: 0.72,
      clearcoat: 1, clearcoatRoughness: 0.1
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x0b1c2a, metalness: 0.92, roughness: 0.24
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x76edff, metalness: 0.65, roughness: 0.16,
      emissive: 0x087d9a, emissiveIntensity: 1.35
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x9deeff, metalness: 0.35, roughness: 0.08,
      transparent: true, opacity: 0.22, clearcoat: 1
    });

    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.78, 64, 48), shellMat);
    orb.add(outer);
    const innerShell = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 36), darkMat);
    innerShell.scale.setScalar(0.98);
    orb.add(innerShell);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.69, 48, 36), glassMat);
    orb.add(glass);
    const nucleus = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 2), glowMat);
    orb.add(nucleus);

    const rings = [];
    const ringSpecs = [
      { radius: 0.98, tube: 0.018, color: 0x75eaff, tilt: [0.85, 0.22, 0.18] },
      { radius: 1.08, tube: 0.009, color: 0xb9f7ff, tilt: [1.32, 0.7, -0.55] },
      { radius: 0.88, tube: 0.012, color: 0x688cff, tilt: [0.2, 1.05, 0.8] }
    ];
    for (const spec of ringSpecs) {
      const material = new THREE.MeshStandardMaterial({
        color: spec.color, metalness: 0.82, roughness: 0.2,
        emissive: spec.color, emissiveIntensity: 0.22
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.radius, spec.tube, 12, 100), material);
      ring.rotation.set(...spec.tilt);
      orb.add(ring);
      rings.push(ring);
    }

    const nodes = [];
    const nodeGeo = new THREE.SphereGeometry(0.045, 20, 16);
    for (let i = 0; i < 4; i++) {
      const node = new THREE.Mesh(nodeGeo, i % 2 ? glowMat : shellMat);
      const a = i * Math.PI * 0.5 + 0.4;
      node.position.set(Math.cos(a) * 1.08, Math.sin(a) * 0.5, Math.sin(a) * 0.7);
      orb.add(node);
      nodes.push(node);
    }

    const states = [
      { ring: [0.85, 1.32, 0.2], spin: 0.0035, scale: 1 },
      { ring: [1.18, 0.42, 0.82], spin: -0.005, scale: 1.035 },
      { ring: [0.35, 1.62, 1.2], spin: 0.007, scale: 0.97 }
    ];
    let state = 0;
    let hovered = false;
    const pointer = new THREE.Vector2();
    const clock = new THREE.Clock();
    trigger.addEventListener('click', () => { state = (state + 1) % states.length; if (label) label.textContent = 'CORE / 0' + (state + 1); });
    trigger.addEventListener('pointermove', event => {
      const rect = trigger.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width - 0.5) * 2,
        ((event.clientY - rect.top) / rect.height - 0.5) * 2);
    });
    trigger.addEventListener('pointerenter', () => { hovered = true; });
    trigger.addEventListener('pointerleave', () => { hovered = false; pointer.set(0, 0); });

    function resize() {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(trigger);
    else window.addEventListener('resize', resize);
    resize();

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    function tick() {
      requestAnimationFrame(tick);
      const t = clock.getElapsedTime();
      const config = states[state];
      if (!reducedMotion) {
        orb.rotation.y += config.spin;
        orb.rotation.x += (pointer.y * 0.13 - orb.rotation.x) * 0.035;
        orb.rotation.z += (-pointer.x * 0.13 - orb.rotation.z) * 0.035;
        orb.position.y = Math.sin(t * 0.8) * 0.025;
        const scale = config.scale * (hovered ? 1.025 : 1);
        orb.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.045);
        rings.forEach((ring, i) => {
          ring.rotation.x += (config.ring[i] * 0.002 - ring.rotation.x * 0.002) * 0.08;
          ring.rotation.y += (i % 2 ? -1 : 1) * 0.0025;
        });
        nucleus.rotation.x += 0.006;
        nucleus.rotation.y -= 0.004;
        glass.rotation.y -= 0.0015;
        nodes.forEach((node, i) => {
          node.position.y += Math.sin(t * 1.4 + i * 1.6) * 0.0007;
        });
      }
      renderer.render(scene, camera);
    }
    tick();
  }
}
