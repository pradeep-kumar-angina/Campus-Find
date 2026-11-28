import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function createRoundedBoxGeometry(width, height, depth, radius = 0.08, smoothness = 4) {
  const shape = new THREE.Shape();
  const eps = 0.00001;
  const r = Math.min(radius - eps, width * 0.45, height * 0.45);
  const w = width / 2 - r;
  const h = height / 2 - r;

  shape.absarc(-w, -h, r, Math.PI, Math.PI * 1.5, false);
  shape.absarc(w, -h, r, Math.PI * 1.5, Math.PI * 2, false);
  shape.absarc(w, h, r, 0, Math.PI * 0.5, false);
  shape.absarc(-w, h, r, Math.PI * 0.5, Math.PI, false);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - radius * 2),
    bevelEnabled: true,
    bevelSegments: smoothness,
    steps: 1,
    bevelSize: r,
    bevelThickness: radius,
  });
  geo.center();
  return geo;
}

function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
  grad.addColorStop(0, 'rgba(3, 6, 12, 0.72)');
  grad.addColorStop(0.55, 'rgba(3, 6, 12, 0.3)');
  grad.addColorStop(1, 'rgba(3, 6, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIdCardTexture(maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, '#162235');
  grad.addColorStop(1, '#202b3c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Header band
  ctx.fillStyle = '#0d131f';
  ctx.fillRect(0, 0, 512, 68);
  ctx.fillStyle = '#527da8';
  ctx.fillRect(0, 68, 512, 4);

  ctx.fillStyle = '#f5f7fa';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('SAI UNIVERSITY', 32, 43);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 15px sans-serif';
  ctx.fillText('STUDENT IDENTITY CARD', 300, 42);

  // Portrait placeholder geometry
  ctx.fillStyle = '#111925';
  ctx.strokeStyle = '#527da8';
  ctx.lineWidth = 3;
  ctx.fillRect(36, 102, 118, 144);
  ctx.strokeRect(36, 102, 118, 144);

  ctx.fillStyle = '#527da8';
  ctx.beginPath();
  ctx.arc(95, 152, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(95, 224, 38, Math.PI, 0);
  ctx.fill();

  // Details lines
  ctx.fillStyle = '#f5f7fa';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('AARAV SHARMA', 180, 134);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 16px sans-serif';
  ctx.fillText('B.Tech Computer Science', 180, 164);
  ctx.fillStyle = '#7aa7d6';
  ctx.font = '600 16px monospace';
  ctx.fillText('ID: SU2026CSE014', 180, 198);

  // Smart chip
  ctx.fillStyle = '#d4a359';
  ctx.fillRect(180, 222, 46, 32);

  // Barcode strips
  ctx.fillStyle = '#cbd5e1';
  for (let x = 252; x < 468; x += 9) {
    const w = (x % 18 === 0) ? 4 : 2;
    ctx.fillRect(x, 224, w, 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPhoneScreenTexture(maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 256, 512);
  grad.addColorStop(0, '#0d131f');
  grad.addColorStop(0.55, '#192a42');
  grad.addColorStop(1, '#0d131f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = 'rgba(82, 125, 168, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 250, 96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f5f7fa';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('09:42', 128, 138);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 15px sans-serif';
  ctx.fillText('SAI UNIVERSITY PORTAL', 128, 172);

  ctx.fillStyle = 'rgba(32, 43, 60, 0.9)';
  ctx.fillRect(28, 286, 200, 64);
  ctx.strokeStyle = '#527da8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 286, 200, 64);

  ctx.fillStyle = '#f5f7fa';
  ctx.font = '600 13px sans-serif';
  ctx.fillText('Lost & Found Alert', 128, 313);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 11px sans-serif';
  ctx.fillText('Match found · Block A', 128, 333);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function buildBackpackGroup() {
  const group = new THREE.Group();
  const nylonBlack = new THREE.MeshStandardMaterial({
    color: 0x151b26,
    roughness: 0.78,
    metalness: 0.08,
  });
  const leatherTrim = new THREE.MeshStandardMaterial({
    color: 0x1e2636,
    roughness: 0.56,
    metalness: 0.14,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x0d121c,
    roughness: 0.85,
    metalness: 0.05,
  });
  const brushedSteel = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.22,
    metalness: 0.94,
  });
  const crestBlue = new THREE.MeshStandardMaterial({
    color: 0x527da8,
    roughness: 0.42,
    metalness: 0.3,
  });

  // 1. Primary pack body
  const shell = new THREE.Mesh(createRoundedBoxGeometry(1.36, 1.72, 0.68, 0.2), nylonBlack);
  shell.castShadow = true;
  shell.receiveShadow = true;
  group.add(shell);

  // 2. Sculpted leatherette base boot
  const boot = new THREE.Mesh(createRoundedBoxGeometry(1.34, 0.34, 0.69, 0.11), leatherTrim);
  boot.position.set(0, -0.7, 0);
  boot.castShadow = true;
  group.add(boot);

  // 3. Front zippered organizer pocket
  const pocket = new THREE.Mesh(createRoundedBoxGeometry(1.04, 0.84, 0.24, 0.1), nylonBlack);
  pocket.position.set(0, -0.2, 0.32);
  pocket.castShadow = true;
  group.add(pocket);

  // 4. Upper quick-access flap hood
  const topFlap = new THREE.Mesh(createRoundedBoxGeometry(1.12, 0.34, 0.24, 0.09), leatherTrim);
  topFlap.position.set(0, 0.54, 0.24);
  topFlap.castShadow = true;
  group.add(topFlap);

  // 5. Top carry handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.044, 14, 28, Math.PI), leatherTrim);
  handle.position.set(0, 0.86, -0.04);
  group.add(handle);

  // 6 & 7. Contoured shoulder straps
  const strapGeo = new THREE.TorusGeometry(0.52, 0.055, 12, 26, Math.PI * 0.88);
  const leftStrap = new THREE.Mesh(strapGeo, strapMat);
  leftStrap.rotation.y = Math.PI / 2;
  leftStrap.rotation.z = -Math.PI * 0.44;
  leftStrap.position.set(-0.38, 0.04, -0.34);
  group.add(leftStrap);

  const rightStrap = leftStrap.clone();
  rightStrap.position.x = 0.38;
  group.add(rightStrap);

  // 8 & 9. Brushed steel zippers + pulls
  const mainZip = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.032, 0.032), brushedSteel);
  mainZip.position.set(0, 0.12, 0.45);
  group.add(mainZip);

  const zipPull = new THREE.Mesh(createRoundedBoxGeometry(0.055, 0.13, 0.025, 0.01), brushedSteel);
  zipPull.position.set(0.24, 0.07, 0.47);
  group.add(zipPull);

  // 10. Steel-blue Sai University crest badge
  const patch = new THREE.Mesh(createRoundedBoxGeometry(0.3, 0.14, 0.03, 0.018), crestBlue);
  patch.position.set(0.28, -0.36, 0.45);
  group.add(patch);

  group.scale.setScalar(1.06);
  group.userData = {
    label: 'Black University Backpack',
    category: 'Bags',
    basePos: new THREE.Vector3(0.02, 0.12, 0.18),
    baseRot: new THREE.Euler(0.08, -0.34, 0.03),
    phase: 0.0,
    rotSpeed: 0.2,
  };
  return group;
}

function buildHeadphonesGroup() {
  const group = new THREE.Group();
  const matteBlack = new THREE.MeshStandardMaterial({
    color: 0x161d29,
    roughness: 0.44,
    metalness: 0.3,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0x0c1018,
    roughness: 0.84,
    metalness: 0.05,
  });
  const brushedSteel = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.95,
  });
  const blueRim = new THREE.MeshStandardMaterial({
    color: 0x527da8,
    roughness: 0.32,
    metalness: 0.62,
  });

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.064, 16, 40, Math.PI), cushionMat);
  band.position.y = 0.12;
  band.castShadow = true;
  group.add(band);

  [-0.56, 0.56].forEach((x) => {
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 12), brushedSteel);
    yoke.position.set(x, -0.02, 0);
    group.add(yoke);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 30), matteBlack);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(x * 0.96, -0.2, 0);
    cup.castShadow = true;
    group.add(cup);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.013, 10, 28), blueRim);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(x > 0 ? x + 0.052 : x - 0.052, -0.2, 0);
    group.add(ring);

    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.065, 14, 26), cushionMat);
    pad.rotation.y = Math.PI / 2;
    pad.position.set(x > 0 ? x - 0.1 : x + 0.1, -0.2, 0);
    group.add(pad);
  });

  group.scale.setScalar(0.76);
  group.userData = {
    label: 'Wireless Headphones',
    category: 'Electronics',
    basePos: new THREE.Vector3(1.52, 1.02, -0.28),
    baseRot: new THREE.Euler(0.16, -0.45, 0.1),
    phase: 1.2,
    rotSpeed: 0.26,
  };
  return group;
}

