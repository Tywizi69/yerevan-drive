import * as THREE from 'three';
import './style.css';

// Yerevan Drive — OSM-based Republic Square blockout.
// Coordinates are projected locally from WGS84 into meters.
const root = document.querySelector('#app');
const loading = document.querySelector('#loading');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9eabb3);
scene.fog = new THREE.Fog(0x9eabb3, 420, 1250);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 2200);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x665b50, 2.1));
const sun = new THREE.DirectionalLight(0xffe4c2, 2.0);
sun.position.set(-260, 420, 180);
scene.add(sun);

const mat = (color, roughness = 0.92) => new THREE.MeshStandardMaterial({ color, roughness });
const groundMat = mat(0x777b78);
const roadMat = mat(0x34383a);
const footwayMat = mat(0xaaa69d);
const buildingMats = [0xb9a58e, 0xcbbba4, 0xa99b8c, 0xd2c5ae, 0x9f988e, 0xc0ad95].map(c => mat(c));
const city = new THREE.Group();
scene.add(city);

const ORIGIN = { lat: 40.17775, lon: 44.51255 };
const BBOX = '40.1715,44.5045,40.1845,44.5205'; // south,west,north,east — central Yerevan
const metersPerLon = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
function project(lat, lon) {
  return { x: (lon - ORIGIN.lon) * metersPerLon, north: (lat - ORIGIN.lat) * 111320 };
}
function addGround() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.12;
  city.add(ground);
}
function roadWidth(tags) {
  const kind = tags.highway || '';
  if (kind === 'motorway' || kind === 'trunk' || kind === 'primary') return 13;
  if (kind === 'secondary') return 10;
  if (kind === 'tertiary') return 8;
  if (kind === 'residential' || kind === 'unclassified') return 6;
  if (kind === 'service') return 3.8;
  if (kind === 'pedestrian' || kind === 'living_street') return 4.5;
  return 1.8;
}
function buildRoads(ways) {
  const vertices = [];
  const indices = [];
  let vertexCount = 0;
  for (const way of ways) {
    const tags = way.tags || {};
    if (!tags.highway || !way.geometry || way.geometry.length < 2) continue;
    const width = roadWidth(tags);
    const isFoot = ['footway', 'path', 'steps', 'cycleway'].includes(tags.highway);
    const y = isFoot ? 0.025 : 0.012;
    for (let i = 0; i < way.geometry.length - 1; i++) {
      const a = project(way.geometry[i].lat, way.geometry[i].lon);
      const b = project(way.geometry[i + 1].lat, way.geometry[i + 1].lon);
      const dx = b.x - a.x, dz = -(b.north - a.north);
      const len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const px = -dz / len * width / 2;
      const pz = dx / len * width / 2;
      vertices.push(
        a.x + px, y, -a.north + pz,
        a.x - px, y, -a.north - pz,
        b.x - px, y, -b.north - pz,
        b.x + px, y, -b.north + pz
      );
      indices.push(vertexCount, vertexCount + 1, vertexCount + 2, vertexCount, vertexCount + 2, vertexCount + 3);
      vertexCount += 4;
    }
  }
  if (!vertices.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const roads = new THREE.Mesh(geometry, roadMat);
  roads.frustumCulled = false;
  city.add(roads);
}
function buildingHeight(tags) {
  const raw = String(tags.height || '').match(/[0-9]+(?:\\.[0-9]+)?/);
  if (raw) return THREE.MathUtils.clamp(Number(raw[0]), 3, 100);
  const levels = Number.parseFloat(tags['building:levels'] || tags.levels);
  if (Number.isFinite(levels) && levels > 0) return THREE.MathUtils.clamp(levels * 3.15, 3.5, 90);
  const type = tags.building;
  if (type === 'church' || type === 'cathedral' || type === 'civic') return 18;
  if (type === 'apartments' || type === 'commercial' || type === 'office') return 15;
  return 9;
}
function buildBuildings(ways) {
  let count = 0;
  for (const way of ways) {
    if (!way.tags?.building || !way.geometry || way.geometry.length < 4) continue;
    const coords = way.geometry;
    const first = coords[0], last = coords[coords.length - 1];
    if (first.lat !== last.lat || first.lon !== last.lon) continue;
    const pts = coords.slice(0, -1).map(p => project(p.lat, p.lon));
    if (pts.length < 3) continue;
    const shape = new THREE.Shape();
    shape.moveTo(pts[0].x, pts[0].north);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i].x, pts[i].north);
    shape.closePath();
    const height = buildingHeight(way.tags);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 1 });
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, buildingMats[(count * 7 + way.id) % buildingMats.length]);
    mesh.position.y = 0.04;
    mesh.receiveShadow = true;
    city.add(mesh);
    count++;
  }
  return count;
}
async function loadRealMap() {
  const query = `[out:json][timeout:35];(way["building"](${BBOX});way["highway"](${BBOX}););out body geom;`;
  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter'
  ];
  let lastError;
  for (let i = 0; i < endpoints.length; i++) {
    const endpoint = endpoints[i];
    try {
      loading.innerHTML = 'YEREVAN DRIVE<br><span>CONNECTING TO MAP SERVER ' + (i + 1) + '/' + endpoints.length + '...</span>';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      let response;
      try {
        response = await fetch(endpoint + '?data=' + encodeURIComponent(query), { signal: controller.signal, cache: 'no-store' });
      } finally {
        clearTimeout(timeout);
      }
      if (!response.ok) throw new Error('Map server returned ' + response.status);
      const data = await response.json();
      const ways = data.elements || [];
      const buildings = buildBuildings(ways);
      buildRoads(ways);
      if (buildings < 1) throw new Error('No building data returned');
      return { buildings, roads: ways.filter(w => w.tags?.highway).length };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('Could not load OpenStreetMap data');
}

addGround();
const car = new THREE.Group();
scene.add(car);
const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, .62, 4.2), mat(0x263e56, .42));
body.position.y = .85;
car.add(body);
const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.65, .78, 2), mat(0x26333b, .3));
cabin.position.set(0, 1.48, -.25);
car.add(cabin);
for (const x of [-1.05, 1.05]) for (const z of [-1.35, 1.35]) {
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.43, .43, .28, 16), mat(0x111315));
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(x, .48, z);
  car.add(wheel);
}
car.position.set(0, 0, 0);

