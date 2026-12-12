import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BoundaryStatus, LatLng } from '../../types';
import { getPolygonCenter, toLocalMeters } from '../../utils/geospatial';
import {
  buildDroneGroup,
  buildTractorGroup,
  createPbrRenderer,
  detectSoftwareGl,
  scheduleAfterDraw,
  setupStudioEnvironment,
} from './ThreeCore';

interface LiveField3DSceneProps {
  polygon: LatLng[];
  operatorPos: LatLng;
  boundaryStatus: BoundaryStatus;
  coveredBoxes: Array<{ x: number; y: number; w: number; h: number }>;
  isDrone?: boolean;
}

export const LiveField3DScene: React.FC<LiveField3DSceneProps> = ({
  polygon,
  operatorPos,
  boundaryStatus,
  coveredBoxes,
  isDrone = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const operatorRef = useRef(operatorPos);
  const statusRef = useRef(boundaryStatus);
  const coveredRef = useRef(coveredBoxes);

  useEffect(() => {
    operatorRef.current = operatorPos;
  }, [operatorPos]);

  useEffect(() => {
    statusRef.current = boundaryStatus;
  }, [boundaryStatus]);

  useEffect(() => {
    coveredRef.current = coveredBoxes;
  }, [coveredBoxes]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || polygon.length < 3) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b100e);
    scene.fog = new THREE.FogExp2(0x0b100e, 0.0045);

    const w = container.clientWidth || 720;
    const h = container.clientHeight || 420;
    const camera = new THREE.PerspectiveCamera(48, w / h, 0.5, 600);

    const renderer = createPbrRenderer(isSoftwareGl, false);
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    setupStudioEnvironment(renderer, scene);

    scene.add(new THREE.HemisphereLight(0xa7f3d0, 0x0b100e, 0.9));
    const dir = new THREE.DirectionalLight(0xfef3c7, 1.8);
    dir.position.set(50, 80, 40);
    scene.add(dir);

    const center = getPolygonCenter(polygon);
    const localPts = polygon.map((p) => toLocalMeters(p, center));
    const xs = localPts.map((p) => p.x);
    const ys = localPts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = Math.max(20, maxX - minX);
    const spanY = Math.max(20, maxY - minY);
    const maxSpan = Math.max(spanX, spanY);

    // Base ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(maxSpan * 3.5, maxSpan * 3.5),
      new THREE.MeshStandardMaterial({ color: 0x131b17, roughness: 0.92 }),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    // Unworked field polygon surface (Neutral Shaded Area)
    const shape = new THREE.Shape();
    localPts.forEach((pt, i) => {
      if (i === 0) shape.moveTo(pt.x, -pt.y);
      else shape.lineTo(pt.x, -pt.y);
    });
    shape.closePath();
    const fieldGeo = new THREE.ShapeGeometry(shape);
    fieldGeo.rotateX(-Math.PI / 2);
    const fieldMesh = new THREE.Mesh(
      fieldGeo,
      new THREE.MeshStandardMaterial({ color: 0x26322b, roughness: 0.88 }),
    );
    fieldMesh.position.y = 0.04;
    scene.add(fieldMesh);

    // Dynamic boundary perimeter line (RED before start / outside, GREEN when inside)
    const linePts = [...localPts, localPts[0]].map((pt) => new THREE.Vector3(pt.x, 0.35, -pt.y));
    const boundaryMat = new THREE.LineBasicMaterial({ color: 0xef4444 });
    const boundaryLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), boundaryMat);
    scene.add(boundaryLine);

    // Covered swath overlay InstancedMesh (up to 1600 cells)
    const maxCells = 1600;
    const cellGeo = new THREE.PlaneGeometry(1, 1);
    cellGeo.rotateX(-Math.PI / 2);
    const cellMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.35,
      roughness: 0.6,
    });
    const coveredInst = new THREE.InstancedMesh(cellGeo, cellMat, maxCells);
    coveredInst.count = 0;
    coveredInst.frustumCulled = false;
    scene.add(coveredInst);

    // Operator actor (Tractor or Drone) scaled neatly to field span
    const actorScale = Math.max(1.5, maxSpan * 0.028);
    let actorGroup: THREE.Group;
    let wheels: THREE.Mesh[] = [];
    let rotors: THREE.Mesh[] = [];
    if (isDrone) {
      const built = buildDroneGroup();
      actorGroup = built.group;
      rotors = built.rotors;
    } else {
      const built = buildTractorGroup(true);
      actorGroup = built.group;
      wheels = built.wheels;
    }
    actorGroup.scale.setScalar(actorScale);
    scene.add(actorGroup);

    camera.position.set(0, maxSpan * 0.72, maxSpan * 0.85);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.target.set(0, 0, 0);

    const dummy = new THREE.Object3D();
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      // Boundary color sync (strict red/green visual rules)
      boundaryMat.color.setHex(statusRef.current === 'inside' ? 0x22c55e : 0xef4444);

      // Move actor smoothly toward operatorPos
      const localOp = toLocalMeters(operatorRef.current, center);
      const targetX = localOp.x;
      const targetZ = -localOp.y;
      const dx = targetX - actorGroup.position.x;
      const dz = targetZ - actorGroup.position.z;
      if (Math.hypot(dx, dz) > 0.15) {
        actorGroup.rotation.y = Math.atan2(dx, dz);
      }
      actorGroup.position.x = THREE.MathUtils.damp(actorGroup.position.x, targetX, 5, dt);
      actorGroup.position.z = THREE.MathUtils.damp(actorGroup.position.z, targetZ, 5, dt);
      actorGroup.position.y = isDrone ? 5 + Math.sin(elapsed * 3) * 0.35 : 0.05;

      wheels.forEach((wl) => {
        wl.rotation.x = elapsed * 3.5;
      });
      rotors.forEach((r) => {
        r.rotation.y = elapsed * 20;
      });

      // Update green coverage overlay tiles
      const boxes = coveredRef.current;
      const count = Math.min(maxCells, boxes.length);
      coveredInst.count = count;
      for (let i = 0; i < count; i++) {
        const b = boxes[i];
        const wx = minX + (b.x + b.w * 0.5) * (maxX - minX);
        const wy = minY + (b.y + b.h * 0.5) * (maxY - minY);
        dummy.position.set(wx, 0.09, -wy);
        dummy.scale.set(b.w * (maxX - minX) * 0.96, 1, b.h * (maxY - minY) * 0.96);
        dummy.updateMatrix();
        coveredInst.setMatrixAt(i, dummy.matrix);
      }
      coveredInst.instanceMatrix.needsUpdate = true;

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

    const onResize = () => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      fieldGeo.dispose();
      cellGeo.dispose();
      renderer.dispose();
    };
  }, [polygon, isDrone]);

  return (
    <div className="relative w-full h-[380px] rounded-xl overflow-hidden border border-white/10 bg-[#0B100E]">
      <div ref={mountRef} className="w-full h-full" />
      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#111916]/95 border border-white/10 text-xs text-[#97A89E]">
        3D Field Twin · Orbit & Zoom Enabled
      </div>
    </div>
  );
};