function buildIdCardGroup(maxAnisotropy) {
  const group = new THREE.Group();
  const cardMat = new THREE.MeshStandardMaterial({
    color: 0x202b3c,
    roughness: 0.36,
    metalness: 0.18,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: createIdCardTexture(maxAnisotropy),
    roughness: 0.32,
    metalness: 0.08,
  });
  const clipMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.2,
    metalness: 0.94,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x527da8,
    roughness: 0.72,
    metalness: 0.08,
  });

  // 1. PVC card core
  const body = new THREE.Mesh(createRoundedBoxGeometry(0.95, 0.6, 0.032, 0.03), cardMat);
  body.castShadow = true;
  group.add(body);

  // 2. Printed front graphic
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.56), faceMat);
  face.position.z = 0.017;
  group.add(face);

  // 3. Chrome lanyard clip
  const clip = new THREE.Mesh(createRoundedBoxGeometry(0.14, 0.12, 0.05, 0.015), clipMat);
  clip.position.set(0, 0.34, 0);
  group.add(clip);

  // 4. Lanyard loop
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 24, Math.PI * 1.15), strapMat);
  loop.position.set(0, 0.48, 0);
  loop.rotation.z = -Math.PI * 0.075;
  group.add(loop);

  group.scale.setScalar(0.84);
  group.userData = {
    label: 'Student ID Card',
    category: 'Identity cards',
    basePos: new THREE.Vector3(-1.38, 1.08, -0.15),
    baseRot: new THREE.Euler(0.1, 0.36, -0.12),
    phase: 2.1,
    rotSpeed: 0.24,
  };
  return group;
}

