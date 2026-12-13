import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildBrain } from './brain.js';
import { LOBES } from './content.js';

const $ = (id) => document.getElementById(id);

const canvas = $('scene');
const boot = $('boot');
const intro = $('intro');
const enterBtn = $('enter');
const tags = $('tags');
const indexNav = $('index');
const panel = $('panel');
const panelId = $('panel-id');
const panelKicker = $('panel-kicker');
const panelTitle = $('panel-title');
const panelBody = $('panel-body');
const panelList = $('panel-list');
const closeBtn = $('close');
const xrayBtn = $('xray');
const spinBtn = $('spin');
const resetBtn = $('reset');
const fallback = $('fallback');
const fallbackList = $('fallback-list');

const coarse = window.matchMedia('(pointer: coarse)').matches;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ACCENT = new THREE.Color(0xc8462b);
const BONE = new THREE.Color(0xede6d7);
const DEFAULTS = { camera: [2.9, 1.9, 4.3], target: [0, 0.02, 0] };

const state = {
  active: null,
  hovered: null,
  xray: false,
  spin: true,
  entered: false,
  idleAt: performance.now(),
};

let viewScale = 1;
let flight = null;
let lastFocus = null;
let enteredOnce = false;

function showFallback() {
  if (!fallback.hidden) return;
  fallback.hidden = false;
  document.body.classList.add('is-fallback');
  const seen = new Set();
  for (const lobe of LOBES) {
    if (seen.has(lobe.id)) continue;
    seen.add(lobe.id);
    const wrap = document.createElement('article');
    const tag = document.createElement('p');
    tag.className = 'fallback__tag';
    tag.textContent = lobe.index + ' / ' + lobe.role;
    const h = document.createElement('h3');
    h.textContent = lobe.title;
    const p = document.createElement('p');
    p.textContent = lobe.body;
    const ul = document.createElement('ul');
    for (const item of lobe.items) {
      const li = document.createElement('li');
      li.textContent = item;
      ul.append(li);
    }
    wrap.append(tag, h, p, ul);
    fallbackList.append(wrap);
  }
}

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !coarse,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    showFallback();
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.6 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xede6d7);

  const camera = new THREE.PerspectiveCamera(
    38,
    window.innerWidth / window.innerHeight,
    0.1,
    60
  );

  viewScale = window.innerWidth / window.innerHeight < 0.82 ? 1.5 : 1;
  camera.position.set(...DEFAULTS.camera).multiplyScalar(viewScale);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...DEFAULTS.target);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.rotateSpeed = 0.62;
  controls.zoomSpeed = 0.7;
  controls.minDistance = 2.2;
  controls.maxDistance = 9;
  controls.minPolarAngle = 0.42;
  controls.maxPolarAngle = 2.42;
  controls.autoRotateSpeed = 0.42;
  controls.autoRotate = false;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xfff7ea, 0x8f8371, 0.62));
  const key = new THREE.DirectionalLight(0xfff3e2, 2.0);
  key.position.set(4, 6, 5);
  const fill = new THREE.DirectionalLight(0xd9cbb4, 0.45);
  fill.position.set(-5, -2, -4);
  scene.add(key, fill);

  const brain = buildBrain(coarse ? 3 : 4);
  scene.add(brain.group);

  function makeShadow() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(
      size / 2, size / 2, size * 0.04,
      size / 2, size / 2, size * 0.5
    );
    g.addColorStop(0, 'rgba(23,21,15,0.2)');
    g.addColorStop(0.5, 'rgba(23,21,15,0.07)');
    g.addColorStop(1, 'rgba(23,21,15,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.7),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -1.46;
    mesh.renderOrder = -1;
    return mesh;
  }
  scene.add(makeShadow());

  const tagEls = new Map();
  for (const lobe of LOBES) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'tag is-hidden' + (lobe.accent ? ' is-accent' : '');
    el.dataset.lobe = lobe.id;
    el.innerHTML =
      '<span class="tag__dot"></span><span class="tag__text">' +
      lobe.index + ' ' + lobe.short + '</span>';
    el.addEventListener('click', (event) => {
      if (event.detail === 0) lastFocus = el;
      select(lobe.id);
    });
    el.addEventListener('pointerenter', () => {
      if (!coarse) setHover(lobe.id);
    });
    el.addEventListener('pointerleave', () => setHover(null));
    tags.append(el);
    tagEls.set(lobe.id, el);
  }

  const indexButtons = new Map();
  for (const lobe of LOBES) {
    if (!lobe.inIndex) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.lobe = lobe.id;
    b.innerHTML = '<span class="n">' + lobe.index + '</span><span>' + lobe.short + '</span>';
    b.addEventListener('click', (event) => {
      lastFocus = b;
      select(lobe.id);
      if (event.detail === 0) closeBtn.focus({ preventScroll: true });
    });
    indexNav.append(b);
    indexButtons.set(lobe.id, b);
  }
  const hippoBtn = indexButtons.get('hippocampus');
  if (hippoBtn) hippoBtn.hidden = true;

  function paint() {
    for (const [id, entry] of brain.lobes) {
      const active = state.active === id;
      const dim = state.active !== null && !active;
      const hover = state.hovered === id && !active;

      for (const mesh of entry.meshes) {
        const color = entry.color.clone();
        if (active) color.lerp(ACCENT, 0.14);
        else if (dim) color.lerp(BONE, state.xray ? 0.45 : 0.3);
        else if (hover) color.lerp(ACCENT, 0.07);
        mesh.material.color.copy(color);

        if (mesh.material.transparent !== state.xray) {
          mesh.material.transparent = state.xray;
          mesh.material.needsUpdate = true;
        }
        mesh.material.opacity = state.xray ? (active ? 0.55 : hover ? 0.36 : 0.26) : 1;
        mesh.material.depthWrite = !state.xray;
        mesh.scale.setScalar(active ? 1.012 : 1);
      }
    }

    brain.inner.visible = state.xray;
    if (state.xray) {
      const c = brain.innerColor.clone();
      if (state.active === 'hippocampus') c.lerp(ACCENT, 0.2);
      else if (state.hovered === 'hippocampus') c.lerp(ACCENT, 0.1);
      for (const mesh of brain.innerMeshes) mesh.material.color.copy(c);
    }
  }

  function setHover(id) {
    if (state.hovered === id) return;
    state.hovered = id;
    canvas.classList.toggle('is-hover', Boolean(id));
    paint();
  }

  function setIndexActive(id) {
    for (const [lobeId, b] of indexButtons) {
      const on = lobeId === id;
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
  }

  function openPanel(lobe) {
    panelId.textContent = lobe.index + ' / ' + lobe.name;
    panelKicker.textContent = lobe.tag;
    panelTitle.textContent = lobe.title;
    panelBody.textContent = lobe.body;
    panelList.textContent = '';
    lobe.items.forEach((item, i) => {
      const li = document.createElement('li');
      const n = document.createElement('span');
      n.textContent = String(i + 1).padStart(2, '0');
      const text = document.createElement('span');
      text.textContent = item;
      li.append(n, text);
      panelList.append(li);
    });
    panel.classList.toggle('is-accent', Boolean(lobe.accent));
    panel.inert = false;
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-open');
    panel.scrollTop = 0;
  }

  function closePanel() {
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;
    document.body.classList.remove('is-open');
  }

  function flyTo(cam, target, duration) {
    const to = new THREE.Vector3(...cam).multiplyScalar(viewScale);
    const toT = new THREE.Vector3(...target);
    if (reduceMotion) {
      camera.position.copy(to);
      controls.target.copy(toT);
      controls.update();
      return;
    }
    flight = {
      from: camera.position.clone(),
      to,
      fromT: controls.target.clone(),
      toT,
      t: 0,
      d: duration || 0.95,
    };
    controls.autoRotate = false;
  }

  function select(id) {
    const lobe = LOBES.find((l) => l.id === id);
    if (!lobe) return;
    state.active = id;
    state.hovered = null;
    state.idleAt = performance.now();
    paint();
    setIndexActive(id);
    openPanel(lobe);
    flyTo(lobe.camera, lobe.target, 0.95);
  }

  function deselect() {
    if (state.active === null) return;
    state.active = null;
    state.hovered = null;
    paint();
    setIndexActive(null);
    closePanel();
    flyTo(DEFAULTS.camera, DEFAULTS.target, 0.9);
    state.idleAt = performance.now();
  }

  function toggleXray(force) {
    state.xray = typeof force === 'boolean' ? force : !state.xray;
    xrayBtn.setAttribute('aria-pressed', String(state.xray));
    if (hippoBtn) hippoBtn.hidden = !state.xray;
    if (!state.xray && state.active === 'hippocampus') deselect();
    paint();
  }

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function hitAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const passes = state.xray
      ? [brain.innerMeshes, brain.outerMeshes]
      : [brain.outerMeshes];
    for (const list of passes) {
      const hit = raycaster.intersectObjects(list, false)[0];
      if (hit) return hit.object.userData.lobe;
    }
    return null;
  }

  let down = null;
  canvas.addEventListener('pointerdown', (event) => {
    down = { x: event.clientX, y: event.clientY, moved: false };
    state.idleAt = performance.now();
    controls.autoRotate = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    if (down) {
      if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 7) {
        down.moved = true;
      }
      return;
    }
    if (event.pointerType === 'mouse') setHover(hitAt(event.clientX, event.clientY));
  });
  canvas.addEventListener('pointerup', (event) => {
    const wasDown = down;
    down = null;
    state.idleAt = performance.now();
    if (!wasDown || wasDown.moved) return;
    const lobe = hitAt(event.clientX, event.clientY);
    if (lobe) select(lobe);
    else deselect();
  });
  canvas.addEventListener('pointerleave', () => {
    down = null;
    setHover(null);
  });

  closeBtn.addEventListener('click', () => {
    deselect();
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  });
  xrayBtn.addEventListener('click', () => toggleXray());
  spinBtn.addEventListener('click', () => {
    state.spin = !state.spin;
    spinBtn.setAttribute('aria-pressed', String(state.spin));
    if (!state.spin) controls.autoRotate = false;
    state.idleAt = performance.now();
  });
  resetBtn.addEventListener('click', () => {
    if (state.xray) toggleXray(false);
    if (state.active !== null) deselect();
    else flyTo(DEFAULTS.camera, DEFAULTS.target, 0.9);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.active !== null) {
      deselect();
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }
  });

  const anchorWorld = new THREE.Vector3();
  const normalWorld = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const projectedCenter = new THREE.Vector3();
  const centerWorld = new THREE.Vector3();
  const camDir = new THREE.Vector3();

  function updateLabels() {
    brain.group.updateMatrixWorld();
    centerWorld.copy(brain.center).applyMatrix4(brain.group.matrixWorld);
    camDir.copy(camera.position).sub(centerWorld).normalize();
    projectedCenter.copy(centerWorld).project(camera);

    const w = window.innerWidth;
    const h = window.innerHeight;
    const cx = (projectedCenter.x * 0.5 + 0.5) * w;
    const cy = (-projectedCenter.y * 0.5 + 0.5) * h;
    const placed = [];

    const active = LOBES.find((lobe) => lobe.id === state.active);
    const ordered = active
      ? [active, ...LOBES.filter((lobe) => lobe.id !== active.id)]
      : LOBES;

    for (const lobe of ordered) {
      const el = tagEls.get(lobe.id);
      let show = true;
      if (lobe.inner && !state.xray) show = false;

      anchorWorld.copy(brain.anchors[lobe.id]).applyMatrix4(brain.group.matrixWorld);
      normalWorld.copy(anchorWorld).sub(centerWorld).normalize();
      if (show && normalWorld.dot(camDir) < 0.04) show = false;

      projected.copy(anchorWorld).project(camera);
      if (projected.z > 1) show = false;

      let x = 0;
      let y = 0;
      if (show) {
        x = (projected.x * 0.5 + 0.5) * w;
        y = (-projected.y * 0.5 + 0.5) * h;

        const dx = x - cx;
        const dy = y - cy;
        const len = Math.hypot(dx, dy) || 1;
        x += (dx / len) * 24;
        y += (dy / len) * 24;

        x = Math.min(Math.max(x, 44), w - 44);
        y = Math.min(Math.max(y, 44), h - 44);

        for (const p of placed) {
          if (Math.abs(p.x - x) < 112 && Math.abs(p.y - y) < 24) {
            show = false;
            break;
          }
        }
      }

      if (show) {
        placed.push({ x, y });
        el.style.transform =
          'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%)';
        el.classList.toggle('is-flip', x > w * 0.62);
      }
      el.classList.toggle('is-hidden', !show);
      el.classList.toggle('is-active', state.active === lobe.id);
    }
  }

  function enter() {
    if (enteredOnce) return;
    enteredOnce = true;
    state.entered = true;
    state.idleAt = performance.now();
    intro.classList.add('is-gone');
    intro.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      intro.style.display = 'none';
    }, 720);
    if (!reduceMotion) {
      camera.position.multiplyScalar(1.06);
      flyTo(DEFAULTS.camera, DEFAULTS.target, 1.4);
    }
    boot.classList.add('is-gone');
  }
  enterBtn.addEventListener('click', enter);

  const params = new URLSearchParams(window.location.search);
  if (params.has('buka') || params.has('lobe')) enter();
  const startLobe = params.get('lobe');
  if (startLobe && LOBES.some((lobe) => lobe.id === startLobe)) select(startLobe);
  if (params.get('rontgen') === '1') toggleXray(true);

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.6 : 2));
    renderer.setSize(w, h, false);

    const next = w / h < 0.82 ? 1.5 : 1;
    if (next !== viewScale) {
      if (!flight) {
        const offset = camera.position
          .clone()
          .sub(controls.target)
          .multiplyScalar(next / viewScale);
        camera.position.copy(controls.target).add(offset);
      }
      viewScale = next;
    }
  }
  window.addEventListener('resize', onResize);

  const clock = new THREE.Clock();
  let elapsed = 0;

  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    if (flight) {
      flight.t += dt;
      const k = Math.min(1, flight.t / flight.d);
      const e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(flight.from, flight.to, e);
      controls.target.lerpVectors(flight.fromT, flight.toT, e);
      camera.lookAt(controls.target);
      if (k >= 1) {
        flight = null;
        controls.update();
      }
    } else {
      controls.update();
    }

    if (state.entered && !state.active && !flight && state.spin) {
      if (performance.now() - state.idleAt > 2800) controls.autoRotate = true;
    } else {
      controls.autoRotate = false;
    }

    if (!reduceMotion) {
      brain.group.position.y = Math.sin(elapsed * 0.62) * 0.012;
      brain.group.scale.setScalar(1 + Math.sin(elapsed * 0.62 + 0.6) * 0.0035);
    }

    updateLabels();
    renderer.render(scene, camera);
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    showFallback();
  });

  paint();
  renderer.render(scene, camera);
  boot.classList.add('is-gone');
  tick();
}

start();