const state = { gas: false, brake: false, left: false, right: false, speed: 0, steer: 0, third: false };
document.querySelectorAll('[data-control]').forEach(button => {
  const key = button.dataset.control;
  const down = event => { event.preventDefault(); state[key] = true; };
  const up = event => { event.preventDefault(); state[key] = false; };
  button.addEventListener('pointerdown', down);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => button.addEventListener(type, up));
});
document.querySelector('#camera').addEventListener('click', () => state.third = !state.third);
addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (key === 'w' || key === 'arrowup') state.gas = true;
  if (key === 's' || key === 'arrowdown') state.brake = true;
  if (key === 'a' || key === 'arrowleft') state.left = true;
  if (key === 'd' || key === 'arrowright') state.right = true;
});
addEventListener('keyup', event => {
  const key = event.key.toLowerCase();
  if (key === 'w' || key === 'arrowup') state.gas = false;
  if (key === 's' || key === 'arrowdown') state.brake = false;
  if (key === 'a' || key === 'arrowleft') state.left = false;
  if (key === 'd' || key === 'arrowright') state.right = false;
});

let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - last) / 1000, .04);
  last = now;
  if (state.gas) state.speed = Math.min(24, state.speed + 9 * dt);
  else state.speed = Math.max(0, state.speed - 3.5 * dt);
  if (state.brake) state.speed = Math.max(0, state.speed - 20 * dt);
  const turn = (state.left ? 1 : 0) - (state.right ? 1 : 0);
  state.steer = THREE.MathUtils.damp(state.steer, turn, .15, dt);
  car.rotation.y += state.steer * state.speed * .012 * dt;
  car.position.x -= Math.sin(car.rotation.y) * state.speed * dt * .55;
  car.position.z -= Math.cos(car.rotation.y) * state.speed * dt * .55;
  document.querySelector('#speed').textContent = String(Math.round(state.speed * 3.6)).padStart(3, '0');
  const offset = (state.third ? new THREE.Vector3(0, 5.4, 10) : new THREE.Vector3(0, 3.2, 6.5))
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), car.rotation.y).add(car.position);
  camera.position.lerp(offset, .09);
  camera.lookAt(car.position.x, car.position.y + 1, car.position.z - 2);
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

loadRealMap().then(({ buildings, roads }) => {
  loading.innerHTML = 'YEREVAN DRIVE<br><span>REAL MAP LOADED · ' + buildings + ' BUILDINGS · ' + roads + ' ROAD SEGMENTS</span>';
  setTimeout(() => { loading.style.opacity = '0'; setTimeout(() => loading.remove(), 550); }, 1300);
}).catch(error => {
  console.error('OpenStreetMap load failed:', error);
  loading.innerHTML = 'MAP SERVER UNAVAILABLE<br><span>OSM servers did not respond. Reload in a minute.</span>';
  loading.style.background = '#111318';
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
});
