import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Model3DType } from '../../types';

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function createPbrRenderer(
  isSoftwareGl: boolean,
  alpha = false,
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function setupStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): void {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();
}

export function scheduleAfterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setTimerId: (id: number) => void,
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    setTimerId(window.setTimeout(cb, 80));
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      setTimerId(window.setTimeout(poll, 5));
    } else {
      if (sync) gl.deleteSync(sync);
      setTimerId(window.setTimeout(cb, 80));
    }
  };
  setTimerId(window.setTimeout(poll, 5));
}

export function buildTractorGroup(withRotavator = true): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  rotavatorDrum?: THREE.Group;
} {
  const group = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const emeraldPaint = new THREE.MeshPhysicalMaterial({
    color: 0x059669,
    metalness: 0.45,
    roughness: 0.25,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const chassisDark = new THREE.MeshStandardMaterial({
    color: 0x161d1a,
    metalness: 0.72,
    roughness: 0.42,
  });
  const limeAccent = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    metalness: 0.3,
    roughness: 0.3,
  });
  const tireRubber = new THREE.MeshStandardMaterial({
    color: 0x111312,
    metalness: 0.05,
    roughness: 0.88,
  });
  const rimSteel = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.22,
  });
  const cabGlass = new THREE.MeshPhysicalMaterial({
    color: 0xa7f3d0,
    metalness: 0.05,
    roughness: 0.1,
    transparent: true,
    opacity: 0.45,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  });

  // 1. Primary chassis frame (bottom-grounded)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 2.75), chassisDark);
  chassis.position.set(0, 0.72, 0);
  chassis.castShadow = true;
  group.add(chassis);

  // 2. Front engine hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.68, 1.48), emeraldPaint);
  hood.position.set(0, 1.24, 0.62);
  hood.castShadow = true;
  group.add(hood);

  // 3. Lime racing stripe along hood
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 1.42), limeAccent);
  stripe.position.set(0, 1.38, 0.62);
  group.add(stripe);

  // 4. Front weight bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.28, 0.25), chassisDark);
  bumper.position.set(0, 0.74, 1.45);
  group.add(bumper);

  // 5. Operator cab base & pillars
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 1.32), emeraldPaint);
  cabRoof.position.set(0, 2.42, -0.52);
  cabRoof.castShadow = true;
  group.add(cabRoof);

  const cabInterior = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.92, 1.12), cabGlass);
  cabInterior.position.set(0, 1.9, -0.52);
  group.add(cabInterior);

  // 6. Exhaust stack
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.15, 10), chassisDark);
  exhaust.position.set(0.42, 1.82, 0.95);
  exhaust.castShadow = true;
  group.add(exhaust);

  // 7. Twin headlights
  [-0.32, 0.32].forEach((xPos) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), headlightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(xPos, 1.18, 1.38);
    group.add(lamp);
  });

  // 8. Four heavy lugged wheels (rear larger, front smaller)
  const wheelSpecs = [
    { x: -0.78, y: 0.68, z: -0.78, r: 0.68, w: 0.36 },
    { x: 0.78, y: 0.68, z: -0.78, r: 0.68, w: 0.36 },
    { x: -0.68, y: 0.45, z: 0.92, r: 0.45, w: 0.26 },
    { x: 0.68, y: 0.45, z: 0.92, r: 0.45, w: 0.26 },
  ];
  wheelSpecs.forEach((spec) => {
    const wheelGroup = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.r, spec.r, spec.w, 18),
      tireRubber,
    );
    wheelGroup.rotation.z = Math.PI / 2;
    wheelGroup.position.set(spec.x, spec.y, spec.z);
    wheelGroup.castShadow = true;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.r * 0.54, spec.r * 0.54, spec.w + 0.03, 12),
      rimSteel,
    );
    wheelGroup.add(rim);
    wheels.push(wheelGroup);
    group.add(wheelGroup);
  });

  let rotavatorDrum: THREE.Group | undefined;
  if (withRotavator) {
    // 9. Rear 3-point hitch & rotavator shroud
    const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.58), chassisDark);
    hitch.position.set(0, 0.58, -1.62);
    group.add(hitch);

    const shroud = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.36, 0.72), emeraldPaint);
    shroud.position.set(0, 0.42, -2.05);
    shroud.castShadow = true;
    group.add(shroud);

    rotavatorDrum = new THREE.Group();
    rotavatorDrum.position.set(0, 0.26, -2.05);
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.98, 10), chassisDark);
    axle.rotation.z = Math.PI / 2;
    rotavatorDrum.add(axle);

    for (let i = 0; i < 8; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.08), rimSteel);
      blade.position.x = -0.84 + i * 0.24;
      blade.rotation.x = i * 0.65;
      rotavatorDrum.add(blade);
    }
    group.add(rotavatorDrum);
  }

  return { group, wheels, rotavatorDrum };
}

