import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  COURT_CONFIG,
  DistanceMarkerConfig,
} from '../config/trainingConfig';
import { StationConfig, SubStageConfig } from '../data/stations';
import { AthleteAnimState, createPetanqueAthlete } from './athlete';
import { createPetanqueEnvironment } from './environment';
import {
  computeTrajectoryPreview,
  PetanquePhysicsWorld,
  ShotInput,
  ShotResult,
} from './physics';
import { createContactShadowTexture, createSteelBouleTexture } from './textures';

export interface PetanqueViewportProps {
  station: StationConfig;
  stage: SubStageConfig;
  distances: DistanceMarkerConfig[];
  shotInput: ShotInput;
  cameraPreset: CameraPresetId;
  cameraTrigger: number;
  showTrajectoryPreview: boolean;
  athleteState: AthleteAnimState;
  throwRequestId: number;
  resetRequestId: number;
  onShotComplete: (result: ShotResult) => void;
  onCourtClickAim?: (aimX: number, aimZ: number) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _intersectPt = new THREE.Vector3();

export const PetanqueViewport: React.FC<PetanqueViewportProps> = ({
  station,
  stage,
  distances,
  shotInput,
  cameraPreset,
  cameraTrigger,
  showTrajectoryPreview,
  athleteState,
  throwRequestId,
  resetRequestId,
  onShotComplete,
  onCourtClickAim,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Mutable refs so React UI updates never recreate WebGL context
  const propsRef = useRef({
    station,
    stage,
    distances,
    shotInput,
    cameraPreset,
    showTrajectoryPreview,
    athleteState,
    onShotComplete,
    onCourtClickAim,
  });
  propsRef.current = {
    station,
    stage,
    distances,
    shotInput,
    cameraPreset,
    showTrajectoryPreview,
    athleteState,
    onShotComplete,
    onCourtClickAim,
  };

  const simApiRef = useRef<{
    syncMarkers: () => void;
    syncBalls: () => void;
    syncPreview: () => void;
    triggerThrow: () => void;
    resetShot: () => void;
    snapCameraToPreset: () => void;
  } | null>(null);

  // Initialize Three.js Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Sunlit park horizon atmosphere
    const skyColor = new THREE.Color(0xb9cbb6);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0xb9cbb6, 0.017);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    const initialPreset =
      CAMERA_PRESETS.find((p) => p.id === propsRef.current.cameraPreset) ?? CAMERA_PRESETS[0];
    const initPos = initialPreset.getPosition(
      propsRef.current.shotInput.distanceMeters,
      propsRef.current.shotInput.stanceX,
    );
    const initLook = initialPreset.getTarget(
      propsRef.current.shotInput.distanceMeters,
      propsRef.current.shotInput.stanceX,
    );
    camera.position.set(initPos[0], initPos[1], initPos[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 1.6;
    controls.maxDistance = 22;
    controls.target.set(initLook[0], initLook[1], initLook[2]);
    controls.update();

    let isAutoCameraTransition = false;
    controls.addEventListener('start', () => {
      isAutoCameraTransition = false;
    });

    // Warm angled sunlight + cool sky/ground fill + soft rim light
    const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x5c4b37, 0.72);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.25);
    sunLight.position.set(9, 13, 6);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 38;
    sunLight.shadow.camera.left = -9;
    sunLight.shadow.camera.right = 9;
    sunLight.shadow.camera.top = 12;
    sunLight.shadow.camera.bottom = -12;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.45);
    rimLight.position.set(-7, 6, -8);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Shared Boule & Jack Materials
    const steelTex = createSteelBouleTexture(maxAniso);
    const contactShadowTex = createContactShadowTexture();

