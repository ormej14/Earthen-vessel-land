import * as THREE from "three";

const PROFILE = [
  [0.0, -1.46],
  [0.4, -1.44],
  [0.66, -1.26],
  [0.9, -0.92],
  [1.04, -0.48],
  [1.08, -0.02],
  [1.0, 0.38],
  [0.82, 0.7],
  [0.56, 0.92],
  [0.4, 1.08],
  [0.38, 1.22],
  [0.54, 1.34],
  [0.5, 1.42],
  [0.26, 1.46],
  [0.0, 1.46],
];

function amphoraPoints() {
  const curve = new THREE.CatmullRomCurve3(
    PROFILE.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    "centripetal",
  );
  return curve.getPoints(48).map((point) => new THREE.Vector2(Math.max(0, point.x), point.y));
}

function addClayGrain(ctx, size) {
  for (let i = 0; i < 14000; i += 1) {
    const x = (i * 73) % size;
    const y = (i * 149) % size;
    const tone = 150 + ((i * 17) % 70);
    ctx.fillStyle = `rgba(${tone}, ${Math.round(tone * 0.52)}, ${Math.round(tone * 0.32)}, 0.16)`;
    ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 3 === 0 ? 1 : 0));
  }
}

function makeClayTexture(withBands) {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#c65a34";
  ctx.fillRect(0, 0, size, size);
  addClayGrain(ctx, size);

  if (withBands) {
    const points = amphoraPoints();
    let shoulderIndex = 0;
    let best = Infinity;
    points.forEach((point, index) => {
      const delta = Math.abs(point.y - 0.7);
      if (delta < best) {
        best = delta;
        shoulderIndex = index;
      }
    });
    const shoulderY = (1 - shoulderIndex / (points.length - 1)) * size;
    const bandTop = shoulderY - 42;
    const bandHeight = 84;

    ctx.fillStyle = "#8d341c";
    ctx.fillRect(0, bandTop, size, bandHeight);
    ctx.fillStyle = "#f0d2a4";
    ctx.fillRect(0, bandTop, size, 8);
    ctx.fillRect(0, bandTop + bandHeight - 8, size, 8);

    const teeth = 18;
    const step = size / teeth;
    const drawZigzag = (top, bottom) => {
      ctx.beginPath();
      for (let i = 0; i <= teeth; i += 1) {
        const x = i * step;
        const y = i % 2 === 0 ? top : bottom;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    ctx.strokeStyle = "#f6e2bc";
    ctx.lineWidth = 12;
    ctx.lineJoin = "miter";
    ctx.lineCap = "butt";
    drawZigzag(bandTop + 18, bandTop + bandHeight - 18);

    ctx.strokeStyle = "#4e1c10";
    ctx.lineWidth = 4;
    drawZigzag(bandTop + 18, bandTop + bandHeight - 18);

    let neckIndex = 0;
    best = Infinity;
    points.forEach((point, index) => {
      const delta = Math.abs(point.y - 1.22);
      if (delta < best) {
        best = delta;
        neckIndex = index;
      }
    });
    const neckY = (1 - neckIndex / (points.length - 1)) * size;
    ctx.fillStyle = "#7a2c18";
    ctx.fillRect(0, neckY - 10, size, 20);
    ctx.fillStyle = "#f0d2a4";
    ctx.fillRect(0, neckY - 4, size, 8);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function makeHandle(side) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.3, 1.14, 0),
    new THREE.Vector3(side * 0.98, 1.0, 0),
    new THREE.Vector3(side * 1.2, 0.56, 0),
    new THREE.Vector3(side * 0.96, 0.26, 0),
    new THREE.Vector3(side * 0.58, 0.5, 0),
  ]);
  return new THREE.TubeGeometry(curve, 28, 0.1, 16, false);
}

function readScrollY() {
  return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
}

export function startVessel(canvas, fallback) {
  const probe = document.createElement("canvas");
  const gl =
    probe.getContext("webgl2") || probe.getContext("webgl") || probe.getContext("experimental-webgl");
  if (!gl) {
    canvas.hidden = true;
    fallback.hidden = false;
    return;
  }

  canvas.hidden = false;
  fallback.hidden = true;
  canvas.width = Math.max(1, canvas.clientWidth || 320);
  canvas.height = Math.max(1, canvas.clientHeight || 320);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
    failIfMajorPerformanceCaveat: false,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  camera.position.set(0, 0.12, 6.1);

  scene.add(new THREE.AmbientLight(0xffffff, 1.48));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.25);
  key.position.set(-3.6, 4.4, 2.8);
  scene.add(key);

  const clay = new THREE.MeshPhongMaterial({
    map: makeClayTexture(true),
    color: 0xffffff,
    flatShading: false,
    shininess: 6,
    specular: 0x3a2218,
  });
  const handleClay = new THREE.MeshPhongMaterial({
    map: makeClayTexture(false),
    color: 0xffffff,
    flatShading: false,
    shininess: 6,
    specular: 0x3a2218,
  });

  const vessel = new THREE.Group();
  vessel.add(
    new THREE.Mesh(new THREE.LatheGeometry(amphoraPoints(), 48), clay),
    new THREE.Mesh(makeHandle(-1), handleClay),
    new THREE.Mesh(makeHandle(1), handleClay),
  );
  vessel.position.y = -0.08;
  scene.add(vessel);

  let idle = 0;
  let dragRotation = 0;
  let dragVelocity = 0;
  let dragging = false;
  let lastX = 0;
  let pointerGesture = false;
  let scrollY = readScrollY();
  let frame = 0;

  const resize = () => {
    const width = Math.max(1, canvas.clientWidth || 320);
    const height = Math.max(1, canvas.clientHeight || 320);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const tick = () => {
    scrollY = readScrollY();
    idle += 0.012;
    if (!dragging) {
      dragRotation += dragVelocity;
      dragVelocity *= 0.94;
      if (Math.abs(dragVelocity) < 0.0002) dragVelocity = 0;
    }
    vessel.rotation.y = idle + scrollY * 0.012 + dragRotation;
    vessel.rotation.x = Math.sin(scrollY * 0.002) * 0.12;
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  };

  const beginDrag = (x) => {
    dragging = true;
    lastX = x;
    dragVelocity = 0;
  };
  const moveDrag = (x) => {
    if (!dragging) return;
    const dx = x - lastX;
    lastX = x;
    dragRotation += dx * 0.014;
    dragVelocity = dx * 0.014;
  };
  const endDrag = () => {
    dragging = false;
    pointerGesture = false;
  };

  canvas.addEventListener("pointerdown", (event) => {
    pointerGesture = true;
    beginDrag(event.clientX);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    moveDrag(event.clientX);
  });
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener(
    "touchstart",
    (event) => {
      if (pointerGesture || !event.changedTouches[0]) return;
      beginDrag(event.changedTouches[0].clientX);
    },
    { passive: true },
  );
  canvas.addEventListener(
    "touchmove",
    (event) => {
      if (pointerGesture || !dragging || !event.changedTouches[0]) return;
      moveDrag(event.changedTouches[0].clientX);
    },
    { passive: true },
  );
  canvas.addEventListener("touchend", endDrag, { passive: true });
  canvas.addEventListener("touchcancel", endDrag, { passive: true });

  const onScroll = () => {
    scrollY = readScrollY();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("scroll", onScroll, { passive: true });

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  });
  window.addEventListener("pageshow", () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  });

  resize();
  frame = requestAnimationFrame(tick);
}
