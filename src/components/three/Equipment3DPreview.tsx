import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Model3DType } from '../../types';
import {
  buildEquipmentByModelType,
  createPbrRenderer,
  detectSoftwareGl,
  scheduleAfterDraw,
  setupStudioEnvironment,
} from './ThreeCore';

interface Equipment3DPreviewProps {
  modelType: Model3DType;
  heightClass?: string;
}

export const Equipment3DPreview: React.FC<Equipment3DPreviewProps> = ({
  modelType,
  heightClass = 'h-72',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f1613);

    const w = container.clientWidth || 480;
    const h = container.clientHeight || 288;
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(4.6, 2.8, 4.8);

    const renderer = createPbrRenderer(isSoftwareGl, false);
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    setupStudioEnvironment(renderer, scene);

    const hemi = new THREE.HemisphereLight(0xd1fae5, 0x0b100e, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfef3c7, 1.8);
    key.position.set(6, 9, 5);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xa3e635, 0.8);
    rim.position.set(-5, 4, -5);
    scene.add(rim);

    // Pedestal floor & subtle reference ring
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 0.12, 32),
      new THREE.MeshStandardMaterial({ color: 0x16221d, roughness: 0.75, metalness: 0.2 }),
    );
    floor.position.y = -0.06;
    floor.receiveShadow = true;
    scene.add(floor);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.65, 2.72, 48),
      new THREE.MeshBasicMaterial({ color: 0xa3e635, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    scene.add(ring);

    const { group, animate } = buildEquipmentByModelType(modelType);
    scene.add(group);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 1.4;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 2.6;
    controls.maxDistance = 9.5;
    controls.target.set(0, 0.9, 0);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      animate(elapsed);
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
      const nw = container.clientWidth || 480;
      const nh = container.clientHeight || 288;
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
      renderer.dispose();
    };
  }, [modelType]);

  return (
    <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-white/10 bg-[#0F1613]`}>
      <div ref={mountRef} className="w-full h-full" />
      <div className="absolute bottom-2.5 left-3 text-xs text-[#97A89E] pointer-events-none">
        Drag to rotate 360° · Scroll to zoom
      </div>
    </div>
  );
};
