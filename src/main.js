import * as THREE from 'three';
import './style.css';

// Yerevan Drive — mobile-first driving prototype.
// Real street/building footprints are loaded from OpenStreetMap.
const root = document.querySelector('#app');
const loading = document.querySelector('#loading');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa9b8c2);
scene.fog = new THREE.Fog(0xa9b8c2, 300, 1150);

const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 1800);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe6f1ff, 0x756354, 1.8));
const sun = new THREE.DirectionalLight(0xffe0b8, 2.35);
sun.position.set(-180, 260, 130);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
scene.add(sun);

function canvasTexture(draw, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  draw(ctx, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  return texture;
}
const asphaltTexture = canvasTexture((ctx, w, h) => {
  ctx.fillStyle = '#343638'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 15000; i++) {
    const v = 35 + Math.random() * 55;
    ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.22)';
    const s = Math.random() * 2.2;
    ctx.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
  for (let i = 0; i < 30; i++) {
    ctx.strokeStyle = 'rgba(15,15,15,.12)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(Math.random()*w, Math.random()*h);
    ctx.lineTo(Math.random()*w, Math.random()*h); ctx.stroke();
  }
}, 8, 8);
const stoneTexture = canvasTexture((ctx, w, h) => {
  ctx.fillStyle = '#b98568'; ctx.fillRect(0, 0, w, h);
  const rows = 6, cols = 5, cw = w / cols, rh = h / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * cw + (r % 2) * 8, y = r * rh;
    const colors = ['#bd8d70','#c69a7b','#ae7c62','#c39a80','#b4866c'];
    ctx.fillStyle = colors[(r * 3 + c) % colors.length];
    ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
    ctx.fillStyle = '#493f3a'; ctx.fillRect(x + 12, y + 12, cw - 24, rh - 20);
    ctx.fillStyle = '#9fc0c8'; ctx.fillRect(x + 16, y + 16, cw - 32, rh - 30);
    ctx.fillStyle = 'rgba(255,225,190,.35)'; ctx.fillRect(x + 17, y + 16, 3, rh - 30);
    ctx.fillStyle = 'rgba(55,42,35,.35)'; ctx.fillRect(x + 2, y + rh - 4, cw - 4, 3);
  }
  ctx.globalAlpha = .12;
  for (let i=0;i<2500;i++){ctx.fillStyle=Math.random()>.5?'#fff':'#33251f';ctx.fillRect(Math.random()*w,Math.random()*h,2,2);}
  ctx.globalAlpha = 1;
}, 1.2, 1.2);
const pavementTexture = canvasTexture((ctx,w,h) => {
  ctx.fillStyle='#aaa69e';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='rgba(65,62,58,.28)';ctx.lineWidth=3;
  for(let x=0;x<=w;x+=64){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
  for(let y=0;y<=h;y+=64){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  for(let i=0;i<4000;i++){ctx.fillStyle=Math.random()>.5?'rgba(255,255,255,.08)':'rgba(30,30,30,.06)';ctx.fillRect(Math.random()*w,Math.random()*h,2,2);}
}, 5, 5);
const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTexture, roughness: 1 });
const groundMat = new THREE.MeshStandardMaterial({ color: 0x777d77, roughness: 1 });
const pavementMat = new THREE.MeshStandardMaterial({ map: pavementTexture, roughness: 1 });
const facadeMat = new THREE.MeshStandardMaterial({ map: stoneTexture, roughness: .88 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x8f8275, roughness: .95 });
const city = new THREE.Group(); scene.add(city);

