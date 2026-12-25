import * as THREE from 'three';

const stage = document.getElementById('stage');
const canvas = document.querySelector('#modelWrap canvas');
if (stage) {
  const screenRaycaster = new THREE.Raycaster();
  const screenPointer = new THREE.Vector2();
  window.__skinlabGetWeaponScreenPoint = () => {
    const arm = window.__skinlabArm;
    const weapon = arm?.weapon;
    const renderCanvas = document.querySelector('#modelWrap canvas');
    if (!weapon || !renderCanvas) return null;
    arm.rig?.updateMatrixWorld(true);
    arm.camera?.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(weapon);
    const corners = [];
    for (const x of [bounds.min.x,bounds.max.x])
      for (const y of [bounds.min.y,bounds.max.y])
        for (const z of [bounds.min.z,bounds.max.z])
          corners.push(new THREE.Vector3(x,y,z).project(arm.camera));
    const rect = renderCanvas.getBoundingClientRect();
    const xs = corners.map(p => rect.left + (p.x*.5+.5)*rect.width);
    const ys = corners.map(p => rect.top + (-p.y*.5+.5)*rect.height);
    const minX=Math.max(rect.left,Math.min(...xs)), maxX=Math.min(rect.right,Math.max(...xs));
    const minY=Math.max(rect.top,Math.min(...ys)), maxY=Math.min(rect.bottom,Math.max(...ys));
    for(let row=0;row<11;row++) for(let col=0;col<11;col++) {
      const x=minX+(maxX-minX)*(col+.5)/11, y=minY+(maxY-minY)*(row+.5)/11;
      screenPointer.set(((x-rect.left)/rect.width)*2-1,-((y-rect.top)/rect.height)*2+1);
      screenRaycaster.setFromCamera(screenPointer,arm.camera);
      if(screenRaycaster.intersectObject(weapon,true).length) return {x,y};
    }
    return null;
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
