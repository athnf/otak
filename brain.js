import * as THREE from 'three';

const SCALE = { x: 0.8, y: 0.84, z: 1.16 };
const GAP = 0.032;

const COLOR = {
  frontal: 0xd8ccb4,
  parietal: 0xccbea3,
  temporal: 0xbaa98c,
  occipital: 0xa9977a,
  cerebellum: 0x9c8c72,
  stem: 0x8a7a62,
  hippocampus: 0xb5765a,
};

const ANCHORS = {
  frontal: [0.2, 0.34, 1.16],
  parietal: [0.1, 1.02, -0.04],
  temporal: [0.94, -0.24, 0.02],
  occipital: [0, 0.18, -1.3],
  cerebellum: [0, -0.78, -1.06],
  stem: [0, -1.3, -0.04],
  hippocampus: [0, -0.1, 0.14],
};

function hash(x, y, z) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function noise(x, y, z) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const u = smooth(x - xi);
  const v = smooth(y - yi);
  const w = smooth(z - zi);

  const c000 = hash(xi, yi, zi);
  const c100 = hash(xi + 1, yi, zi);
  const c010 = hash(xi, yi + 1, zi);
  const c110 = hash(xi + 1, yi + 1, zi);
  const c001 = hash(xi, yi, zi + 1);
  const c101 = hash(xi + 1, yi, zi + 1);
  const c011 = hash(xi, yi + 1, zi + 1);
  const c111 = hash(xi + 1, yi + 1, zi + 1);

  const x00 = c000 + (c100 - c000) * u;
  const x10 = c010 + (c110 - c010) * u;
  const x01 = c001 + (c101 - c001) * u;
  const x11 = c011 + (c111 - c011) * u;
  const y0 = x00 + (x10 - x00) * v;
  const y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}

function fbm(x, y, z) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  for (let i = 0; i < 3; i += 1) {
    sum += amp * noise(x * freq, y * freq, z * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return sum / 0.875;
}

function surfacePoint(d) {
  const n = fbm(d.x * 2.3, d.y * 2.3, d.z * 2.3) - 0.5;
  const detail = fbm(d.x * 4.8 + 3.1, d.y * 4.8, d.z * 4.8) - 0.5;
  const fold =
    Math.sin(d.z * 15 + n * 7) * 0.5 +
    Math.sin(d.x * 11 + d.y * 8) * 0.5;

  let r = 1 + n * 0.24 + detail * 0.06 + fold * 0.035;

  const bulge =
    Math.exp(-(d.z * d.z) * 2.4) *
    Math.max(0, 1 - Math.abs(d.y + 0.2) * 1.5) *
    0.09;
  r += bulge;

  const lateral =
    Math.exp(-Math.pow((d.y + 0.02) / 0.09, 2)) *
    Math.exp(-Math.pow((d.z - 0.05) / 0.32, 2)) *
    Math.abs(d.x) * Math.abs(d.x);
  r -= lateral * 0.05;

  const central =
    Math.exp(-Math.pow((d.z - 0.12) / 0.055, 2)) *
    Math.max(0, d.y) *
    0.045;
  r -= central;

  const p = new THREE.Vector3(d.x * r, d.y * r, d.z * r);
  p.x *= SCALE.x;
  p.y *= SCALE.y;
  p.z *= SCALE.z;

  if (p.y < -0.18) p.y = -0.18 + (p.y + 0.18) * 0.5;
  if (p.z > 0.55) p.x *= 1 - (p.z - 0.55) * 0.3;
  if (p.z < -0.62) p.x *= 1 - (-p.z - 0.62) * 0.2;
  return p;
}

function classify(c) {
  if (c.z < -0.42) return 'occipital';
  if (c.z > 0.24) return 'frontal';
  if (c.y > 0.16) return 'parietal';
  return 'temporal';
}

function makeBlob({ detail, scale, position, color, ridge }) {
  let geo = new THREE.IcosahedronGeometry(1, detail);
  if (geo.index) geo = geo.toNonIndexed();
  const attr = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < attr.count; i += 1) {
    v.fromBufferAttribute(attr, i).normalize();
    let r = 1 + (fbm(v.x * 2.4, v.y * 2.4, v.z * 2.4) - 0.5) * 0.14;
    if (ridge) r += Math.sin(v.y * 24 + v.z * 3) * 0.02;
    attr.setXYZ(i, v.x * r * scale[0], v.y * r * scale[1], v.z * r * scale[2]);
  }

  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({ color, flatShading: true })
  );
  mesh.position.set(position[0], position[1], position[2]);
  return mesh;
}