const ORIGIN = { lat: 40.17775, lon: 44.51255 };
const BBOX = '40.1715,44.5045,40.1845,44.5205';
const metersPerLon = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
function project(lat, lon) { return { x:(lon-ORIGIN.lon)*metersPerLon, north:(lat-ORIGIN.lat)*111320 }; }
function addGround() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2200,2200), groundMat);
  ground.rotation.x=-Math.PI/2; ground.position.y=-.16; ground.receiveShadow=true; city.add(ground);
}
function roadWidth(tags) {
  const k=tags.highway||'';
  if(['motorway','trunk','primary'].includes(k)) return 13;
  if(k==='secondary') return 10;
  if(k==='tertiary') return 8;
  if(['residential','unclassified'].includes(k)) return 6.5;
  if(k==='service') return 4;
  if(['pedestrian','living_street'].includes(k)) return 5;
  return 2;
}
function buildRoads(ways) {
  const positions=[],uvs=[],indices=[]; let vi=0;
  for(const way of ways) {
    const tags=way.tags||{};
    if(!tags.highway||!way.geometry||way.geometry.length<2) continue;
    const width=roadWidth(tags), foot=['footway','path','steps','cycleway'].includes(tags.highway);
    for(let i=0;i<way.geometry.length-1;i++) {
      const a=project(way.geometry[i].lat,way.geometry[i].lon), b=project(way.geometry[i+1].lat,way.geometry[i+1].lon);
      const dx=b.x-a.x,dz=-(b.north-a.north),len=Math.hypot(dx,dz); if(len<.2)continue;
      const px=-dz/len*width/2,pz=dx/len*width/2,y=foot?.028:.012;
      positions.push(a.x+px,y,-a.north+pz,a.x-px,y,-a.north-pz,b.x-px,y,-b.north-pz,b.x+px,y,-b.north+pz);
      uvs.push(0,0,1,0,1,len/8,0,len/8);
      indices.push(vi,vi+1,vi+2,vi,vi+2,vi+3);vi+=4;
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,roadMat);mesh.receiveShadow=true;mesh.frustumCulled=false;city.add(mesh);
}
function buildingHeight(tags) {
  const raw=String(tags.height||'').match(/[0-9]+(?:\.[0-9]+)?/);
  if(raw)return THREE.MathUtils.clamp(Number(raw[0]),3,90);
  const levels=Number.parseFloat(tags['building:levels']||tags.levels);
  if(Number.isFinite(levels)&&levels>0)return THREE.MathUtils.clamp(levels*3.15,4,80);
  if(['church','cathedral','civic'].includes(tags.building))return 18;
  if(['apartments','commercial','office'].includes(tags.building))return 15;
  return 9;
}
function buildBuildings(ways) {
  let count=0;
  for(const way of ways) {
    if(!way.tags?.building||!way.geometry||way.geometry.length<4)continue;
    const c=way.geometry,first=c[0],last=c[c.length-1];
    if(first.lat!==last.lat||first.lon!==last.lon)continue;
    const pts=c.slice(0,-1).map(p=>project(p.lat,p.lon));if(pts.length<3)continue;
    const shape=new THREE.Shape();shape.moveTo(pts[0].x,pts[0].north);
    for(let i=1;i<pts.length;i++)shape.lineTo(pts[i].x,pts[i].north);shape.closePath();
    const h=buildingHeight(way.tags);
    const geo=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:1});
    geo.rotateX(-Math.PI/2);
    const mesh=new THREE.Mesh(geo,[roofMat,facadeMat]);mesh.position.y=.04;mesh.castShadow=true;mesh.receiveShadow=true;
    city.add(mesh);count++;
  }
  return count;
}
async function loadRealMap() {
  const q='[out:json][timeout:25];(way["building"]('+BBOX+');way["highway"]('+BBOX+'););out body geom;';
  const hosts=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter'];
  let err;
  for(let i=0;i<hosts.length;i++) {
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),14000);
    try {
      loading.innerHTML='YEREVAN DRIVE<br><span>LOADING CITY DATA '+(i+1)+'/'+hosts.length+'</span>';
      const res=await fetch(hosts[i]+'?data='+encodeURIComponent(q),{signal:controller.signal});
      if(!res.ok)throw new Error('Map server '+res.status);
      const data=await res.json();const ways=data.elements||[];
      const buildings=buildBuildings(ways);buildRoads(ways);
      if(!buildings)throw new Error('No building data');
      return {buildings,roads:ways.filter(w=>w.tags?.highway).length};
    } catch(e){err=e;} finally{clearTimeout(timer);}
  }
  throw err||new Error('Map unavailable');
}
addGround();

// Detailed low-poly placeholder vehicle with glass, lights and four wheels.
const car=new THREE.Group();scene.add(car);
const paint=new THREE.MeshStandardMaterial({color:0x263f59,metalness:.62,roughness:.3});
const glass=new THREE.MeshStandardMaterial({color:0x182b38,metalness:.25,roughness:.18});
const rubber=new THREE.MeshStandardMaterial({color:0x101113,roughness:.95});
const alloy=new THREE.MeshStandardMaterial({color:0x9da5aa,metalness:.8,roughness:.24});
const chassis=new THREE.Mesh(new THREE.BoxGeometry(2.02,.58,4.35),paint);chassis.position.y=.82;chassis.castShadow=true;car.add(chassis);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.68,.78,2.12),glass);cabin.position.set(0,1.45,-.28);cabin.castShadow=true;car.add(cabin);
const hood=new THREE.Mesh(new THREE.BoxGeometry(1.92,.12,1.15),paint);hood.position.set(0,1.13,1.38);car.add(hood);
const bumper=new THREE.Mesh(new THREE.BoxGeometry(2.02,.2,.18),alloy);bumper.position.set(0,.62,2.18);car.add(bumper);
const headMat=new THREE.MeshStandardMaterial({color:0xe9f0df,emissive:0x8a9a82,emissiveIntensity:.45});
for(const x of [-.68,.68]){const light=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.06),headMat);light.position.set(x,.98,2.19);car.add(light);}
const wheels=[];
for(const x of [-1.04,1.04])for(const z of [-1.42,1.42]){
  const wheel=new THREE.Group();wheel.position.set(x,.48,z);
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,20),rubber);tire.rotation.z=Math.PI/2;wheel.add(tire);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.292,16),alloy);rim.rotation.z=Math.PI/2;wheel.add(rim);
  car.add(wheel);wheels.push(wheel);
}
car.position.set(0,0,0);