    const targetSteelMat = new THREE.MeshPhysicalMaterial({
      map: steelTex,
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.19,
      clearcoat: 0.35,
      clearcoatRoughness: 0.15,
    });
    const obstacleSteelMat = new THREE.MeshPhysicalMaterial({
      map: steelTex,
      color: 0x94a3b8,
      metalness: 0.85,
      roughness: 0.28,
    });
    const thrownSteelMat = new THREE.MeshPhysicalMaterial({
      map: steelTex,
      color: 0xf8fafc,
      metalness: 0.94,
      roughness: 0.14,
      clearcoat: 0.5,
    });
    const jackMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.42,
      metalness: 0.06,
    });
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    });

    // Build Environment & Athlete
    const env = createPetanqueEnvironment(scene, maxAniso);
    env.updateDistanceMarkers(propsRef.current.distances, propsRef.current.shotInput.distanceMeters);

    const athlete = createPetanqueAthlete(scene, thrownSteelMat);

    // Physics world
    const physics = new PetanquePhysicsWorld(
      propsRef.current.station,
      propsRef.current.stage,
      propsRef.current.shotInput,
    );

    // Ball Meshes Pool
    const bouleGeo = new THREE.SphereGeometry(COURT_CONFIG.bouleRadius, 28, 24);
    const jackGeo = new THREE.SphereGeometry(COURT_CONFIG.jackRadius, 20, 16);
    const shadowGeo = new THREE.PlaneGeometry(0.18, 0.18);
    shadowGeo.rotateX(-Math.PI / 2);

    const activeRingGeo = new THREE.RingGeometry(0.078, 0.098, 28);
    activeRingGeo.rotateX(-Math.PI / 2);
    const activeRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const forbiddenRingMat = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    // Thrown Ball Mesh
    const thrownMesh = new THREE.Mesh(bouleGeo, thrownSteelMat);
    thrownMesh.castShadow = true;
    thrownMesh.visible = false;
    scene.add(thrownMesh);

    const thrownShadow = new THREE.Mesh(shadowGeo, shadowPlaneMat);
    thrownShadow.visible = false;
    scene.add(thrownShadow);

    // Court Balls Group
    const courtBallsGroup = new THREE.Group();
    scene.add(courtBallsGroup);
    let courtBallViews: {
      id: string;
      mesh: THREE.Mesh;
      shadow: THREE.Mesh;
      ring: THREE.Mesh | null;
    }[] = [];

    function rebuildCourtBallMeshes() {
      while (courtBallsGroup.children.length > 0) {
        courtBallsGroup.remove(courtBallsGroup.children[0]);
      }
      courtBallViews = physics.courtBalls.map((b) => {
        const isJack = b.role === 'jack' || b.role === 'jack-obstacle';
        const geo = isJack ? jackGeo : bouleGeo;
        const mat = isJack
          ? jackMat
          : b.role === 'obstacle'
            ? obstacleSteelMat
            : targetSteelMat;
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(b.pos);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        courtBallsGroup.add(mesh);

        const shadow = new THREE.Mesh(shadowGeo, shadowPlaneMat);
        shadow.position.set(b.pos.x, 0.004, b.pos.z);
        shadow.scale.setScalar(isJack ? 0.68 : 1.0);
        courtBallsGroup.add(shadow);

        let ring: THREE.Mesh | null = null;
        const isPrimaryTarget = propsRef.current.stage.activeTargetIds.includes(b.id);
        const isForbidden = propsRef.current.stage.forbiddenBallIds.includes(b.id);

        if (isPrimaryTarget) {
          ring = new THREE.Mesh(activeRingGeo, activeRingMat);
          ring.position.set(b.pos.x, 0.006, b.pos.z);
          courtBallsGroup.add(ring);
        } else if (isForbidden) {
          ring = new THREE.Mesh(activeRingGeo, forbiddenRingMat);
          ring.position.set(b.pos.x, 0.006, b.pos.z);
          ring.scale.setScalar(isJack ? 0.72 : 0.92);
          courtBallsGroup.add(ring);
        }

        return { id: b.id, mesh, shadow, ring };
      });
    }

    // Aiming Trajectory Preview Line & Landing Reticle
    const previewLineMat = new THREE.LineDashedMaterial({
      color: 0xfacc15,
      dashSize: 0.22,
      gapSize: 0.12,
      transparent: true,
      opacity: 0.88,
    });
    const previewLineGeo = new THREE.BufferGeometry();
    const previewLine = new THREE.Line(previewLineGeo, previewLineMat);
    scene.add(previewLine);

    const reticleGeo = new THREE.RingGeometry(0.065, 0.095, 28);
    reticleGeo.rotateX(-Math.PI / 2);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const landingReticle = new THREE.Mesh(reticleGeo, reticleMat);
    scene.add(landingReticle);

    // Recorded actual flight path ribbon after throw
    const flightLineMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
    });
    const flightLineGeo = new THREE.BufferGeometry();
    const flightLine = new THREE.Line(flightLineGeo, flightLineMat);
    flightLine.visible = false;
    scene.add(flightLine);

    function syncPreview() {
      const { showTrajectoryPreview: show, shotInput: inp } = propsRef.current;
      const visible = show && !physics.isRunning;
      previewLine.visible = visible;
      landingReticle.visible = visible;

      if (visible) {
        const { points, landingPoint } = computeTrajectoryPreview(inp);
        previewLine.geometry.dispose();
        previewLine.geometry = new THREE.BufferGeometry().setFromPoints(points);
        previewLine.computeLineDistances();
        landingReticle.position.set(landingPoint.x, 0.009, landingPoint.z);
      }
    }

    function syncFlightTrail() {
      if (physics.flightPath.length >= 2) {
        flightLine.visible = true;
        flightLine.geometry.dispose();
        flightLine.geometry = new THREE.BufferGeometry().setFromPoints(physics.flightPath);
      } else {
        flightLine.visible = false;
      }
    }

    rebuildCourtBallMeshes();
    syncPreview();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Bind imperative simulation API
    simApiRef.current = {
      syncMarkers: () => {
        env.updateDistanceMarkers(
          propsRef.current.distances,
          propsRef.current.shotInput.distanceMeters,
        );
      },
      syncBalls: () => {
        physics.resetLayout(
          propsRef.current.station,
          propsRef.current.stage,
          propsRef.current.shotInput,
        );
        thrownMesh.visible = false;
        thrownShadow.visible = false;
        flightLine.visible = false;
        rebuildCourtBallMeshes();
        syncPreview();
      },
      syncPreview,
      triggerThrow: () => {
        if (physics.isRunning) return;
        physics.resetLayout(
          propsRef.current.station,
          propsRef.current.stage,
          propsRef.current.shotInput,
        );
        rebuildCourtBallMeshes();
        thrownMesh.visible = false;
        thrownShadow.visible = false;
        flightLine.visible = false;
        previewLine.visible = false;
        landingReticle.visible = false;

        athlete.triggerThrow((releaseWorldPos) => {
          thrownMesh.visible = true;
          thrownShadow.visible = true;
          physics.launch(releaseWorldPos, propsRef.current.shotInput, (res) => {
            syncFlightTrail();
            propsRef.current.onShotComplete(res);
          });
        });
      },
      resetShot: () => {
        physics.resetLayout(
          propsRef.current.station,
          propsRef.current.stage,
          propsRef.current.shotInput,
        );
        thrownMesh.visible = false;
        thrownShadow.visible = false;
        flightLine.visible = false;
        athlete.heldBoule.visible = true;
        rebuildCourtBallMeshes();
        syncPreview();
      },
      snapCameraToPreset: () => {
        isAutoCameraTransition = true;
      },
    };

    // Click on court surface to aim directly
    let pointerDownPos = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 5 || physics.isRunning) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayMouse, camera);
      if (raycaster.ray.intersectPlane(_groundPlane, _intersectPt)) {
        if (
          Math.abs(_intersectPt.x) <= COURT_CONFIG.halfWidth &&
          _intersectPt.z >= COURT_CONFIG.minZ &&
          _intersectPt.z <= COURT_CONFIG.maxZ
        ) {
          propsRef.current.onCourtClickAim?.(_intersectPt.x, _intersectPt.z);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize handling
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // WebGL Context loss guards
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Render loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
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

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);

      const cur = propsRef.current;

      // Update athlete rig pose
      athlete.setPoseParams({
        state: cur.athleteState,
        powerPercent: cur.shotInput.powerPercent,
        elevationDeg: cur.shotInput.elevationDeg,
        yawDeg: cur.shotInput.yawDeg,
        stanceX: cur.shotInput.stanceX,
        distanceMeters: cur.shotInput.distanceMeters,
      });
      athlete.update(delta);

      // Step physics
      if (physics.isRunning) {
        physics.step(delta);
        thrownMesh.position.copy(physics.thrownBall.pos);
        thrownMesh.rotation.x -= delta * (cur.shotInput.backspin ? -10 : 8);
        thrownShadow.position.set(
          physics.thrownBall.pos.x,
          0.004,
          physics.thrownBall.pos.z,
        );
        const hScale = THREE.MathUtils.clamp(1 - physics.thrownBall.pos.y * 0.25, 0.35, 1);
        thrownShadow.scale.setScalar(hScale);
        syncFlightTrail();
      }

      // Sync court ball meshes with physics bodies
      for (let i = 0; i < courtBallViews.length; i++) {
        const view = courtBallViews[i];
        const body = physics.courtBalls[i];
        if (!body) continue;
        view.mesh.position.copy(body.pos);
        view.shadow.position.set(body.pos.x, 0.004, body.pos.z);
        if (view.ring) {
          view.ring.position.set(body.initialPos.x, 0.006, body.initialPos.z);
        }
      }

      // Smooth camera preset transition
      if (isAutoCameraTransition) {
        const preset =
          CAMERA_PRESETS.find((p) => p.id === cur.cameraPreset) ?? CAMERA_PRESETS[0];
        const pArr = preset.getPosition(cur.shotInput.distanceMeters, cur.shotInput.stanceX);
        const lArr = preset.getTarget(cur.shotInput.distanceMeters, cur.shotInput.stanceX);
        _camTargetPos.set(pArr[0], pArr[1], pArr[2]);
        _camTargetLook.set(lArr[0], lArr[1], lArr[2]);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 6.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 6.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 6.5, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, 6.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, 6.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, 6.5, delta);

        if (
          camera.position.distanceToSquared(_camTargetPos) < 0.0004 &&
          controls.target.distanceToSquared(_camTargetLook) < 0.0004
        ) {
          isAutoCameraTransition = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      athlete.dispose();
      env.dispose();
      steelTex.dispose();
      contactShadowTex.dispose();
      targetSteelMat.dispose();
      obstacleSteelMat.dispose();
      thrownSteelMat.dispose();
      jackMat.dispose();
      shadowPlaneMat.dispose();
      bouleGeo.dispose();
      jackGeo.dispose();
      shadowGeo.dispose();
      activeRingGeo.dispose();
      activeRingMat.dispose();
      forbiddenRingMat.dispose();
      previewLineMat.dispose();
      previewLine.geometry.dispose();
      reticleGeo.dispose();
      reticleMat.dispose();
      flightLineMat.dispose();
      flightLine.geometry.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync distances & active distance marker
  useEffect(() => {
    simApiRef.current?.syncMarkers();
    simApiRef.current?.syncPreview();
  }, [distances, shotInput.distanceMeters]);

  // Sync station / stage / target offset layout
  useEffect(() => {
    simApiRef.current?.syncBalls();
  }, [station.id, stage.id, shotInput.targetOffsetX, shotInput.targetOffsetZ]);

  // Sync trajectory preview when aiming sliders change
  useEffect(() => {
    simApiRef.current?.syncPreview();
  }, [
    shotInput.stanceX,
    shotInput.powerPercent,
    shotInput.elevationDeg,
    shotInput.yawDeg,
    shotInput.backspin,
    showTrajectoryPreview,
  ]);

  // Sync camera preset changes
  useEffect(() => {
    simApiRef.current?.snapCameraToPreset();
  }, [cameraPreset, cameraTrigger, shotInput.distanceMeters]);

  // Trigger throw on button click
  useEffect(() => {
    if (throwRequestId > 0) {
      simApiRef.current?.triggerThrow();
    }
  }, [throwRequestId]);

  // Reset shot on retry
  useEffect(() => {
    if (resetRequestId > 0) {
      simApiRef.current?.resetShot();
    }
  }, [resetRequestId]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-crosshair"
      aria-label="สนามฝึกเปตอง 3 มิติ"
    />
  );
};