export function buildBrain(detail) {
  const group = new THREE.Group();
  const buckets = new Map();
  const tmp = new THREE.Vector3();

  let base = new THREE.IcosahedronGeometry(1, detail);
  if (base.index) base = base.toNonIndexed();
  const pos = base.attributes.position;

  for (let i = 0; i < pos.count; i += 3) {
    const pts = [];
    for (let k = 0; k < 3; k += 1) {
      tmp.fromBufferAttribute(pos, i + k).normalize();
      pts.push(surfacePoint(tmp));
    }
    const c = new THREE.Vector3()
      .add(pts[0])
      .add(pts[1])
      .add(pts[2])
      .multiplyScalar(1 / 3);
    const side = c.x >= 0 ? 1 : -1;
    const lobe = classify(c);
    const key = lobe + ':' + side;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { lobe, side, data: [] };
      buckets.set(key, bucket);
    }
    for (const p of pts) {
      const x = Math.max(Math.abs(p.x), GAP) * side;
      bucket.data.push(x, p.y, p.z);
    }
  }
  base.dispose();

  const lobes = new Map();
  for (const id of ['frontal', 'parietal', 'temporal', 'occipital']) {
    lobes.set(id, { color: new THREE.Color(COLOR[id]), meshes: [] });
  }

  for (const bucket of buckets.values()) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(bucket.data, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshLambertMaterial({ color: COLOR[bucket.lobe], flatShading: true })
    );
    mesh.userData.lobe = bucket.lobe;
    group.add(mesh);
    lobes.get(bucket.lobe).meshes.push(mesh);
  }

  const cerebellum = makeBlob({
    detail: detail - 1,
    scale: [0.34, 0.27, 0.32],
    position: [0, -0.6, -0.72],
    color: COLOR.cerebellum,
    ridge: true,
  });
  cerebellum.userData.lobe = 'cerebellum';
  group.add(cerebellum);
  lobes.set('cerebellum', { color: new THREE.Color(COLOR.cerebellum), meshes: [cerebellum] });

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.15, 0.62, 10, 3),
    new THREE.MeshLambertMaterial({ color: COLOR.stem, flatShading: true })
  );
  stem.position.set(0, -1.02, -0.16);
  stem.rotation.x = 0.12;
  stem.userData.lobe = 'stem';

  const pons = makeBlob({
    detail: detail - 1,
    scale: [0.16, 0.11, 0.13],
    position: [0, -0.86, -0.06],
    color: COLOR.stem,
    ridge: false,
  });
  pons.userData.lobe = 'stem';

  group.add(stem, pons);
  lobes.set('stem', { color: new THREE.Color(COLOR.stem), meshes: [stem, pons] });

  const inner = new THREE.Group();
  const innerMat = new THREE.MeshLambertMaterial({
    color: COLOR.hippocampus,
    flatShading: true,
  });
  for (const side of [-1, 1]) {
    const hippo = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.22, 3, 8),
      innerMat
    );
    hippo.position.set(side * 0.24, -0.16, 0.1);
    hippo.rotation.set(0.15, 0, side * 0.55);
    hippo.userData.lobe = 'hippocampus';

    const amygdala = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.062, 1),
      innerMat
    );
    amygdala.position.set(side * 0.3, -0.28, 0.07);
    amygdala.userData.lobe = 'hippocampus';

    inner.add(hippo, amygdala);
  }
  inner.visible = false;

  group.add(inner);

  const anchors = {};
  for (const key of Object.keys(ANCHORS)) {
    anchors[key] = new THREE.Vector3(...ANCHORS[key]);
  }

  const outerMeshes = [];
  for (const entry of lobes.values()) outerMeshes.push(...entry.meshes);

  return {
    group,
    lobes,
    inner,
    innerMeshes: inner.children,
    outerMeshes,
    anchors,
    center: new THREE.Vector3(0, -0.08, 0),
    innerColor: new THREE.Color(COLOR.hippocampus),
  };
}
