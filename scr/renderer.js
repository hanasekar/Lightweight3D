import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const viewport = document.getElementById('viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#25282d');

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
camera.position.set(7, 6, 9);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewport.appendChild(renderer.domElement);

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.target.set(0, 0, 0);

const grid = new THREE.GridHelper(20, 20, 0x59616c, 0x3b414a);
scene.add(grid);
const axes = new THREE.AxesHelper(2.5);
scene.add(axes);
scene.add(new THREE.HemisphereLight(0xffffff, 0x52515a, 2.0));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
keyLight.position.set(5, 8, 6);
scene.add(keyLight);

const transform = new TransformControls(camera, renderer.domElement);
transform.setMode('translate');
transform.addEventListener('dragging-changed', e => { orbit.enabled = !e.value; });
transform.addEventListener('objectChange', () => refreshProperties());
scene.add(transform);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const objects = [];
let selected = null;
let currentTool = 'select';
let wireframe = false;
let history = [];
let historyIndex = -1;
let nextName = 1;

const $ = id => document.getElementById(id);
function toast(message) {
  const el = $('toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 1800);
}
function setStatus(message) { $('statusText').textContent = message; }
function geometryFor(type) {
  switch (type) {
    case 'Box': return new THREE.BoxGeometry(2, 2, 2);
    case 'Sphere': return new THREE.SphereGeometry(1, 16, 12);
    case 'Cylinder': return new THREE.CylinderGeometry(1, 1, 2, 16);
    case 'Cone': return new THREE.ConeGeometry(1, 2, 16);
    case 'Plane': return new THREE.PlaneGeometry(2, 2);
    case 'Torus': return new THREE.TorusGeometry(1, 0.35, 8, 20);
    default: return new THREE.BoxGeometry(2, 2, 2);
  }
}
function addPrimitive(type, recordHistory = true) {
  const material = new THREE.MeshStandardMaterial({ color: 0x8b9db7, roughness: 0.78, metalness: 0.05, wireframe });
  const mesh = new THREE.Mesh(geometryFor(type), material);
  mesh.name = `${type}_${nextName++}`;
  mesh.userData.primitive = type;
  if (type === 'Plane') mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = type === 'Plane' ? 0.02 : 1;
  scene.add(mesh); objects.push(mesh); selectObject(mesh); rebuildOutliner();
  if (recordHistory) pushHistory();
  setStatus(`Added ${type}`);
}
function selectObject(object) {
  selected = object || null;
  transform.detach();
  if (selected && selected.visible) transform.attach(selected);
  refreshOutlinerSelection(); refreshProperties();
  setStatus(selected ? `Selected: ${selected.name}` : 'No object selected');
}
function rebuildOutliner() {
  const root = $('outliner'); root.innerHTML = '';
  for (const object of objects) {
    const row = document.createElement('button');
    row.className = 'outliner-item' + (object === selected ? ' selected' : '');
    row.innerHTML = `<span class="object-icon">◈</span><span></span>`;
    row.lastElementChild.textContent = object.name;
    row.addEventListener('click', () => selectObject(object));
    root.appendChild(row);
  }
  $('objectCount').textContent = `${objects.length} object${objects.length === 1 ? '' : 's'}`;
}
function refreshOutlinerSelection() {
  [...$('outliner').children].forEach((row, i) => row.classList.toggle('selected', objects[i] === selected));
}
function refreshProperties() {
  $('emptyProperties').classList.toggle('hidden', !!selected);
  $('properties').classList.toggle('hidden', !selected);
  if (!selected) return;
  $('objectName').value = selected.name;
  ['X','Y','Z'].forEach((axis, i) => {
    $(`loc${axis}`).value = selected.position.getComponent(i).toFixed(2);
    $(`rot${axis}`).value = THREE.MathUtils.radToDeg(selected.rotation.getComponent(i)).toFixed(1);
    $(`scale${axis}`).value = selected.scale.getComponent(i).toFixed(2);
  });
  $('objectColor').value = '#' + selected.material.color.getHexString();
  $('objectVisible').checked = selected.visible;
}
function applyProperties() {
  if (!selected) return;
  selected.name = $('objectName').value || 'Object';
  ['X','Y','Z'].forEach((axis, i) => {
    const loc = parseFloat($(`loc${axis}`).value);
    const rot = parseFloat($(`rot${axis}`).value);
    const scale = parseFloat($(`scale${axis}`).value);
    if (Number.isFinite(loc)) selected.position.setComponent(i, loc);
    if (Number.isFinite(rot)) selected.rotation.setComponent(i, THREE.MathUtils.degToRad(rot));
    if (Number.isFinite(scale)) selected.scale.setComponent(i, Math.max(0.001, scale));
  });
  selected.material.color.set($('objectColor').value);
  selected.visible = $('objectVisible').checked;
  if (!selected.visible) transform.detach(); else transform.attach(selected);
  rebuildOutliner();
}
['objectName','locX','locY','locZ','rotX','rotY','rotZ','scaleX','scaleY','scaleZ','objectColor','objectVisible'].forEach(id => {
  $(id).addEventListener('change', () => { applyProperties(); pushHistory(); });
});

function deleteSelected() {
  if (!selected) return toast('Select an object first');
  scene.remove(selected); selected.geometry.dispose(); selected.material.dispose();
  objects.splice(objects.indexOf(selected), 1); selected = null; selectObject(null); rebuildOutliner(); pushHistory();
}
function duplicateSelected() {
  if (!selected) return toast('Select an object first');
  const copy = selected.clone();
  copy.geometry = selected.geometry.clone(); copy.material = selected.material.clone();
  copy.name = `${selected.name}_copy`;
  copy.position.x += 1; scene.add(copy); objects.push(copy); selectObject(copy); rebuildOutliner(); pushHistory();
}
function focusSelected() {
  if (!selected) return;
  orbit.target.copy(selected.position);
  const offset = camera.position.clone().sub(orbit.target);
  if (offset.length() < 0.1) offset.set(5, 4, 6);
  camera.position.copy(selected.position).add(offset);
  orbit.update();
}
function setTool(tool) {
  currentTool = tool;
  document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === tool));
  const mode = { move:'translate', rotate:'rotate', scale:'scale' }[tool];
  if (mode) { transform.setMode(mode); if (selected) transform.attach(selected); }
  else transform.detach();
}
function pushHistory() {
  const snapshot = serializeScene();
  history = history.slice(0, historyIndex + 1);
  history.push(snapshot);
  if (history.length > 40) history.shift();
  historyIndex = history.length - 1;
}
function restoreHistory(index) {
  if (index < 0 || index >= history.length) return;
  historyIndex = index; loadScene(history[index], false);
}
function serializeScene() {
  return { format:'Lightweight3D', version:1, objects:objects.map(o => ({
    name:o.name, type:o.userData.primitive || 'Box',
    position:o.position.toArray(), rotation:o.rotation.toArray(), scale:o.scale.toArray(),
    color:'#'+o.material.color.getHexString(), visible:o.visible
  })) };
}
function loadScene(data, resetHistory = true) {
  if (!data || !Array.isArray(data.objects)) throw new Error('Invalid project file');
  for (const o of [...objects]) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
  objects.length = 0; selected = null; transform.detach();
  data.objects.forEach(item => {
    const type = item.type || 'Box';
    const mesh = new THREE.Mesh(geometryFor(type), new THREE.MeshStandardMaterial({ color:item.color || '#8b9db7', roughness:0.78, wireframe }));
    mesh.name = item.name || type;
    mesh.position.fromArray(item.position || [0,0,0]);
    mesh.rotation.fromArray(item.rotation || [0,0,0]);
    mesh.scale.fromArray(item.scale || [1,1,1]);
    mesh.visible = item.visible !== false;
    mesh.userData.primitive = type;
    scene.add(mesh); objects.push(mesh);
  });
  nextName = objects.length + 1;
  rebuildOutliner(); refreshProperties();
  if (resetHistory) { history=[]; historyIndex=-1; pushHistory(); }
  setStatus('Project loaded');
}
function pointerSelect(event) {
  if (transform.dragging) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(objects.filter(o => o.visible), false);
  if (hits.length) selectObject(hits[0].object);
  else selectObject(null);
}
renderer.domElement.addEventListener('pointerdown', event => {
  if (event.button === 0 && currentTool === 'select' && !transform.axis) pointerSelect(event);
});
function resize() {
  const w = Math.max(1, viewport.clientWidth), h = Math.max(1, viewport.clientHeight);
  camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h);
}
new ResizeObserver(resize).observe(viewport);
function animate() {
  requestAnimationFrame(animate); orbit.update(); renderer.render(scene, camera);
}
resize(); animate();

