import * as THREE from 'three';
import './style.css';

const root=document.querySelector('#app');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9baab5);
scene.fog=new THREE.Fog(0x9baab5,90,260);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);root.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe8f2ff,0x5a5148,2));
const sun=new THREE.DirectionalLight(0xffe0b8,2.2);sun.position.set(-35,65,25);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const material=(c,r=.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
function block(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o;}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(400,400),material(0x777b78));ground.rotation.x=-Math.PI/2;ground.position.y=-.08;scene.add(ground);
block(62,.12,48,material(0xaaa69d),0,0,0);
const road=material(0x34383b),mark=material(0xe8dfc9);
block(400,.08,18,road,0,.01,34);block(18,.08,400,road,36,.01,0);block(400,.08,18,road,0,.01,-34);block(18,.08,400,road,-36,.01,0);
for(let i=-180;i<200;i+=12){block(5,.02,.18,mark,i,.07,34);block(.18,.02,5,mark,36,.07,i);}
const palette=[0xb9a48c,0xc9b89e,0x9d9589,0xd0c2a8,0xa99c8c];
for(let x=-2;x<=2;x++)for(let z=-1;z<=1;z++){if(x===0&&z===0)continue;const w=16+Math.random()*7,d=12+Math.random()*6,h=12+Math.random()*12;block(w,h,d,material(palette[Math.floor(Math.random()*palette.length)]),x*31,h/2,z*27-72);}
const landmark=new THREE.Group();scene.add(landmark);
const plinth=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.6,1.2,12),material(0x8c8981));plinth.position.y=.6;landmark.add(plinth);
const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.55,.8,5,10),material(0xb7aa96));pillar.position.y=3.5;landmark.add(pillar);
const top=new THREE.Mesh(new THREE.SphereGeometry(1.1,12,10),material(0x9e8e79));top.position.y=6.5;landmark.add(top);
const car=new THREE.Group();scene.add(car);
const body=new THREE.Mesh(new THREE.BoxGeometry(2.05,.62,4.2),material(0x253b50,.42));body.position.y=.85;car.add(body);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.78,2),material(0x26333b,.3));cabin.position.set(0,1.48,-.25);car.add(cabin);
for(const x of [-1.05,1.05])for(const z of [-1.35,1.35]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.28,16),material(0x111315));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.48,z);car.add(wheel);}
car.position.set(0,0,10);
const s={gas:false,brake:false,left:false,right:false,speed:0,steer:0,third:false};
document.querySelectorAll('[data-control]').forEach(b=>{const k=b.dataset.control;const down=e=>{e.preventDefault();s[k]=true;},up=e=>{e.preventDefault();s[k]=false;};b.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,up));});
document.querySelector('#camera').addEventListener('click',()=>s.third=!s.third);
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='w'||k==='arrowup')s.gas=true;if(k==='s'||k==='arrowdown')s.brake=true;if(k==='a'||k==='arrowleft')s.left=true;if(k==='d'||k==='arrowright')s.right=true;});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='w'||k==='arrowup')s.gas=false;if(k==='s'||k==='arrowdown')s.brake=false;if(k==='a'||k==='arrowleft')s.left=false;if(k==='d'||k==='arrowright')s.right=false;});
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.04);last=now;
if(s.gas)s.speed=Math.min(34,s.speed+12*dt);else s.speed=Math.max(0,s.speed-3.8*dt);if(s.brake)s.speed=Math.max(0,s.speed-24*dt);
const turn=(s.left?1:0)-(s.right?1:0);s.steer=THREE.MathUtils.damp(s.steer,turn,.15,dt);car.rotation.y+=s.steer*s.speed*.012*dt;car.position.x-=Math.sin(car.rotation.y)*s.speed*dt*.55;car.position.z-=Math.cos(car.rotation.y)*s.speed*dt*.55;
document.querySelector('#speed').textContent=String(Math.round(s.speed*3.6)).padStart(3,'0');
const offset=(s.third?new THREE.Vector3(0,5.4,10):new THREE.Vector3(0,3.2,6.5)).applyAxisAngle(new THREE.Vector3(0,1,0),car.rotation.y).add(car.position);camera.position.lerp(offset,.09);camera.lookAt(car.position.x,car.position.y+1,car.position.z-2);renderer.render(scene,camera);}
requestAnimationFrame(loop);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));});
setTimeout(()=>{const el=document.querySelector('#loading');el.style.opacity='0';setTimeout(()=>el.remove(),550);},900);