function buildSmartphoneGroup(maxAnisotropy) {
  const group = new THREE.Group();
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.92,
  });
  const screenMat = new THREE.MeshPhysicalMaterial({
    map: createPhoneScreenTexture(maxAnisotropy),
    emissive: 0x1b304d,
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x080c14,
    roughness: 0.15,
    metalness: 0.85,
  });

  const chassis = new THREE.Mesh(createRoundedBoxGeometry(0.56, 1.14, 0.06, 0.05), titaniumMat);
  chassis.castShadow = true;
  group.add(chassis);

  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.05, 0.014), screenMat);
  screen.position.z = 0.032;
  group.add(screen);

  const camIsland = new THREE.Mesh(createRoundedBoxGeometry(0.18, 0.2, 0.03, 0.02), titaniumMat);
  camIsland.position.set(-0.12, 0.35, -0.04);
  group.add(camIsland);

  [
    [-0.15, 0.4],
    [-0.15, 0.31],
    [-0.08, 0.355],
  ].forEach(([lx, ly]) => {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 16), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(lx, ly, -0.055);
    group.add(lens);
  });

  group.scale.setScalar(0.76);
  group.userData = {
    label: 'Smartphone',
    category: 'Electronics',
    basePos: new THREE.Vector3(-1.58, 0.02, 0.26),
    baseRot: new THREE.Euler(-0.08, 0.44, 0.09),
    phase: 3.1,
    rotSpeed: 0.22,
  };
  return group;
}

function buildKeysGroup() {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    roughness: 0.22,
    metalness: 0.94,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.95,
  });
  const fobMat = new THREE.MeshStandardMaterial({
    color: 0x202b3c,
    roughness: 0.65,
    metalness: 0.12,
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 12, 28), steelMat);
  ring.position.y = 0.24;
  ring.castShadow = true;
  group.add(ring);

  const fob = new THREE.Mesh(createRoundedBoxGeometry(0.24, 0.42, 0.05, 0.04), fobMat);
  fob.position.set(-0.22, -0.08, 0.02);
  fob.rotation.z = 0.32;
  group.add(fob);

  const key1 = new THREE.Group();
  const bow1 = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 18), brassMat);
  const shaft1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.022), brassMat);
  shaft1.position.y = -0.28;
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.022), brassMat);
  tooth1.position.set(0.045, -0.4, 0);
  key1.add(bow1, shaft1, tooth1);
  key1.position.set(0.04, 0.04, 0);
  key1.rotation.z = -0.18;
  group.add(key1);

  const key2 = key1.clone();
  key2.traverse((m) => {
    if (m.isMesh) m.material = steelMat;
  });
  key2.position.set(0.16, 0.02, -0.04);
  key2.rotation.z = -0.48;
  group.add(key2);

  group.scale.setScalar(0.84);
  group.userData = {
    label: 'Metallic Keys',
    category: 'Keys',
    basePos: new THREE.Vector3(1.42, -0.78, 0.38),
    baseRot: new THREE.Euler(0.18, -0.34, -0.14),
    phase: 4.0,
    rotSpeed: 0.25,
  };
  return group;
}

