import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { TruthBadge } from '../common/TruthBadge.tsx';

export type Lunar3DSceneMode = 'lunar-globe' | 'crater-terrain' | 'rover-twin';

interface Lunar3DViewportProps {
  mode: Lunar3DSceneMode;
  roverDistanceCm?: number | null;
  roverState?: string;
  selectedOrbitalName?: string;
  heightClass?: string;
}

function createLunarRegolithTexture(isSoftwareGl: boolean): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = isSoftwareGl ? 256 : 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#8b9099';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Procedural deterministic craters & mare variation
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * (size * 0.11);
    const shade = Math.floor(95 + rand() * 55);
    const grad = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    grad.addColorStop(0, `rgb(${shade - 28},${shade - 26},${shade - 22})`);
    grad.addColorStop(0.78, `rgb(${shade - 10},${shade - 8},${shade - 6})`);
    grad.addColorStop(0.92, `rgb(${Math.min(220, shade + 24)},${Math.min(220, shade + 24)},${Math.min(225, shade + 26)})`);
    grad.addColorStop(1, 'rgba(139,144,153,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bGrad = bCtx.createRadialGradient(x, y, r * 0.1, x, y, r);
    bGrad.addColorStop(0, 'rgb(40,40,40)');
    bGrad.addColorStop(0.82, 'rgb(190,190,190)');
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;

  return { map, bump };
}

