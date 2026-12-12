import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Eye, EyeOff, Sun, Compass, Pause, Play } from 'lucide-react';
import {
  buildDroneGroup,
  buildTractorGroup,
  createPbrRenderer,
  detectSoftwareGl,
  scheduleAfterDraw,
  setupStudioEnvironment,
} from './ThreeCore';

interface HeroFarmSceneProps {
  className?: string;
  showDock?: boolean;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export const HeroFarmScene: React.FC<HeroFarmSceneProps> = ({
  className = '',
  showDock = true,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockVisible, setDockVisible] = useState(true);
  const [paused, setPaused] = useState(false);
  const [cameraMode, setCameraMode] = useState<'sunrise' | 'chase' | 'aerial'>('sunrise');
  const [contextLost, setContextLost] = useState(false);

  const pausedRef = useRef(paused);
  const cameraModeRef = useRef(cameraMode);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x0b1512);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0x0b1512, 0.017);

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 680;
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 200);
    camera.position.set(16, 8.5, 19);

    const renderer = createPbrRenderer(isSoftwareGl, false);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    setupStudioEnvironment(renderer, scene);

    // Sunrise warm key light + cool hemisphere fill
    const hemi = new THREE.HemisphereLight(0x86efac, 0x111915, 0.85);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfbbf24, 2.3);
    sunLight.position.set(22, 16, -18);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.left = -24;
    sunLight.shadow.camera.right = 24;
    sunLight.shadow.camera.top = 24;
    sunLight.shadow.camera.bottom = -24;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xa3e635, 0.9);
    rimLight.position.set(-14, 10, 14);
    scene.add(rimLight);

    // Sunrise horizon glow disc
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde68a }),
    );
    sunOrb.position.set(36, 12, -55);
    scene.add(sunOrb);

    // Terrain ground extending far into fog
    const terrainGeo = new THREE.PlaneGeometry(160, 160, 32, 32);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const dist = Math.hypot(x, z);
      const hill = dist > 18 ? Math.sin(x * 0.09) * Math.cos(z * 0.08) * 1.4 : 0;
      posAttr.setY(i, hill);
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x17241b,
      roughness: 0.92,
      metalness: 0.04,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Tilled soil plot boundary + green boundary perimeter posts
    const plotFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 18),
      new THREE.MeshStandardMaterial({
        color: 0x261d15,
        roughness: 0.95,
        metalness: 0.02,
      }),
    );
    plotFloor.rotation.x = -Math.PI / 2;
    plotFloor.position.y = 0.03;
    plotFloor.receiveShadow = true;
    scene.add(plotFloor);

    // Glowing field boundary line (Green active service perimeter)
    const boundaryPts = [
      new THREE.Vector3(-12, 0.14, -9),
      new THREE.Vector3(12, 0.14, -9),
      new THREE.Vector3(12, 0.14, 9),
      new THREE.Vector3(-12, 0.14, 9),
      new THREE.Vector3(-12, 0.14, -9),
    ];
    const boundaryLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(boundaryPts),
      new THREE.LineBasicMaterial({ color: 0xa3e635 }),
    );
    scene.add(boundaryLine);

    // Instanced swaying crop rows
    const cropCount = 960;
    const cropGeo = new THREE.ConeGeometry(0.11, 0.65, 5);
    cropGeo.translate(0, 0.32, 0);
    const cropMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.05,
    });
    const crops = new THREE.InstancedMesh(cropGeo, cropMat, cropCount);
    crops.castShadow = false;
    crops.receiveShadow = true;

    const cropCoords: Array<{ x: number; z: number; scale: number; phase: number }> = [];
    let idx = 0;
    for (let row = 0; row < 24; row++) {
      for (let col = 0; col < 40; col++) {
        if (idx >= cropCount) break;
        const x = -11.4 + col * 0.58;
        const z = -8.4 + row * 0.72;
        const scale = 0.85 + ((row * 7 + col * 13) % 10) * 0.03;
        cropCoords.push({ x, z, scale, phase: x * 0.4 + z * 0.3 });

        _dummy.position.set(x, 0.03, z);
        _dummy.scale.set(scale, scale, scale);
        _dummy.updateMatrix();
        crops.setMatrixAt(idx, _dummy.matrix);

        _color.setHSL(0.32 + ((row + col) % 5) * 0.012, 0.72, 0.34 + (col % 3) * 0.04);
        crops.setColorAt(idx, _color);
        idx++;
      }
    }
    crops.instanceMatrix.needsUpdate = true;
    if (crops.instanceColor) crops.instanceColor.needsUpdate = true;
    crops.computeBoundingSphere();
    scene.add(crops);

    // Moving Tractor + Rotavator
    const { group: tractor, wheels, rotavatorDrum } = buildTractorGroup(true);
    tractor.position.set(-8, 0.04, -3.6);
    scene.add(tractor);

    // Flying Agricultural Drone Sprayer
    const { group: drone, rotors } = buildDroneGroup();
    drone.position.set(0, 4.2, 2);
    scene.add(drone);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 8;
    controls.maxDistance = 42;
    controls.target.set(0, 1.2, 0);

    let userInteracting = false;
    controls.addEventListener('start', () => {
      userInteracting = true;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let elapsedSim = 0;
    let frameId = 0;
    let disposed = false;

    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      if (!pausedRef.current) {
        elapsedSim += dt;
      }

      // Wind animation across crops
      for (let i = 0; i < cropCoords.length; i++) {
        const c = cropCoords[i];
        _dummy.position.set(c.x, 0.03, c.z);
        _dummy.rotation.z = Math.sin(elapsedSim * 2.1 + c.phase) * 0.14;
        _dummy.rotation.x = Math.cos(elapsedSim * 1.6 + c.phase) * 0.07;
        _dummy.scale.set(c.scale, c.scale, c.scale);
        _dummy.updateMatrix();
        crops.setMatrixAt(i, _dummy.matrix);
      }
      crops.instanceMatrix.needsUpdate = true;

      // Tractor back-and-forth serpentine field pass
      const passProgress = (elapsedSim * 0.14) % 2;
      const dir = passProgress < 1 ? 1 : -1;
      const localT = passProgress < 1 ? passProgress : 2 - passProgress;
      tractor.position.x = -9.5 + localT * 19;
      tractor.position.z = passProgress < 1 ? -3.6 : 2.2;
      tractor.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;

      wheels.forEach((w) => {
        w.rotation.x = elapsedSim * 2.6 * dir;
      });
      if (rotavatorDrum) {
        rotavatorDrum.rotation.x = -elapsedSim * 7.5;
      }

      // Drone figure-8 autonomous flight
      const dAngle = elapsedSim * 0.65;
      const nextDx = Math.sin(dAngle) * 8.5;
      const nextDz = Math.sin(dAngle * 2) * 4.5;
      drone.rotation.y = Math.atan2(nextDx - drone.position.x, nextDz - drone.position.z);
      drone.position.set(nextDx, 4.1 + Math.sin(elapsedSim * 2.8) * 0.25, nextDz);
      rotors.forEach((r) => {
        r.rotation.y = elapsedSim * 22;
      });

      // Smooth damped camera preset choreography unless user orbits manually
      if (!userInteracting) {
        const mode = cameraModeRef.current;
        if (mode === 'sunrise') {
          targetCamPos.set(
            14.5 + Math.sin(elapsedSim * 0.15) * 3.5,
            7.2,
            17.5 + Math.cos(elapsedSim * 0.15) * 2.5,
          );
          targetLookAt.set(0, 1.0, 0);
        } else if (mode === 'chase') {
          targetCamPos.set(tractor.position.x - dir * 7.2, 4.4, tractor.position.z + 6.5);
          targetLookAt.copy(tractor.position).add(new THREE.Vector3(0, 1.1, 0));
        } else {
          targetCamPos.set(0, 22, 12);
          targetLookAt.set(0, 0, 0);
        }
        const dampLambda = 3.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, dampLambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, dampLambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, dampLambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAt.x, dampLambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAt.y, dampLambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAt.z, dampLambda, dt);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, tick, (id) => {
          frameId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 680;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      cropGeo.dispose();
      cropMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0B100E] ${className}`}>
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B100E] text-sm text-[#97A89E]">
          3D viewport paused while graphics context restores.
        </div>
      )}

      {showDock && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[94vw]">
          <button
            type="button"
            onClick={() => setDockVisible((v) => !v)}
            className="px-3 py-1 text-xs font-medium bg-[#111916] border border-white/15 rounded-md text-[#97A89E] hover:text-[#F3F7F4] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {dockVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{dockVisible ? 'Hide 3D Controls' : 'Show 3D Controls'}</span>
          </button>

          {dockVisible && (
            <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-[#111916]/95 border border-white/15 rounded-xl shadow-xl">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#16221D] text-[#F3F7F4] hover:bg-[#1E2E27] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {paused ? <Play className="w-3.5 h-3.5 text-[#A3E635]" /> : <Pause className="w-3.5 h-3.5 text-[#A3E635]" />}
                <span>{paused ? 'Resume' : 'Pause'}</span>
              </button>

              <div className="flex items-center gap-1 bg-[#0B100E] p-1 rounded-lg border border-white/10">
                <button
                  type="button"
                  onClick={() => setCameraMode('sunrise')}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                    cameraMode === 'sunrise' ? 'bg-[#A3E635] text-[#0B100E] font-semibold' : 'text-[#97A89E] hover:text-white'
                  }`}
                >
                  <Sun className="w-3 h-3" />
                  <span>Sunrise Orbit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCameraMode('chase')}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    cameraMode === 'chase' ? 'bg-[#A3E635] text-[#0B100E] font-semibold' : 'text-[#97A89E] hover:text-white'
                  }`}
                >
                  <span>Tractor Cam</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCameraMode('aerial')}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                    cameraMode === 'aerial' ? 'bg-[#A3E635] text-[#0B100E] font-semibold' : 'text-[#97A89E] hover:text-white'
                  }`}
                >
                  <Compass className="w-3 h-3" />
                  <span>Aerial Survey</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