// Touch controls: hold to steer/accelerate. Pointer events also work with a mouse.
const input={gas:false,brake:false,left:false,right:false,steer:0,speed:0,gear:1};
document.querySelectorAll('[data-control]').forEach(btn=>{
  const key=btn.dataset.control;
  const on=e=>{e.preventDefault();input[key]=true;btn.classList.add('pressed');};
  const off=e=>{e.preventDefault();input[key]=false;btn.classList.remove('pressed');};
  btn.addEventListener('pointerdown',on);
  ['pointerup','pointercancel','pointerleave','lostpointercapture'].forEach(t=>btn.addEventListener(t,off));
});
addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  if(k==='w'||k==='arrowup')input.gas=true;
  if(k==='s'||k==='arrowdown')input.brake=true;
  if(k==='a'||k==='arrowleft')input.left=true;
  if(k==='d'||k==='arrowright')input.right=true;
});
addEventListener('keyup',e=>{
  const k=e.key.toLowerCase();
  if(k==='w'||k==='arrowup')input.gas=false;
  if(k==='s'||k==='arrowdown')input.brake=false;
  if(k==='a'||k==='arrowleft')input.left=false;
  if(k==='d'||k==='arrowright')input.right=false;
});
addEventListener('blur',()=>{input.gas=input.brake=input.left=input.right=false;});

// Drag anywhere in the upper screen to orbit the chase camera.
let orbit=0,camHeight=5.2,camDistance=10.5,drag=null;
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointermove',e=>{
  if(!drag)return;
  orbit-=(e.clientX-drag.x)*.006;
  camHeight=THREE.MathUtils.clamp(camHeight+(e.clientY-drag.y)*.025,2.5,10);
  drag={x:e.clientX,y:e.clientY};
});
['pointerup','pointercancel','pointerleave'].forEach(t=>renderer.domElement.addEventListener(t,()=>drag=null));
const cameraModes=[{d:10.5,h:5.2,fov:66},{d:16,h:8,fov:58},{d:5.6,h:2.8,fov:72}];
let cameraMode=0;
document.querySelector('#camera').addEventListener('click',()=>{
  cameraMode=(cameraMode+1)%cameraModes.length;
  camDistance=cameraModes[cameraMode].d;camHeight=cameraModes[cameraMode].h;
  camera.fov=cameraModes[cameraMode].fov;camera.updateProjectionMatrix();
  document.querySelector('#camera').textContent=['CAM 1','CAM 2','CAM 3'][cameraMode];
});

const clock=new THREE.Clock();
const target=new THREE.Vector3();
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  const accelerating=input.gas?1:0,braking=input.brake?1:0;
  const maxSpeed=32;
  if(accelerating)input.speed=Math.min(maxSpeed,input.speed+12*dt);
  else input.speed=Math.max(0,input.speed-2.8*dt);
  if(braking)input.speed=Math.max(-5,input.speed-23*dt);
  if(input.speed<0&&!braking)input.speed=Math.min(0,input.speed+7*dt);
  const steerTarget=(input.left?1:0)-(input.right?1:0);
  input.steer=THREE.MathUtils.damp(input.steer,steerTarget,8,dt);
  const speedFactor=Math.min(1,Math.abs(input.speed)/5);
  car.rotation.y+=input.steer*speedFactor*Math.sign(input.speed||1)*1.15*dt;
  car.position.x-=Math.sin(car.rotation.y)*input.speed*dt;
  car.position.z-=Math.cos(car.rotation.y)*input.speed*dt;
  wheels.forEach(w=>{w.children[0].rotation.x+=input.speed*dt*1.8;});
  document.querySelector('#speed').textContent=String(Math.round(Math.abs(input.speed)*3.6)).padStart(3,'0');
  const angle=car.rotation.y+orbit;
  const desired=new THREE.Vector3(Math.sin(angle)*camDistance,camHeight,Math.cos(angle)*camDistance).add(car.position);
  camera.position.lerp(desired,1-Math.exp(-5*dt));
  target.set(car.position.x,car.position.y+1.05,car.position.z);
  camera.lookAt(target);
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
loadRealMap().then(({buildings,roads})=>{
  loading.innerHTML='CITY READY<br><span>'+buildings+' BUILDINGS · '+roads+' ROAD FEATURES</span>';
  setTimeout(()=>{loading.style.opacity='0';setTimeout(()=>loading.remove(),500);},900);
}).catch(e=>{
  console.error('OSM load failed',e);
  loading.innerHTML='MAP SERVER UNAVAILABLE<br><span>Could not download city data. Reload to retry.</span>';
});
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
});