export function Lunar3DViewport({
  mode,
  roverDistanceCm = 42.5,
  roverState = 'IDLE',
  selectedOrbitalName,
  heightClass = 'h-[420px]',
}: Lunar3DViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [resetTick, setResetTick] = useState(0);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const distanceRef = useRef(roverDistanceCm);
  distanceRef.current = roverDistanceCm;
  const roverStateRef = useRef(roverState);
  roverStateRef.current = roverState;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.25 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040811');
    scene.fog = new THREE.FogExp2('#040811', 0.022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 200);
    if (mode === 'lunar-globe') camera.position.set(0, 2.2, 6.4);
    else if (mode === 'crater-terrain') camera.position.set(4.8, 3.8, 5.2);
    else camera.position.set(3.2, 2.4, 3.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxDistance = 16;
    controls.minDistance = 1.8;

    // 3-point lighting
    const hemi = new THREE.HemisphereLight('#b6d6ff', '#1b2436', 0.45);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff5e6', 2.4);
    keyLight.position.set(6, 5, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#00d5ff', 0.85);
    rimLight.position.set(-5, 2, -4);
    scene.add(rimLight);

    const { map: regolithMap, bump: regolithBump } = createLunarRegolithTexture(isSoftwareGl);
    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    let orbiterPivot: THREE.Group | null = null;
    let secondaryPivot: THREE.Group | null = null;
    let roverGroup: THREE.Group | null = null;
    let sensorConeMat: THREE.MeshBasicMaterial | null = null;
    let rockGroup: THREE.Group | null = null;
    const wheels: THREE.Mesh[] = [];

    if (mode === 'lunar-globe') {
      const segs = isSoftwareGl ? 28 : 48;
      const moonGeo = new THREE.SphereGeometry(1.75, segs, segs);
      const moonMat = new THREE.MeshStandardMaterial({
        map: regolithMap,
        bumpMap: regolithBump,
        bumpScale: 0.04,
        roughness: 0.92,
        metalness: 0.04,
        wireframe,
      });
      disposableGeos.push(moonGeo);
      disposableMats.push(moonMat);
      const moon = new THREE.Mesh(moonGeo, moonMat);
      moon.castShadow = true;
      moon.receiveShadow = true;
      rootGroup.add(moon);

      // South Pole Shackleton marker pin
      const pinGeo = new THREE.SphereGeometry(0.055, 12, 12);
      const pinMat = new THREE.MeshStandardMaterial({ color: '#00d5ff', emissive: '#00d5ff', emissiveIntensity: 0.8 });
      disposableGeos.push(pinGeo);
      disposableMats.push(pinMat);
      const southPin = new THREE.Mesh(pinGeo, pinMat);
      southPin.position.set(0.15, -1.73, 0.12);
      rootGroup.add(southPin);

      // Orbital Conjunction Shell 1 (LRO Polar Orbit)
      const ringGeo1 = new THREE.TorusGeometry(2.35, 0.012, 8, 96);
      const ringMat1 = new THREE.MeshBasicMaterial({ color: '#00d5ff', transparent: true, opacity: 0.7 });
      disposableGeos.push(ringGeo1);
      disposableMats.push(ringMat1);
      const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      ring1.rotation.y = Math.PI * 0.15;
      rootGroup.add(ring1);

      // Orbital Conjunction Shell 2 (Chandrayaan-2 / CAPSTONE inclined orbit)
      const ringGeo2 = new THREE.TorusGeometry(2.55, 0.012, 8, 96);
      const ringMat2 = new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.65 });
      disposableGeos.push(ringGeo2);
      disposableMats.push(ringMat2);
      const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      ring2.rotation.x = Math.PI * 0.38;
      ring2.rotation.y = -Math.PI * 0.25;
      rootGroup.add(ring2);

      // Spacecraft 1 composite group
      orbiterPivot = new THREE.Group();
      const satBodyGeo = new THREE.BoxGeometry(0.16, 0.12, 0.12);
      const satPanelGeo = new THREE.BoxGeometry(0.46, 0.015, 0.14);
      const satMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.7, roughness: 0.3 });
      const panelMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', metalness: 0.5, roughness: 0.2 });
      disposableGeos.push(satBodyGeo, satPanelGeo);
      disposableMats.push(satMat, panelMat);
      const sat1 = new THREE.Group();
      sat1.add(new THREE.Mesh(satBodyGeo, satMat));
      sat1.add(new THREE.Mesh(satPanelGeo, panelMat));
      sat1.position.set(2.35, 0, 0);
      orbiterPivot.add(sat1);
      orbiterPivot.rotation.y = Math.PI * 0.15;
      rootGroup.add(orbiterPivot);

      // Spacecraft 2
      secondaryPivot = new THREE.Group();
      const sat2 = new THREE.Group();
      const sat2Mat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.65, roughness: 0.3 });
      disposableMats.push(sat2Mat);
      sat2.add(new THREE.Mesh(satBodyGeo, sat2Mat));
      sat2.add(new THREE.Mesh(satPanelGeo, panelMat));
      sat2.position.set(2.55, 0, 0);
      secondaryPivot.add(sat2);
      secondaryPivot.rotation.x = Math.PI * 0.38;
      secondaryPivot.rotation.y = -Math.PI * 0.25;
      rootGroup.add(secondaryPivot);
    } else if (mode === 'crater-terrain') {
      // Displaced procedural crater rim terrain mesh
      const seg = isSoftwareGl ? 36 : 64;
      const planeGeo = new THREE.PlaneGeometry(7.2, 7.2, seg, seg);
      planeGeo.rotateX(-Math.PI / 2);
      const pos = planeGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const r = Math.sqrt((x - 0.5) * (x - 0.5) + (z + 0.3) * (z + 0.3));
        // Primary Shackleton-like rim + depression
        let y = 0;
        if (r < 1.8) {
          y = -0.85 * Math.cos((r / 1.8) * (Math.PI / 2)) + 0.32 * Math.exp(-Math.pow((r - 1.75) / 0.38, 2));
        } else {
          y = 0.32 * Math.exp(-Math.pow((r - 1.75) / 0.45, 2));
        }
        // Secondary micro-crater
        const r2 = Math.sqrt((x + 1.8) * (x + 1.8) + (z - 1.4) * (z - 1.4));
        if (r2 < 0.75) y -= 0.25 * (1 - r2 / 0.75);
        y += Math.sin(x * 3.1) * Math.cos(z * 2.7) * 0.035;
        pos.setY(i, y);
      }
      planeGeo.computeVertexNormals();
      const terrainMat = new THREE.MeshStandardMaterial({
        map: regolithMap,
        bumpMap: regolithBump,
        bumpScale: 0.05,
        roughness: 0.94,
        metalness: 0.02,
        wireframe,
      });
      disposableGeos.push(planeGeo);
      disposableMats.push(terrainMat);
      const terrainMesh = new THREE.Mesh(planeGeo, terrainMat);
      terrainMesh.receiveShadow = true;
      terrainMesh.castShadow = true;
      rootGroup.add(terrainMesh);

      // Grid overlay reference
      const grid = new THREE.GridHelper(7.2, 8, '#00d5ff', '#1c2d47');
      grid.position.y = 0.38;
      rootGroup.add(grid);

      // Flag markers for REVIEW REQUIRED & OBSTACLE ANNOTATED cells
      const flagCoords: Array<{ x: number; y: number; z: number; color: string }> = [
        { x: -1.1, y: 0.34, z: -0.3, color: '#f59e0b' },
        { x: 0.5, y: -0.65, z: -0.3, color: '#ef4444' },
        { x: 2.1, y: 0.28, z: 0.6, color: '#10b981' },
      ];
      const poleGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.55, 8);
      const headGeo = new THREE.SphereGeometry(0.07, 12, 12);
      disposableGeos.push(poleGeo, headGeo);
      for (const f of flagCoords) {
        const mat = new THREE.MeshStandardMaterial({ color: f.color, emissive: f.color, emissiveIntensity: 0.5 });
        disposableMats.push(mat);
        const pole = new THREE.Mesh(poleGeo, mat);
        pole.position.set(f.x, f.y + 0.27, f.z);
        const head = new THREE.Mesh(headGeo, mat);
        head.position.set(f.x, f.y + 0.58, f.z);
        rootGroup.add(pole, head);
      }
    } else {
      // Tabletop Lunar Mat + Composite ESP32 2WD Rover + Foam Obstacle
      const matGeo = new THREE.BoxGeometry(5.6, 0.08, 4.2);
      const matMaterial = new THREE.MeshStandardMaterial({
        map: regolithMap,
        roughness: 0.88,
        metalness: 0.05,
        wireframe,
      });
      disposableGeos.push(matGeo);
      disposableMats.push(matMaterial);
      const matMesh = new THREE.Mesh(matGeo, matMaterial);
      matMesh.position.y = -0.04;
      matMesh.receiveShadow = true;
      rootGroup.add(matMesh);

      const grid = new THREE.GridHelper(5.4, 9, '#00d5ff', '#233554');
      grid.position.y = 0.005;
      rootGroup.add(grid);

      // Composite 10+ part ESP32 Rover Group
      roverGroup = new THREE.Group();
      roverGroup.position.set(-0.9, 0.16, 0);

      const chassisGeo = new THREE.BoxGeometry(1.15, 0.08, 0.78);
      const chassisMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.45, roughness: 0.45, wireframe });
      const espGeo = new THREE.BoxGeometry(0.42, 0.06, 0.24);
      const espMat = new THREE.MeshStandardMaterial({ color: '#0f766e', metalness: 0.3, roughness: 0.4 });
      const driverGeo = new THREE.BoxGeometry(0.28, 0.1, 0.28);
      const driverMat = new THREE.MeshStandardMaterial({ color: '#dc2626', metalness: 0.35, roughness: 0.4 });
      const batteryGeo = new THREE.BoxGeometry(0.46, 0.14, 0.32);
      const batteryMat = new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.2, roughness: 0.5 });
      const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.11, 20);
      wheelGeo.rotateX(Math.PI / 2);
      const wheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85, metalness: 0.15 });
      const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.12, 12);
      hubGeo.rotateX(Math.PI / 2);
      const hubMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.6, roughness: 0.3 });
      const sensorBarGeo = new THREE.BoxGeometry(0.08, 0.16, 0.42);
      const eyeGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.09, 14);
      eyeGeo.rotateZ(Math.PI / 2);
      const eyeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.2 });

      disposableGeos.push(chassisGeo, espGeo, driverGeo, batteryGeo, wheelGeo, hubGeo, sensorBarGeo, eyeGeo);
      disposableMats.push(chassisMat, espMat, driverMat, batteryMat, wheelMat, hubMat, eyeMat);

      const chassis = new THREE.Mesh(chassisGeo, chassisMat);
      chassis.castShadow = true;
      roverGroup.add(chassis);

      const espBoard = new THREE.Mesh(espGeo, espMat);
      espBoard.position.set(0.15, 0.07, 0);
      roverGroup.add(espBoard);

      const hBridge = new THREE.Mesh(driverGeo, driverMat);
      hBridge.position.set(-0.28, 0.09, 0.16);
      roverGroup.add(hBridge);

      const battery = new THREE.Mesh(batteryGeo, batteryMat);
      battery.position.set(-0.22, 0.11, -0.18);
      roverGroup.add(battery);

      // 4 wheels + hubs
      const wheelOffsets: Array<[number, number, number]> = [
        [0.34, -0.02, 0.44],
        [0.34, -0.02, -0.44],
        [-0.34, -0.02, 0.44],
        [-0.34, -0.02, -0.44],
      ];
      for (const [wx, wy, wz] of wheelOffsets) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, wy, wz);
        w.castShadow = true;
        const h = new THREE.Mesh(hubGeo, hubMat);
        h.position.set(wx, wy, wz);
        wheels.push(w);
        roverGroup.add(w, h);
      }

      // Front HC-SR04 Ultrasonic Array
      const sensorBar = new THREE.Mesh(sensorBarGeo, espMat);
      sensorBar.position.set(0.58, 0.11, 0);
      roverGroup.add(sensorBar);

      const eyeLeft = new THREE.Mesh(eyeGeo, eyeMat);
      eyeLeft.position.set(0.64, 0.11, 0.11);
      const eyeRight = new THREE.Mesh(eyeGeo, eyeMat);
      eyeRight.position.set(0.64, 0.11, -0.11);
      roverGroup.add(eyeLeft, eyeRight);

      // HC-SR04 ultrasonic beam cone
      const coneGeo = new THREE.ConeGeometry(0.32, 0.9, 16, 1, true);
      coneGeo.rotateZ(Math.PI / 2);
      sensorConeMat = new THREE.MeshBasicMaterial({
        color: '#00d5ff',
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
      });
      disposableGeos.push(coneGeo);
      disposableMats.push(sensorConeMat);
      const cone = new THREE.Mesh(coneGeo, sensorConeMat);
      cone.position.set(1.12, 0.11, 0);
      roverGroup.add(cone);

      rootGroup.add(roverGroup);

      // Foam Rock Obstacle
      rockGroup = new THREE.Group();
      const rockGeo = new THREE.DodecahedronGeometry(0.36, 1);
      const rockMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92, metalness: 0.05 });
      disposableGeos.push(rockGeo);
      disposableMats.push(rockMat);
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.scale.set(1.1, 0.85, 1.25);
      rock.position.set(0, 0.24, 0);
      rock.castShadow = true;
      rockGroup.add(rock);
      rockGroup.position.set(1.1, 0, 0);
      rootGroup.add(rockGroup);
    }

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let disposed = false;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (autoRotateRef.current) {
        rootGroup.rotation.y += dt * 0.16;
      }

      if (orbiterPivot) {
        orbiterPivot.rotation.z += dt * 0.55;
      }
      if (secondaryPivot) {
        secondaryPivot.rotation.z -= dt * 0.42;
      }

      if (roverGroup && rockGroup && sensorConeMat) {
        const distCm = distanceRef.current ?? 42.5;
        const clampedCm = Math.max(10, Math.min(70, distCm));
        const targetRockX = roverGroup.position.x + 0.65 + (clampedCm / 40) * 1.15;
        rockGroup.position.x = THREE.MathUtils.damp(rockGroup.position.x, targetRockX, 6, dt);

        const isObstacle = distCm < 18 || roverStateRef.current === 'OBSTACLE DETECTED';
        sensorConeMat.color.set(isObstacle ? '#ef4444' : '#00d5ff');
        sensorConeMat.opacity = isObstacle ? 0.34 : 0.16;

        if (roverStateRef.current === 'MOVING') {
          for (const w of wheels) w.rotation.z -= dt * 5;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(animate);
        }, 16);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      regolithMap.dispose();
      regolithBump.dispose();
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      envTex.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [mode, wireframe, resetTick]);

  const title =
    mode === 'lunar-globe'
      ? '3D Lunar Globe & Historical Orbital Shells'
      : mode === 'crater-terrain'
      ? '3D South Pole Crater Relief & Review Flags'
      : '3D Composite ESP32 Tabletop Rover Digital Twin';

  return (
    <div className="relative rounded border border-slate-200 dark:border-slate-800 bg-[#040811] overflow-hidden">
      <div ref={containerRef} className={`w-full ${heightClass}`} />

      {/* Top left minimalist HUD (no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
        <div className="rounded-sm border border-slate-700/80 bg-[#050b16]/90 px-2.5 py-1 text-[11px] font-medium text-slate-100">
          {title}
          {selectedOrbitalName ? ` · ${selectedOrbitalName}` : ''}
        </div>
        <TruthBadge mode={mode === 'rover-twin' ? 'SIMULATED' : mode === 'lunar-globe' ? 'HISTORICAL' : 'SAMPLE'} compact />
      </div>

      {/* Collapsible bottom dock */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-col items-start gap-1.5">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-sm border border-slate-700 bg-[#050b16]/90 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-slate-200 hover:border-cyan-500"
        >
          {dockOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
          <span>3D Controls</span>
        </button>

        {dockOpen && (
          <div className="flex flex-wrap items-center gap-2 rounded-sm border border-slate-700/90 bg-[#050b16]/95 px-3 py-2 text-[11px] text-slate-200">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`rounded-sm border px-2 py-1 font-mono text-[10px] uppercase ${
                autoRotate ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300' : 'border-slate-700 text-slate-300'
              }`}
            >
              Auto-Orbit: {autoRotate ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => setWireframe((v) => !v)}
              className={`rounded-sm border px-2 py-1 font-mono text-[10px] uppercase ${
                wireframe ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300' : 'border-slate-700 text-slate-300'
              }`}
            >
              Wireframe: {wireframe ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => setResetTick((t) => t + 1)}
              className="inline-flex items-center gap-1 rounded-sm border border-slate-700 px-2 py-1 font-mono text-[10px] uppercase text-slate-300 hover:border-slate-500"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Camera
            </button>
            <span className="font-mono text-[10px] text-slate-400">Drag to orbit · Scroll to zoom · Right-drag to pan</span>
          </div>
        )}
      </div>
    </div>
  );
}