function buildBooksGroup() {
  const group = new THREE.Group();
  const coverBlue = new THREE.MeshStandardMaterial({
    color: 0x243b55,
    roughness: 0.68,
    metalness: 0.1,
  });
  const coverSlate = new THREE.MeshStandardMaterial({
    color: 0x3b597d,
    roughness: 0.62,
    metalness: 0.14,
  });
  const pagesMat = new THREE.MeshStandardMaterial({
    color: 0xe6e1d6,
    roughness: 0.88,
    metalness: 0.02,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x7aa7d6,
    roughness: 0.5,
    metalness: 0.15,
  });

  // Bottom book
  const b1Cover = new THREE.Mesh(createRoundedBoxGeometry(1.06, 0.18, 0.78, 0.025), coverBlue);
  b1Cover.castShadow = true;
  b1Cover.receiveShadow = true;
  group.add(b1Cover);

  const b1Pages = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.13, 0.72), pagesMat);
  b1Pages.position.x = 0.025;
  group.add(b1Pages);

  // Top slightly rotated textbook
  const b2Group = new THREE.Group();
  const b2Cover = new THREE.Mesh(createRoundedBoxGeometry(0.94, 0.15, 0.7, 0.022), coverSlate);
  b2Cover.castShadow = true;
  b2Group.add(b2Cover);

  const b2Pages = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.11, 0.64), pagesMat);
  b2Pages.position.x = 0.025;
  b2Group.add(b2Pages);

  const spineBand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.155, 0.71), ribbonMat);
  spineBand.position.x = -0.34;
  b2Group.add(spineBand);

  b2Group.position.set(0.04, 0.17, 0.02);
  b2Group.rotation.y = 0.24;
  group.add(b2Group);

  group.scale.setScalar(0.82);
  group.userData = {
    label: 'Academic Textbooks',
    category: 'Books',
    basePos: new THREE.Vector3(-1.22, -1.02, -0.15),
    baseRot: new THREE.Euler(0.16, 0.45, -0.05),
    phase: 5.0,
    rotSpeed: 0.18,
  };
  return group;
}

