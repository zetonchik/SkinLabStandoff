import * as THREE from 'three';

const canvas=document.getElementById('brandCoreCanvas');
const trigger=document.getElementById('brandCore');
if(canvas&&trigger){
 let renderer;
 try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}catch(error){console.warn('SKIN LAB mark renderer unavailable:',error);}
 if(renderer){
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(34,1,.1,20);camera.position.set(0,0,4.4);
  scene.add(new THREE.HemisphereLight(0xe9ddff,0x15101f,2));
  const key=new THREE.DirectionalLight(0xffffff,3.2);key.position.set(2,3,4);scene.add(key);
  const rim=new THREE.PointLight(0x9b6bff,4,8);rim.position.set(-2,-1,-2);scene.add(rim);
  const fill=new THREE.PointLight(0xd7c5ff,2,7);fill.position.set(1,-2,3);scene.add(fill);
  const mark=new THREE.Group();scene.add(mark);
  const materials=[
   new THREE.MeshPhysicalMaterial({color:0x9c70e8,metalness:.78,roughness:.22,clearcoat:1,clearcoatRoughness:.16}),
   new THREE.MeshPhysicalMaterial({color:0x5c3a94,metalness:.84,roughness:.25,clearcoat:1}),
   new THREE.MeshPhysicalMaterial({color:0xc2a5ff,metalness:.7,roughness:.2,clearcoat:1})
  ];
  const specs=[{p:[-.38,.05,0],s:.56,m:0,r:[.32,.42,.18]},{p:[.34,.32,-.12],s:.39,m:2,r:[-.28,.24,.42]},{p:[.32,-.38,.1],s:.34,m:1,r:[.38,-.3,-.24]}];
  for(const spec of specs){
   const cube=new THREE.Mesh(new THREE.BoxGeometry(spec.s,spec.s,spec.s),materials[spec.m]);
   cube.position.set(...spec.p);cube.rotation.set(...spec.r);mark.add(cube);
   const edges=new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry),new THREE.LineBasicMaterial({color:0xe6d9ff,transparent:true,opacity:.38}));
   edges.position.copy(cube.position);edges.rotation.copy(cube.rotation);mark.add(edges);
  }
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const pointer=new THREE.Vector2();let hover=false;
  trigger.addEventListener('pointermove',e=>{const r=trigger.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);});
  trigger.addEventListener('pointerenter',()=>hover=true);
  trigger.addEventListener('pointerleave',()=>{hover=false;pointer.set(0,0);});
  function resize(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  if('ResizeObserver'in window)new ResizeObserver(resize).observe(trigger);else window.addEventListener('resize',resize);resize();
  function tick(){requestAnimationFrame(tick);if(!reduced){mark.rotation.y+=.004;mark.rotation.x+=(pointer.y*.18-mark.rotation.x)*.045;mark.rotation.z+=(-pointer.x*.18-mark.rotation.z)*.045;const s=hover?1.045:1;mark.scale.lerp(new THREE.Vector3(s,s,s),.08);}renderer.render(scene,camera);}
  tick();
 }
}