export function buildDroneGroup(): {
  group: THREE.Group;
  rotors: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const rotors: THREE.Mesh[] = [];

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x181c1a,
    metalness: 0.6,
    roughness: 0.35,
  });
  const limeMat = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    metalness: 0.35,
    roughness: 0.28,
  });
  const tankMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1fae5,
    metalness: 0.1,
    roughness: 0.2,
    transparent: true,
    opacity: 0.78,
  });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    metalness: 0.3,
    roughness: 0.25,
    transparent: true,
    opacity: 0.65,
  });

  // Center core + 20L tank
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.26, 8), carbonMat);
  body.position.y = 0.62;
  body.castShadow = true;
  group.add(body);

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.36, 12), tankMat);
  tank.position.y = 0.34;
  group.add(tank);

  // Landing skids
  [-0.36, 0.36].forEach((x) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8), carbonMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(x, 0.04, 0);
    group.add(skid);
  });

  // 6 Hexacopter arms + rotors
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const ax = Math.cos(angle) * 0.95;
    const az = Math.sin(angle) * 0.95;

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8), carbonMat);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = -angle;
    arm.position.set(ax * 0.52, 0.64, az * 0.52);
    group.add(arm);

    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10), limeMat);
    motor.position.set(ax, 0.69, az);
    group.add(motor);

    const rotorDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 16), rotorMat);
    rotorDisc.position.set(ax, 0.77, az);
    rotors.push(rotorDisc);
    group.add(rotorDisc);
  }

  return { group, rotors };
}

export function buildHarvesterGroup(): { group: THREE.Group; reel: THREE.Group } {
  const group = new THREE.Group();
  const greenMat = new THREE.MeshPhysicalMaterial({
    color: 0x065f46,
    metalness: 0.4,
    roughness: 0.28,
    clearcoat: 0.85,
  });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e2522, metalness: 0.75, roughness: 0.4 });
  const limeTrim = new THREE.MeshStandardMaterial({ color: 0xa3e635, metalness: 0.3, roughness: 0.3 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x99f6e4,
    roughness: 0.1,
    transparent: true,
    opacity: 0.45,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 3.1), greenMat);
  hull.position.set(0, 1.32, -0.2);
  hull.castShadow = true;
  group.add(hull);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 2.9), limeTrim);
  stripe.position.set(0, 1.65, -0.2);
  group.add(stripe);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 1.0), glass);
  cab.position.set(0, 2.15, 0.85);
  group.add(cab);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 1.15), greenMat);
  roof.position.set(0, 2.66, 0.85);
  group.add(roof);

  // Crawler tracks
  [-0.86, 0.86].forEach((x) => {
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 2.3), darkSteel);
    track.position.set(x, 0.34, -0.1);
    track.castShadow = true;
    group.add(track);
  });

  // Unloading auger
  const auger = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.4, 10), limeTrim);
  auger.rotation.z = Math.PI / 3;
  auger.position.set(-1.35, 2.2, -0.6);
  group.add(auger);

  // Front harvesting header & rotating reel
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.45, 0.65), darkSteel);
  headerBar.position.set(0, 0.42, 1.75);
  group.add(headerBar);

  const reel = new THREE.Group();
  reel.position.set(0, 0.72, 1.95);
  const reelAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.25, 10), limeTrim);
  reelAxis.rotation.z = Math.PI / 2;
  reel.add(reelAxis);
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const tineBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.04), darkSteel);
    tineBar.position.set(0, Math.cos(angle) * 0.28, Math.sin(angle) * 0.28);
    reel.add(tineBar);
  }
  group.add(reel);

  return { group, reel };
}