export function initHeroThreeScene(containerId, captionId) {
  const container = document.getElementById(containerId);
  const captionEl = document.getElementById(captionId);
  if (!container) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const probeCanvas = document.createElement('canvas');
  const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  if (!probeGl) {
    container.innerHTML = `
      <div class="scene-fallback">
        <img src="/assets/images/backpack.jpg" alt="Black Campus Backpack Showcase" style="max-height:280px;border-radius:14px;border:1px solid #2c394b;margin-bottom:1rem;" referrerpolicy="no-referrer">
        <p style="margin:0;font-size:0.9rem;">Explore lost and found belongings across Sai University.</p>
      </div>`;
    return;
  }

  let isSoftwareGl = false;
  try {
    const ext = probeGl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER;
    const gpuName = String(probeGl.getParameter(param) || '');
    isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuName);
    probeGl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    isSoftwareGl = false;
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0d131f, 0.035);

  const width = container.clientWidth || 600;
  const height = container.clientHeight || 540;
  const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 80);
  camera.position.set(0, 0.35, 6.25);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // Studio 3-point lighting with subtle blue rim + soft spotlight shadows
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0d131f, 0.72);
  scene.add(hemiLight);

  const spotLight = new THREE.SpotLight(0xfff8ef, 36, 22, Math.PI / 4.2, 0.6, 1.8);
  spotLight.position.set(3.2, 5.4, 4.8);
  spotLight.castShadow = !isSoftwareGl;
  spotLight.shadow.mapSize.set(1024, 1024);
  spotLight.shadow.bias = -0.0005;
  spotLight.shadow.normalBias = 0.02;
  scene.add(spotLight);
  scene.add(spotLight.target);

  const rimLight = new THREE.DirectionalLight(0x527da8, 1.55);
  rimLight.position.set(-4.2, 2.2, -4.5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0x7aa7d6, 0.55);
  fillLight.position.set(4.5, -0.5, -2.5);
  scene.add(fillLight);

  // Dark matte stage pedestal + subtle concentric stage ring + contact shadow
  const stageMat = new THREE.MeshStandardMaterial({
    color: 0x111925,
    roughness: 0.74,
    metalness: 0.2,
  });
  const stageDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.0, 0.14, 56), stageMat);
  stageDisc.position.set(0, -1.62, 0);
  stageDisc.receiveShadow = true;
  scene.add(stageDisc);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x527da8,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });
  [2.15, 2.65].forEach((r) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.015, 64), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, -1.535, 0);
    scene.add(ring);
  });

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.6),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, -1.53, 0.05);
  scene.add(shadowPlane);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const itemGroups = [
    buildBackpackGroup(),
    buildHeadphonesGroup(),
    buildIdCardGroup(maxAniso),
    buildSmartphoneGroup(maxAniso),
    buildKeysGroup(),
    buildBooksGroup(),
  ];

  itemGroups.forEach((g) => {
    g.position.copy(g.userData.basePos);
    g.rotation.copy(g.userData.baseRot);
    g.userData.baseScale = g.scale.x;
    worldGroup.add(g);
  });

  const pointer = new THREE.Vector2(0, 0);
  const targetParallax = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  let hoveredGroup = null;
  let lastRaycast = 0;

  renderer.domElement.addEventListener('pointermove', (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    targetParallax.set(pointer.x * 0.16, pointer.y * 0.1);

    const now = performance.now();
    if (now - lastRaycast < 60) return;
    lastRaycast = now;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(itemGroups, true);
    if (hits.length > 0) {
      let obj = hits[0].object;
      while (obj.parent && !itemGroups.includes(obj)) obj = obj.parent;
      hoveredGroup = itemGroups.includes(obj) ? obj : null;
      renderer.domElement.style.cursor = hoveredGroup ? 'pointer' : 'default';
      if (hoveredGroup && captionEl) {
        captionEl.textContent = `${hoveredGroup.userData.label} · Click to explore ${hoveredGroup.userData.category}`;
      }
    } else {
      hoveredGroup = null;
      renderer.domElement.style.cursor = 'default';
      if (captionEl) {
        captionEl.textContent = 'Interactive 3D Showcase · Click any item to filter listings';
      }
    }
  });

  renderer.domElement.addEventListener('pointerleave', () => {
    targetParallax.set(0, 0);
    hoveredGroup = null;
    renderer.domElement.style.cursor = 'default';
    if (captionEl) {
      captionEl.textContent = 'Interactive 3D Showcase · Click any item to filter listings';
    }
  });

  renderer.domElement.addEventListener('click', () => {
    if (hoveredGroup?.userData?.category) {
      window.location.href = `/browse-items.html?category=${encodeURIComponent(hoveredGroup.userData.category)}`;
    }
  });

  const onResize = () => {
    const w = container.clientWidth || 600;
    const h = container.clientHeight || 540;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  const clock = new THREE.Clock();
  let frameId = 0;
  let disposed = false;

  function afterDraw(cb) {
    const gl = renderer.getContext();
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function renderFrame() {
    if (disposed) return;
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    if (!reducedMotion) {
      worldGroup.rotation.y = THREE.MathUtils.damp(worldGroup.rotation.y, targetParallax.x, 4.5, delta);
      worldGroup.rotation.x = THREE.MathUtils.damp(worldGroup.rotation.x, -targetParallax.y, 4.5, delta);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetParallax.x * 1.15, 3, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.35 + targetParallax.y * 0.65, 3, delta);
      camera.lookAt(0, 0, 0);

      for (const g of itemGroups) {
        const { basePos, baseRot, baseScale, phase, rotSpeed } = g.userData;
        g.position.y = basePos.y + Math.sin(elapsed * 0.85 + phase) * 0.055;
        g.rotation.y = baseRot.y + Math.sin(elapsed * rotSpeed + phase) * 0.18 + (g === hoveredGroup ? 0.25 : 0);
        const targetScale = baseScale * (g === hoveredGroup ? 1.07 : 1.0);
        g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, targetScale, 7, delta));
      }
    }

    renderer.render(scene, camera);

    if (reducedMotion) return;
    if (isSoftwareGl) {
      afterDraw(renderFrame);
    } else {
      frameId = requestAnimationFrame(renderFrame);
    }
  }

  renderFrame();

  window.addEventListener('beforeunload', () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    clearTimeout(frameId);
    window.removeEventListener('resize', onResize);
    renderer.dispose();
  });
}
