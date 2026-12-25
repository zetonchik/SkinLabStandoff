import * as THREE from 'three';

const stage = document.getElementById('stage');
const canvas = document.querySelector('#modelWrap canvas');
if (stage) {
  window.__skinlabGetWeaponScreenPoint = () => {
    const arm = window.__skinlabArm;
    const weapon = arm?.weapon;
    const renderCanvas = document.querySelector('#modelWrap canvas');
    if (!weapon || !renderCanvas) return null;
    arm.rig?.updateMatrixWorld(true);
    arm.camera?.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(weapon);
    const center = bounds.getCenter(new THREE.Vector3()).project(arm.camera);
    const rect = renderCanvas.getBoundingClientRect();
    return { x: rect.left + (center.x * 0.5 + 0.5) * rect.width, y: rect.top + (-center.y * 0.5 + 0.5) * rect.height };
  };
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let lastTap = 0;
  stage.addEventListener('pointerdown', event => {
    if (typeof window.__skinlabIsKnifeFps !== 'function' || !window.__skinlabIsKnifeFps()) return;
    const renderCanvas = document.querySelector('#modelWrap canvas');
    const weapon = window.__skinlabArm?.weapon;
    if (!renderCanvas || !weapon || !renderCanvas.contains(event.target)) return;
    const rect = renderCanvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, window.__skinlabArm.camera);
    window.__skinlabArm.rig?.updateMatrixWorld(true);
    const hits = raycaster.intersectObject(weapon, true);
    if (!hits.length) return;
    const now = performance.now();
    if (now - lastTap < 450) return;
    lastTap = now;
    event.preventDefault();
    window.__skinlabPlayInspect?.();
  }, { passive: false });
}