export function buildEquipmentByModelType(modelType: Model3DType): {
  group: THREE.Group;
  animate: (elapsed: number) => void;
} {
  if (modelType === 'drone') {
    const { group, rotors } = buildDroneGroup();
    return {
      group,
      animate: (elapsed) => {
        rotors.forEach((r) => {
          r.rotation.y = elapsed * 18;
        });
        group.position.y = Math.sin(elapsed * 2.5) * 0.08 + 0.15;
      },
    };
  }
  if (modelType === 'harvester') {
    const { group, reel } = buildHarvesterGroup();
    return {
      group,
      animate: (elapsed) => {
        reel.rotation.x = elapsed * 3.2;
      },
    };
  }
  if (modelType === 'rotavator' || modelType === 'tractor') {
    const { group, wheels, rotavatorDrum } = buildTractorGroup(modelType === 'rotavator');
    return {
      group,
      animate: (elapsed) => {
        wheels.forEach((w) => {
          w.rotation.x = elapsed * 1.4;
        });
        if (rotavatorDrum) rotavatorDrum.rotation.x = -elapsed * 5.0;
      },
    };
  }

  // Generic precision implement / sprayer / excavator / trailer composite group
  const group = new THREE.Group();
  const emerald = new THREE.MeshPhysicalMaterial({
    color: 0x059669,
    metalness: 0.45,
    roughness: 0.26,
    clearcoat: 0.8,
  });
  const steel = new THREE.MeshStandardMaterial({ color: 0x1e2522, metalness: 0.78, roughness: 0.35 });
  const lime = new THREE.MeshStandardMaterial({ color: 0xa3e635, metalness: 0.3, roughness: 0.3 });

  if (modelType === 'sprayer') {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.5, 16), emerald);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(0, 1.05, 0);
    tank.castShadow = true;
    group.add(tank);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 1.2), steel);
    frame.position.set(0, 0.42, 0);
    group.add(frame);

    const boom = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.08), lime);
    boom.position.set(0, 1.0, -0.75);
    group.add(boom);
  } else if (modelType === 'excavator') {
    const tracks = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 2.2), steel);
    tracks.position.set(0, 0.22, 0);
    group.add(tracks);

    const house = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.5), emerald);
    house.position.set(0, 0.95, -0.2);
    house.castShadow = true;
    group.add(house);

    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.65, 0.26), lime);
    boom.position.set(0.35, 1.65, 0.75);
    boom.rotation.x = Math.PI / 5;
    group.add(boom);

    const bucket = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.45), steel);
    bucket.position.set(0.35, 0.85, 1.45);
    group.add(bucket);
  } else {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 1.6), steel);
    frame.position.set(0, 0.55, 0);
    frame.castShadow = true;
    group.add(frame);

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.58, 1.35), emerald);
    body.position.set(0, 0.92, 0);
    body.castShadow = true;
    group.add(body);

    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.12), lime);
    bar.position.set(0, 1.25, 0.65);
    group.add(bar);

    [-0.95, 0.95].forEach((x) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), steel);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.36, -0.1);
      group.add(wheel);
    });
  }

  return {
    group,
    animate: (elapsed) => {
      group.rotation.y = Math.sin(elapsed * 0.4) * 0.15;
    },
  };
}