document.querySelectorAll('[data-primitive]').forEach(b => b.addEventListener('click', () => addPrimitive(b.dataset.primitive)));
$('addCube').addEventListener('click', () => addPrimitive('Box'));
$('addMenuButton').addEventListener('click', () => {
  const type = prompt('Add primitive: Box, Sphere, Cylinder, Cone, Plane or Torus', 'Box');
  if (type) {
    const normalized = type[0].toUpperCase() + type.slice(1).toLowerCase();
    if (['Box','Sphere','Cylinder','Cone','Plane','Torus'].includes(normalized)) addPrimitive(normalized);
    else toast('Unknown primitive');
  }
});
document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
document.querySelectorAll('[data-action]').forEach(b => b.addEventListener('click', async () => {
  switch (b.dataset.action) {
    case 'new':
      if (confirm('Start a new project? Unsaved changes will be lost.')) loadScene({objects:[]});
      break;
    case 'save':
      try { const result = await window.projectAPI.save(serializeScene()); if (!result.canceled) toast('Project saved'); } catch(e) { toast(`Save failed: ${e.message}`); }
      break;
    case 'open':
      try { const result = await window.projectAPI.open(); if (!result.canceled) loadScene(result.data); } catch(e) { toast(`Open failed: ${e.message}`); }
      break;
    case 'delete': deleteSelected(); break;
    case 'undo': restoreHistory(historyIndex - 1); break;
    case 'focus': focusSelected(); break;
    case 'about': alert('Lightweight3D V1.0\\nA lightweight 3D modelling editor.'); break;
  }
}));
$('wireframeButton').addEventListener('click', () => {
  wireframe = !wireframe;
  objects.forEach(o => { o.material.wireframe = wireframe; });
  $('wireframeButton').classList.toggle('primary', wireframe);
});
$('resetView').addEventListener('click', () => {
  camera.position.set(7,6,9); orbit.target.set(0,0,0); orbit.update();
});
window.addEventListener('keydown', event => {
  if (['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) return;
  const key = event.key.toLowerCase();
  if (key === 'g') setTool('move');
  if (key === 'r') setTool('rotate');
  if (key === 's' && !event.ctrlKey) setTool('scale');
  if (key === 'q') setTool('select');
  if (key === 'x' || key === 'delete') deleteSelected();
  if (event.shiftKey && key === 'd') duplicateSelected();
  if (event.shiftKey && key === 'a') addPrimitive('Box');
  if (event.ctrlKey && key === 'z' && event.shiftKey) restoreHistory(historyIndex + 1);
  else if (event.ctrlKey && key === 'z') restoreHistory(historyIndex - 1);
  if (event.ctrlKey && key === 's') { event.preventDefault(); window.projectAPI.save(serializeScene()).then(r => { if (!r.canceled) toast('Project saved'); }).catch(e => toast(`Save failed: ${e.message}`)); }
});
pushHistory();
