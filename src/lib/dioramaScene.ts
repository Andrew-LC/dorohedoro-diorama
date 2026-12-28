import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  DEFAULT_RIGHT_PANE_LINES,
  DIORAMA_HOTSPOTS,
  matchHotspotByObjectName,
  type DioramaHotspot,
} from '../data/dioramaHotspots';
import { createHolographicRig } from './holographicWalls';

export interface DioramaController {
  resetView: () => void;
  toggleAutoRotate: () => boolean;
  focusHotspot: (id: string) => void;
  dispose: () => void;
}

// Default iconic isometric 3/4 framing
const DEFAULT_CAM_POS = new THREE.Vector3(-7.6, 5.9, 9.8);
const DEFAULT_TARGET = new THREE.Vector3(0.05, 1.48, -0.08);

function createSnowflakeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 253, 247, 1.0)');
  grad.addColorStop(0.45, 'rgba(246, 242, 232, 0.82)');
  grad.addColorStop(1.0, 'rgba(240, 234, 222, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function initDioramaScene(
  container: HTMLElement,
  callbacks: {
    onProgress?: (pct: number) => void;
    onLoaded?: (triCount: number) => void;
    onError?: (msg: string) => void;
    onSelectHotspot?: (spot: DioramaHotspot | null) => void;
  }
): DioramaController {
  // 1. Scene & Warm Bookish Espresso-Umber Atmosphere (#1A1614)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1614);
  scene.fog = new THREE.FogExp2(0x1a1614, 0.022);

  // 2. Low-FOV Isometric-Feel Perspective Camera
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(26, width / height, 0.1, 100);
  camera.position.copy(DEFAULT_CAM_POS);

  // 3. Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // 4. Damped OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.copy(DEFAULT_TARGET);
  controls.minDistance = 3.2;
  controls.maxDistance = 22.0;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minPolarAngle = 0.25;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.45;
  controls.update();

  // 5. Bookish Study Reading-Lamp Key + Cool Winter Rim + Cozy Kamakura Hearth Glow
  const hemi = new THREE.HemisphereLight(0xf6eedf, 0x2d241e, 1.08);
  scene.add(hemi);

  // Warm parchment reading-lamp key light from upper front-left
  const keyLight = new THREE.DirectionalLight(0xfff3df, 2.25);
  keyLight.position.set(-4.8, 7.2, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 24;
  keyLight.shadow.camera.left = -4.2;
  keyLight.shadow.camera.right = 4.2;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -2.2;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  // Subtle cool winter-sky back rim light so the snow still feels crisply frosty
  const rimLight = new THREE.DirectionalLight(0xa8c8e8, 1.25);
  rimLight.position.set(3.5, 4.8, -5.5);
  scene.add(rimLight);

  // Cozy flickering amber hearth glow inside the kamakura snow hut!
  const warmLight = new THREE.PointLight(0xff9b40, 3.6, 3.8, 1.5);
  warmLight.position.set(1.42, 1.24, -0.22);
  scene.add(warmLight);

  // 6. Bookish Archival Back-Wall Panes (Left: Manga Bookplate, Right: Dynamic Field Note)
  const holoRig = createHolographicRig(2.58, 1.54, 0.50, 3.22);
  holoRig.updateRightPane(DEFAULT_RIGHT_PANE_LINES, false);
  scene.add(holoRig.group);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      holoRig.redrawLeftPane();
      holoRig.updateRightPane(
        activeHover ? activeHover.paneLines : DEFAULT_RIGHT_PANE_LINES,
        Boolean(activeHover)
      );
    });
  }

  // 7. Abundant Dual-Layer Soft-Bokeh Snowfall (~440 drifting snowflakes!)
  const flakeTex = createSnowflakeTexture();

  interface SnowLayer {
    points: THREE.Points;
    geo: THREE.BufferGeometry;
    mat: THREE.PointsMaterial;
    speeds: Float32Array;
    phases: Float32Array;
    count: number;
    spanX: number;
    spanZ: number;
    minY: number;
    maxY: number;
    sway: number;
  }

  const makeSnowLayer = (
    count: number,
    size: number,
    opacity: number,
    spanX: number,
    spanZ: number,
    minY: number,
    maxY: number,
    speedMin: number,
    speedMax: number,
    sway: number
  ): SnowLayer => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * spanX;
      positions[i * 3 + 1] = minY + Math.random() * (maxY - minY);
      positions[i * 3 + 2] = (Math.random() - 0.5) * spanZ;
      speeds[i] = speedMin + Math.random() * (speedMax - speedMin);
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfffcf5,
      map: flakeTex,
      size,
      transparent: true,
      opacity,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geo, mat);
    points.renderOrder = 4;
    scene.add(points);
    return { points, geo, mat, speeds, phases, count, spanX, spanZ, minY, maxY, sway };
  };

  // Layer A: Fluffy foreground/midground flakes falling generously across the diorama
  const snowMain = makeSnowLayer(260, 0.115, 0.88, 7.6, 5.4, 0.45, 4.4, 0.22, 0.46, 0.16);
  // Layer B: Fine atmospheric flurry across a wider winter space for parallax depth
  const snowFine = makeSnowLayer(180, 0.068, 0.62, 11.5, 8.8, 0.15, 5.2, 0.12, 0.28, 0.10);
  const snowLayers = [snowMain, snowFine];

  // 8. Interactive Hotspot Registry & Warm Candlelight Highlighting
  const hotspotMeshes = new Map<string, THREE.Mesh[]>();
  const meshToHotspot = new Map<THREE.Mesh, DioramaHotspot>();
  const originalEmissive = new Map<THREE.Mesh, { color: THREE.Color; intensity: number }>();
  const pickableMeshes: THREE.Mesh[] = [];

  for (const spot of DIORAMA_HOTSPOTS) {
    hotspotMeshes.set(spot.id, []);
  }

  const loader = new GLTFLoader();
  loader.load(
    '/models/dorohedoro_diorama_lowres.glb',
    (gltf) => {
      const model = gltf.scene;
      let triCount = 0;

      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          if (mesh.geometry.index) {
            triCount += mesh.geometry.index.count / 3;
          } else if (mesh.geometry.attributes.position) {
            triCount += mesh.geometry.attributes.position.count / 3;
          }

          const spot = matchHotspotByObjectName(mesh.name);
          if (spot) {
            if (Array.isArray(mesh.material)) {
              mesh.material = mesh.material.map((m) => m.clone());
            } else if (mesh.material) {
              mesh.material = mesh.material.clone();
            }
            const stdMat = mesh.material as THREE.MeshStandardMaterial;
            if (stdMat && stdMat.emissive) {
              originalEmissive.set(mesh, {
                color: stdMat.emissive.clone(),
                intensity: stdMat.emissiveIntensity ?? 1.0,
              });
            }
            hotspotMeshes.get(spot.id)!.push(mesh);
            meshToHotspot.set(mesh, spot);
            pickableMeshes.push(mesh);
          }
        }
      });

      scene.add(model);
      callbacks.onLoaded?.(Math.round(triCount));
    },
    (xhr) => {
      if (xhr.total > 0) {
        callbacks.onProgress?.(Math.min(100, Math.round((xhr.loaded / xhr.total) * 100)));
      }
    },
    (err) => {
      console.error('Failed to load GLB:', err);
      callbacks.onError?.('Could not load 3D diorama model.');
    }
  );

  // 9. Raycasting (Hover Highlights + Live Right Folio Updates + Click Focus)
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-99, -99);
  let activeHover: DioramaHotspot | null = null;
  let selectedSpot: DioramaHotspot | null = null;
  let isPointerDown = false;
  let downX = 0;
  let downY = 0;

  let tweenActive = false;
  const tweenStartPos = new THREE.Vector3();
  const tweenEndPos = new THREE.Vector3();
  const tweenStartTarget = new THREE.Vector3();
  const tweenEndTarget = new THREE.Vector3();
  let tweenProgress = 0;

  const startCameraTween = (endPos: THREE.Vector3, endTarget: THREE.Vector3) => {
    tweenStartPos.copy(camera.position);
    tweenEndPos.copy(endPos);
    tweenStartTarget.copy(controls.target);
    tweenEndTarget.copy(endTarget);
    tweenProgress = 0;
    tweenActive = true;
  };

  const applyHighlight = (spot: DioramaHotspot | null) => {
    for (const [mesh, orig] of originalEmissive.entries()) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat && mat.emissive) {
        mat.emissive.copy(orig.color);
        mat.emissiveIntensity = orig.intensity;
      }
    }
    const targetSpot = spot || selectedSpot;
    if (targetSpot) {
      const meshes = hotspotMeshes.get(targetSpot.id) || [];
      for (const m of meshes) {
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat && mat.emissive) {
          // Warm brass/candlelight reading-lamp highlight!
          mat.emissive.setHex(0xb8843e);
          mat.emissiveIntensity = spot ? 0.30 : 0.16;
        }
      }
    }
  };

  const updatePointer = (ev: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onPointerMove = (ev: PointerEvent) => {
    updatePointer(ev);
    if (isPointerDown) return;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickableMeshes, false);
    let hovered: DioramaHotspot | null = null;
    if (hits.length > 0) {
      hovered = meshToHotspot.get(hits[0].object as THREE.Mesh) || null;
    }

    if (hovered?.id !== activeHover?.id) {
      activeHover = hovered;
      applyHighlight(activeHover);
      renderer.domElement.style.cursor = activeHover ? 'pointer' : 'grab';
      if (activeHover) {
        holoRig.updateRightPane(activeHover.paneLines, true);
      } else if (selectedSpot) {
        holoRig.updateRightPane(selectedSpot.paneLines, true);
      } else {
        holoRig.updateRightPane(DEFAULT_RIGHT_PANE_LINES, false);
      }
    }
  };

  const onPointerDown = (ev: PointerEvent) => {
    isPointerDown = true;
    downX = ev.clientX;
    downY = ev.clientY;
    tweenActive = false;
    if (!activeHover) renderer.domElement.style.cursor = 'grabbing';
  };

  const onPointerUp = (ev: PointerEvent) => {
    isPointerDown = false;
    const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
    if (dist < 6) {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      const clicked = hits.length > 0 ? meshToHotspot.get(hits[0].object as THREE.Mesh) || null : null;
      if (clicked) {
        focusHotspot(clicked.id);
      }
    }
    renderer.domElement.style.cursor = activeHover ? 'pointer' : 'grab';
  };

  renderer.domElement.style.cursor = 'grab';
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  const focusHotspot = (id: string) => {
    const spot = DIORAMA_HOTSPOTS.find((s) => s.id === id) || null;
    if (!spot) return;
    selectedSpot = spot;
    controls.autoRotate = false;
    applyHighlight(spot);
    holoRig.updateRightPane(spot.paneLines, true);
    startCameraTween(new THREE.Vector3(...spot.camPos), new THREE.Vector3(...spot.target));
    callbacks.onSelectHotspot?.(spot);
  };

  const resetView = () => {
    selectedSpot = null;
    applyHighlight(null);
    holoRig.updateRightPane(DEFAULT_RIGHT_PANE_LINES, false);
    startCameraTween(DEFAULT_CAM_POS, DEFAULT_TARGET);
    callbacks.onSelectHotspot?.(null);
  };

  const toggleAutoRotate = () => {
    controls.autoRotate = !controls.autoRotate;
    if (controls.autoRotate) tweenActive = false;
    return controls.autoRotate;
  };

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  let rafId = 0;
  const clock = new THREE.Clock();

  const animate = () => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // 1. Cozy hearth flicker inside the kamakura snow hut
    warmLight.intensity = 3.45 + Math.sin(elapsed * 4.8) * 0.28 + Math.sin(elapsed * 11.3) * 0.14;

    // 2. Lush dual-layer drifting winter snowfall with gentle breeze sway
    for (const layer of snowLayers) {
      const posAttr = layer.geo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < layer.count; i++) {
        let y = posAttr.getY(i) - layer.speeds[i] * dt;
        let x = posAttr.getX(i) + Math.sin(elapsed * 0.85 + layer.phases[i]) * layer.sway * dt;
        let z = posAttr.getZ(i) + Math.cos(elapsed * 0.65 + layer.phases[i] * 1.3) * (layer.sway * 0.65) * dt;
        if (y < layer.minY) {
          y = layer.maxY;
          x = (Math.random() - 0.5) * layer.spanX;
          z = (Math.random() - 0.5) * layer.spanZ;
        }
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    }

    // 3. Smooth cubic camera focus tween
    if (tweenActive) {
      tweenProgress = Math.min(1, tweenProgress + dt * 1.65);
      const ease = 1 - Math.pow(1 - tweenProgress, 3);
      camera.position.lerpVectors(tweenStartPos, tweenEndPos, ease);
      controls.target.lerpVectors(tweenStartTarget, tweenEndTarget, ease);
      if (tweenProgress >= 1) tweenActive = false;
    }

    controls.update();
    holoRig.updateVisibilityForCamera(camera);
    renderer.render(scene, camera);
  };
  animate();

  const dispose = () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    holoRig.dispose();
    flakeTex.dispose();
    for (const layer of snowLayers) {
      layer.geo.dispose();
      layer.mat.dispose();
    }
    controls.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return { resetView, toggleAutoRotate, focusHotspot, dispose };
}
