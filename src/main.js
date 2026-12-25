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
  ctx.fillStyle = '#303235'; ctx.fillRect(0, 0, w, h);
  // Fine aggregate, worn patches and subtle tar repairs.
  for (let i = 0; i < 36000; i++) {
    const n = 28 + Math.random() * 78;
    ctx.fillStyle = 'rgba(' + n + ',' + n + ',' + n + ',' + (0.10 + Math.random() * .20) + ')';
    const r = .35 + Math.random() * 1.7;
    ctx.fillRect(Math.random() * w, Math.random() * h, r, r);
  }
  for (let i = 0; i < 18; i++) {
    const x = Math.random()*w, y = Math.random()*h;
    ctx.fillStyle = 'rgba(12,13,14,.12)';
    ctx.beginPath(); ctx.ellipse(x,y,18+Math.random()*45,8+Math.random()*24,Math.random(),0,Math.PI*2); ctx.fill();
  }
  for (let i = 0; i < 42; i++) {
    ctx.strokeStyle = 'rgba(12,13,14,.22)'; ctx.lineWidth = 1 + Math.random()*2;
    ctx.beginPath(); ctx.moveTo(Math.random()*w, Math.random()*h);
    ctx.lineTo(Math.random()*w, Math.random()*h); ctx.stroke();
  }
  // Faint aggregate highlights keep the road from looking like a flat grey plane.
  for (let i=0;i<900;i++) {
    ctx.fillStyle = 'rgba(190,190,180,.10)';
    ctx.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1);
  }
}, 5, 5);
const stoneTexture = canvasTexture((ctx, w, h) => {
  // Warm pink-orange Armenian tuff blocks with mortar, carved window surrounds and depth.
  ctx.fillStyle = '#a97861'; ctx.fillRect(0, 0, w, h);
  const rows = 5, cols = 4, cw = w / cols, rh = h / rows;
  const stones = ['#bd8b70','#c99a7d','#b77e65','#d0a184','#ad775f','#c18c70'];
  for (let r=0;r<rows;r++) for(let c=0;c<cols;c++) {
    const x=c*cw, y=r*rh, inset=5;
    ctx.fillStyle='#76584b'; ctx.fillRect(x+1,y+1,cw-2,rh-2);
    ctx.fillStyle=stones[(r*7+c*3)%stones.length]; ctx.fillRect(x+inset,y+inset,cw-2*inset,rh-2*inset);
    // Stone grain and subtle mineral variation.
    for(let k=0;k<95;k++){
      ctx.fillStyle=Math.random()>.5?'rgba(255,226,195,.10)':'rgba(73,43,32,.08)';
      ctx.fillRect(x+8+Math.random()*(cw-16),y+8+Math.random()*(rh-16),1+Math.random()*5,1+Math.random()*3);
    }
    const wx=x+cw*.24, wy=y+rh*.20, ww=cw*.52, wh=rh*.62;
    ctx.fillStyle='#59463e';ctx.fillRect(wx-7,wy-7,ww+14,wh+14);
    ctx.fillStyle='#e0b99b';ctx.fillRect(wx-4,wy-4,ww+8,wh+8);
    ctx.fillStyle='#34454a';ctx.fillRect(wx,wy,ww,wh);
    ctx.fillStyle='rgba(169,207,214,.42)';ctx.fillRect(wx+3,wy+3,ww*.42,wh-6);
    ctx.fillStyle='rgba(18,25,28,.55)';ctx.fillRect(wx+ww*.48,wy,3,wh);
    ctx.fillStyle='#e7c5a6';ctx.fillRect(wx-8,wy+wh+5,ww+16,5);
    ctx.fillStyle='rgba(58,37,29,.32)';ctx.fillRect(x+inset,y+rh-7,cw-2*inset,3);
  }
  // Fine porous tuff texture.
  for(let i=0;i<5200;i++){
    ctx.fillStyle=Math.random()>.5?'rgba(255,230,205,.10)':'rgba(65,38,29,.10)';
    const r=Math.random()*1.8;ctx.fillRect(Math.random()*w,Math.random()*h,r,r);
  }
}, 1.8, 1.8);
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
  const positions=[],uvs=[],indices=[],sidewalks=[],sideUvs=[],sideIndices=[],markings=[],markUvs=[],markIndices=[];
  let vi=0,si=0,mi=0;
  for(const way of ways) {
    const tags=way.tags||{};
    if(!tags.highway||!way.geometry||way.geometry.length<2) continue;
    const width=roadWidth(tags), foot=['footway','path','steps','cycleway'].includes(tags.highway);
    for(let i=0;i<way.geometry.length-1;i++) {
      const a=project(way.geometry[i].lat,way.geometry[i].lon), b=project(way.geometry[i+1].lat,way.geometry[i+1].lon);
      const dx=b.x-a.x,dz=-(b.north-a.north),len=Math.hypot(dx,dz); if(len<.2)continue;
      const ux=dx/len,uz=dz/len,px=-uz*width/2,pz=ux*width/2,y=foot?.028:.012;
      positions.push(a.x+px,y,-a.north+pz,a.x-px,y,-a.north-pz,b.x-px,y,-b.north-pz,b.x+px,y,-b.north+pz);
      uvs.push(0,0,1,0,1,len/5,0,len/5);
      indices.push(vi,vi+1,vi+2,vi,vi+2,vi+3);vi+=4;
      if(!foot && width>=6) {
        // Textured pedestrian strips along both road edges.
        const outer=width/2+1.8,inner=width/2+.08;
        for(const side of [-1,1]) {
          const ox=px/ (width/2)*outer*side,oz=pz/(width/2)*outer*side;
          const ix=px/(width/2)*inner*side,iz=pz/(width/2)*inner*side;
          sidewalks.push(a.x+ox,.024,-a.north+oz,a.x+ix,.024,-a.north+iz,b.x+ix,.024,-b.north+iz,b.x+ox,.024,-b.north+oz);
          sideUvs.push(0,0,1,0,1,len/3,0,len/3);
          sideIndices.push(si,si+1,si+2,si,si+2,si+3);si+=4;
        }
      }
      // Broken white centre markings on larger streets.
      if(!foot && width>=8 && ['primary','secondary','tertiary'].includes(tags.highway)) {
        for(let d=1;d<len;d+=10) {
          const dash=Math.min(3.2,len-d),cx=a.x+ux*d,cz=-a.north+uz*d;
          const mx=-uz*.075,mz=ux*.075;
          markings.push(cx+mx,.038,cz+mz,cx-mx,.038,cz-mz,cx+ux*dash-mx,.038,cz+uz*dash-mz,cx+ux*dash+mx,.038,cz+uz*dash+mz);
          markUvs.push(0,0,1,0,1,dash,0,dash);markIndices.push(mi,mi+1,mi+2,mi,mi+2,mi+3);mi+=4;
        }
      }
    }
  }
  function meshFrom(pos,uv,index,material) {
    if(!pos.length)return;
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
    const m=new THREE.Mesh(g,material);m.receiveShadow=true;m.frustumCulled=false;city.add(m);
  }
  meshFrom(positions,uvs,indices,roadMat);
  meshFrom(sidewalks,sideUvs,sideIndices,pavementMat);
  meshFrom(markings,markUvs,markIndices,new THREE.MeshBasicMaterial({color:0xe6dfc9,transparent:true,opacity:.72,side:THREE.DoubleSide}));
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
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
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
  console.warn('All OSM endpoints failed; using offline city preview.', err);\n  return buildFallbackCity();
}
function buildFallbackCity() {
  // Always provide a playable scene even when Overpass is offline or rate-limited.
  const roadMaterial = new THREE.MeshStandardMaterial({ map: asphaltTexture, roughness: 1 });
  const roadGroup = new THREE.Group();
  const span = 760, roadW = 13, step = 76;
  for (let p = -span/2; p <= span/2; p += step) {
    const horizontal = new THREE.Mesh(new THREE.PlaneGeometry(span, roadW), roadMaterial);
    horizontal.rotation.x = -Math.PI/2;
    horizontal.position.set(0, .015, p);
    roadGroup.add(horizontal);
    const vertical = new THREE.Mesh(new THREE.PlaneGeometry(roadW, span), roadMaterial);
    vertical.rotation.x = -Math.PI/2;
    vertical.position.set(p, .016, 0);
    roadGroup.add(vertical);
  }
  city.add(roadGroup);
  let count = 0;
  for (let x = -span/2 + 25; x < span/2; x += step) {
    for (let z = -span/2 + 25; z < span/2; z += step) {
      const w = 24 + Math.random()*17, d = 24 + Math.random()*17;
      const h = 8 + Math.random()*20;
      const building = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), [roofMat,facadeMat]);
      building.position.set(x + (Math.random()-.5)*13, h/2, z + (Math.random()-.5)*13);
      building.castShadow = true; building.receiveShadow = true;
      city.add(building); count++;
    }
  }
  return { buildings: count, roads: Math.floor(span/step+1)*2, fallback: true };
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
  // Prevent Android long-press selection/copy menu and keep a held press captured.
  btn.addEventListener('contextmenu',e=>e.preventDefault());
  btn.addEventListener('selectstart',e=>e.preventDefault());
  const on=e=>{
    e.preventDefault();
    if(e.pointerId!==undefined && btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
    input[key]=true;btn.classList.add('pressed');
  };
  const off=e=>{
    if(e) e.preventDefault();
    input[key]=false;btn.classList.remove('pressed');
  };
  btn.addEventListener('pointerdown',on);
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>btn.addEventListener(t,off));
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
  loading.innerHTML=(arguments[0]?.fallback?'OFFLINE CITY PREVIEW':'CITY READY')+'<br><span>'+buildings+' BUILDINGS · '+roads+' ROAD FEATURES</span>';
  setTimeout(()=>{loading.style.opacity='0';setTimeout(()=>loading.remove(),500);},900);
}).catch(e=>{
  console.error('OSM load failed',e);
  loading.innerHTML='MAP SERVER UNAVAILABLE<br><span>Could not download city data. Reload to retry.</span>';
});
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
});
