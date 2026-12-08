import * as THREE from 'three';
import { COURT_CONFIG } from '../config/trainingConfig';

export type AthleteAnimState = 'Idle' | 'Ready' | 'Aiming' | 'Throwing' | 'FollowThrough';

export interface AthleteRig {
  group: THREE.Group;
  heldBoule: THREE.Mesh;
  setPoseParams: (params: {
    state: AthleteAnimState;
    powerPercent: number;
    elevationDeg: number;
    yawDeg: number;
    stanceX: number;
    distanceMeters: number;
  }) => void;
  triggerThrow: (onRelease: (releaseWorldPos: THREE.Vector3) => void) => void;
  update: (delta: number) => void;
  getReleasePreviewPos: (out: THREE.Vector3) => THREE.Vector3;
  dispose: () => void;
}

const _worldPos = new THREE.Vector3();

export function createPetanqueAthlete(
  scene: THREE.Scene,
  bouleMaterial: THREE.Material,
): AthleteRig {
  const disposables: { dispose: () => void }[] = [];
  const root = new THREE.Group();

  // Materials matching the 10 source posters:
  // Grey-navy sport polo, dark navy shorts, white-navy sneakers, athletic skin, dark hair
  const poloMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd4,
    roughness: 0.72,
    metalness: 0.02,
  });
  const navyTrimMat = new THREE.MeshStandardMaterial({
    color: 0x162440,
    roughness: 0.68,
    metalness: 0.05,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: 0x15223e,
    roughness: 0.78,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc58b66,
    roughness: 0.62,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x18191c,
    roughness: 0.85,
    metalness: 0.04,
  });
  const shoeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.52,
    metalness: 0.05,
  });
  const shoeNavyMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a6e,
    roughness: 0.58,
    metalness: 0.05,
  });
  disposables.push(
    poloMat,
    navyTrimMat,
    shortsMat,
    skinMat,
    hairMat,
    shoeWhiteMat,
    shoeNavyMat,
  );

  // Pelvis pivot (center of mass at ~0.92m height)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  root.add(pelvis);

  const pelvisMeshGeo = new THREE.BoxGeometry(0.32, 0.14, 0.21);
  const pelvisMesh = new THREE.Mesh(pelvisMeshGeo, shortsMat);
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);
  disposables.push(pelvisMeshGeo);

  // Torso pivot
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  pelvis.add(torso);

  // Polo shirt torso (tapered chest + upper shoulders)
  const chestGeo = new THREE.CylinderGeometry(0.185, 0.155, 0.44, 14);
  chestGeo.scale(1.15, 1, 0.78);
  const chestMesh = new THREE.Mesh(chestGeo, poloMat);
  chestMesh.position.set(0, 0.22, 0);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torso.add(chestMesh);

  // Polo collar & navy trim
  const collarGeo = new THREE.TorusGeometry(0.088, 0.022, 8, 16);
  collarGeo.rotateX(Math.PI / 2);
  const collarMesh = new THREE.Mesh(collarGeo, navyTrimMat);
  collarMesh.position.set(0, 0.445, 0);
  torso.add(collarMesh);

  const stripeGeo = new THREE.BoxGeometry(0.03, 0.12, 0.02);
  const placket = new THREE.Mesh(stripeGeo, navyTrimMat);
  placket.position.set(0, 0.37, -0.13);
  torso.add(placket);
  disposables.push(chestGeo, collarGeo, stripeGeo);

  // Neck & Head
  const neckGeo = new THREE.CylinderGeometry(0.052, 0.058, 0.09, 10);
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.position.set(0, 0.48, 0);
  torso.add(neckMesh);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torso.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.105, 18, 16);
  headGeo.scale(0.92, 1.06, 0.96);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.position.set(0, 0.04, 0);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Short dark hair cap + back/sides
  const hairTopGeo = new THREE.SphereGeometry(0.109, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  hairTopGeo.scale(0.94, 1.04, 0.99);
  const hairTop = new THREE.Mesh(hairTopGeo, hairMat);
  hairTop.position.set(0, 0.048, 0.012);
  hairTop.rotation.x = 0.18;
  hairTop.castShadow = true;
  headGroup.add(hairTop);

  const hairBackGeo = new THREE.CylinderGeometry(0.094, 0.082, 0.075, 12);
  const hairBack = new THREE.Mesh(hairBackGeo, hairMat);
  hairBack.position.set(0, 0.01, 0.028);
  headGroup.add(hairBack);
  disposables.push(neckGeo, headGeo, hairTopGeo, hairBackGeo);

  // Shared Arm & Leg Geometries
  const sleeveGeo = new THREE.CylinderGeometry(0.055, 0.052, 0.15, 10);
  const cuffGeo = new THREE.CylinderGeometry(0.054, 0.054, 0.025, 10);
  const upperArmSkinGeo = new THREE.CylinderGeometry(0.044, 0.04, 0.14, 10);
  const forearmGeo = new THREE.CylinderGeometry(0.039, 0.032, 0.25, 10);
  const handGeo = new THREE.SphereGeometry(0.038, 10, 10);
  handGeo.scale(0.85, 1.15, 0.72);
  disposables.push(sleeveGeo, cuffGeo, upperArmSkinGeo, forearmGeo, handGeo);

  // Left Arm (balance arm)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.22, 0.41, 0);
  torso.add(leftShoulder);

  const lSleeve = new THREE.Mesh(sleeveGeo, poloMat);
  lSleeve.position.set(0, -0.06, 0);
  lSleeve.castShadow = true;
  leftShoulder.add(lSleeve);

  const lCuff = new THREE.Mesh(cuffGeo, navyTrimMat);
  lCuff.position.set(0, -0.13, 0);
  leftShoulder.add(lCuff);

  const lUpperSkin = new THREE.Mesh(upperArmSkinGeo, skinMat);
  lUpperSkin.position.set(0, -0.2, 0);
  lUpperSkin.castShadow = true;
  leftShoulder.add(lUpperSkin);

  const leftElbow = new THREE.Group();
  leftElbow.position.set(0, -0.27, 0);
  leftShoulder.add(leftElbow);

  const lForearm = new THREE.Mesh(forearmGeo, skinMat);
  lForearm.position.set(0, -0.125, 0);
  lForearm.castShadow = true;
  leftElbow.add(lForearm);

  const lHand = new THREE.Mesh(handGeo, skinMat);
  lHand.position.set(0, -0.27, 0);
  leftElbow.add(lHand);

  // Right Arm (throwing arm holding steel boule)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.22, 0.41, 0);
  torso.add(rightShoulder);

  const rSleeve = new THREE.Mesh(sleeveGeo, poloMat);
  rSleeve.position.set(0, -0.06, 0);
  rSleeve.castShadow = true;
  rightShoulder.add(rSleeve);

  const rCuff = new THREE.Mesh(cuffGeo, navyTrimMat);
  rCuff.position.set(0, -0.13, 0);
  rightShoulder.add(rCuff);

  const rUpperSkin = new THREE.Mesh(upperArmSkinGeo, skinMat);
  rUpperSkin.position.set(0, -0.2, 0);
  rUpperSkin.castShadow = true;
  rightShoulder.add(rUpperSkin);

  const rightElbow = new THREE.Group();
  rightElbow.position.set(0, -0.27, 0);
  rightShoulder.add(rightElbow);

  const rForearm = new THREE.Mesh(forearmGeo, skinMat);
  rForearm.position.set(0, -0.125, 0);
  rForearm.castShadow = true;
  rightElbow.add(rForearm);

  const rHand = new THREE.Group();
  rHand.position.set(0, -0.27, 0);
  rightElbow.add(rHand);

  const rHandMesh = new THREE.Mesh(handGeo, skinMat);
  rHand.add(rHandMesh);

  // Held steel boule in right hand
  const heldBouleGeo = new THREE.SphereGeometry(COURT_CONFIG.bouleRadius, 24, 20);
  const heldBoule = new THREE.Mesh(heldBouleGeo, bouleMaterial);
  heldBoule.position.set(0, -0.02, -0.04);
  heldBoule.castShadow = true;
  rHand.add(heldBoule);
  disposables.push(heldBouleGeo);

  // Legs (Shorts + Calves + White/Navy Sneakers)
  const thighShortGeo = new THREE.CylinderGeometry(0.088, 0.074, 0.28, 12);
  const thighSkinGeo = new THREE.CylinderGeometry(0.064, 0.056, 0.14, 10);
  const shinGeo = new THREE.CylinderGeometry(0.054, 0.042, 0.36, 10);
  const shoeUpperGeo = new THREE.BoxGeometry(0.105, 0.075, 0.24);
  const shoeSoleGeo = new THREE.BoxGeometry(0.11, 0.028, 0.25);
  const shoeAccentGeo = new THREE.BoxGeometry(0.108, 0.036, 0.08);
  disposables.push(
    thighShortGeo,
    thighSkinGeo,
    shinGeo,
    shoeUpperGeo,
    shoeSoleGeo,
    shoeAccentGeo,
  );

  function buildLeg(sideX: number) {
    const hip = new THREE.Group();
    hip.position.set(sideX, -0.04, 0);
    pelvis.add(hip);

    const shortMesh = new THREE.Mesh(thighShortGeo, shortsMat);
    shortMesh.position.set(0, -0.14, 0);
    shortMesh.castShadow = true;
    hip.add(shortMesh);

    const thighSkin = new THREE.Mesh(thighSkinGeo, skinMat);
    thighSkin.position.set(0, -0.34, 0);
    thighSkin.castShadow = true;
    hip.add(thighSkin);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const shinMesh = new THREE.Mesh(shinGeo, skinMat);
    shinMesh.position.set(0, -0.18, 0);
    shinMesh.castShadow = true;
    knee.add(shinMesh);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.37, 0);
    knee.add(ankle);

    const shoeUpper = new THREE.Mesh(shoeUpperGeo, shoeWhiteMat);
    shoeUpper.position.set(0, -0.035, -0.04);
    shoeUpper.castShadow = true;
    ankle.add(shoeUpper);

    const shoeSole = new THREE.Mesh(shoeSoleGeo, shoeNavyMat);
    shoeSole.position.set(0, -0.08, -0.04);
    shoeSole.castShadow = true;
    ankle.add(shoeSole);

    const shoeHeel = new THREE.Mesh(shoeAccentGeo, shoeNavyMat);
    shoeHeel.position.set(0, -0.035, 0.045);
    ankle.add(shoeHeel);

    return { hip, knee, ankle };
  }

  const leftLeg = buildLeg(-0.105);
  const rightLeg = buildLeg(0.105);

  scene.add(root);

  // Animation state
  let currentState: AthleteAnimState = 'Ready';
  let targetPower = 70;
  let targetElevation = 35;
  let targetYaw = 0;
  let targetStanceX = 0;
  let targetDist = 10;

  let throwProgress = 0;
  let isThrowing = false;
  let releaseFired = false;
  let releaseCallback: ((pos: THREE.Vector3) => void) | null = null;
  let followTimer = 0;
  let idleTime = 0;

  // Current smooth joint targets (matching 1.png–10.png: right foot forward toward 10m line, left foot trailing flat behind)
  const pose = {
    pelvisY: 0.90,
    torsoPitch: -0.05,
    torsoYaw: 0,
    headPitch: 0,
    rShoulderPitch: 0.82,
    rShoulderRoll: -0.24,
    rElbowPitch: 1.42,
    lShoulderPitch: -0.06,
    lShoulderRoll: 0.14,
    lElbowPitch: 0.18,
    // Left leg trailing behind (+Z), flat on gravel
    lHipPitch: -0.18,
    lHipYaw: 0.10,
    lKneePitch: -0.12,
    lAnklePitch: 0.30,
    // Right leg leading forward (-Z toward 10m line), slight heel lift
    rHipPitch: 0.22,
    rHipYaw: -0.10,
    rKneePitch: -0.26,
    rAnklePitch: -0.12,
  };

  function setPoseParams(params: {
    state: AthleteAnimState;
    powerPercent: number;
    elevationDeg: number;
    yawDeg: number;
    stanceX: number;
    distanceMeters: number;
  }) {
    if (!isThrowing) {
      currentState = params.state;
    }
    targetPower = params.powerPercent;
    targetElevation = params.elevationDeg;
    targetYaw = params.yawDeg;
    targetStanceX = params.stanceX;
    targetDist = params.distanceMeters;
  }

  function triggerThrow(onRelease: (releaseWorldPos: THREE.Vector3) => void) {
    isThrowing = true;
    throwProgress = 0;
    releaseFired = false;
    releaseCallback = onRelease;
    currentState = 'Throwing';
    heldBoule.visible = true;
  }

  function getReleasePreviewPos(out: THREE.Vector3): THREE.Vector3 {
    // World release position aligns cleanly with stanceX and line Z = distanceMeters
    out.set(targetStanceX, COURT_CONFIG.releaseHeight, targetDist);
    return out;
  }

  function update(delta: number) {
    const dt = Math.min(delta, 0.05);
    idleTime += dt;

    // Position athlete so right throwing arm aligns over stanceX, feet behind line targetDist
    const desiredX = targetStanceX - COURT_CONFIG.athleteShoulderOffset;
    const desiredZ = targetDist + COURT_CONFIG.athleteStandBehindLine;
    root.position.x = THREE.MathUtils.damp(root.position.x, desiredX, 12, dt);
    root.position.z = THREE.MathUtils.damp(root.position.z, desiredZ, 12, dt);

    // Shoulder plane & foot alignment follows aim yaw cleanly
    const yawRad = THREE.MathUtils.degToRad(-targetYaw);
    root.rotation.y = THREE.MathUtils.damp(root.rotation.y, yawRad, 10, dt);

    const powerNorm = (targetPower - 20) / 80; // 0..1
    const elevRad = THREE.MathUtils.degToRad(targetElevation);

    if (isThrowing) {
      throwProgress += dt / 0.56; // 0.56s crisp athletic throw
      if (throwProgress < 0.34) {
        // Backswing windup (right foot planted forward, weight shifts slightly)
        const t = throwProgress / 0.34;
        pose.pelvisY = 0.86;
        pose.torsoPitch = -0.16;
        pose.rShoulderPitch = THREE.MathUtils.lerp(0.25, -1.05 - powerNorm * 0.45, t);
        pose.rElbowPitch = THREE.MathUtils.lerp(0.6, 0.15, t);
        pose.rHipPitch = 0.28;
        pose.rKneePitch = -0.38;
        pose.rAnklePitch = 0.10;
        pose.lHipPitch = -0.22;
        pose.lKneePitch = -0.16;
        pose.lAnklePitch = 0.38;
      } else if (throwProgress < 0.62) {
        // Forward catapult swing + leg extension
        const t = (throwProgress - 0.34) / 0.28;
        const releaseArmPitch = 0.68 + elevRad * 0.65;
        pose.pelvisY = THREE.MathUtils.lerp(0.86, 0.91, t);
        pose.torsoPitch = THREE.MathUtils.lerp(-0.16, -0.05, t);
        pose.rShoulderPitch = THREE.MathUtils.lerp(-1.05 - powerNorm * 0.45, releaseArmPitch, t);
        pose.rElbowPitch = THREE.MathUtils.lerp(0.15, 0.22, t);
        pose.rHipPitch = THREE.MathUtils.lerp(0.28, 0.20, t);
        pose.rKneePitch = THREE.MathUtils.lerp(-0.38, -0.20, t);
        pose.rAnklePitch = THREE.MathUtils.lerp(0.10, -0.08, t);
        pose.lHipPitch = -0.18;
        pose.lKneePitch = -0.12;
        pose.lAnklePitch = 0.30;

        if (!releaseFired && throwProgress >= 0.56) {
          releaseFired = true;
          heldBoule.visible = false;
          getReleasePreviewPos(_worldPos);
          releaseCallback?.(_worldPos.clone());
        }
      } else {
        // Follow through hold
        const releaseArmPitch = 0.88 + elevRad * 0.65;
        pose.pelvisY = 0.91;
        pose.torsoPitch = -0.04;
        pose.rShoulderPitch = releaseArmPitch;
        pose.rElbowPitch = 0.18;
        pose.rHipPitch = 0.20;
        pose.rKneePitch = -0.20;
        pose.rAnklePitch = -0.08;
        pose.lHipPitch = -0.18;
        pose.lKneePitch = -0.12;
        pose.lAnklePitch = 0.30;
      }

      if (throwProgress >= 1.0) {
        isThrowing = false;
        currentState = 'FollowThrough';
        followTimer = 1.4;
      }
    } else if (currentState === 'FollowThrough') {
      followTimer -= dt;
      const releaseArmPitch = 0.88 + elevRad * 0.65;
      pose.pelvisY = 0.91;
      pose.torsoPitch = -0.04;
      pose.rShoulderPitch = releaseArmPitch;
      pose.rElbowPitch = 0.18;
      if (followTimer <= 0) {
        currentState = 'Ready';
        heldBoule.visible = true;
      }
    } else if (currentState === 'Aiming') {
      heldBoule.visible = true;
      // Pendulum backswing preview proportional to power
      pose.pelvisY = 0.87;
      pose.torsoPitch = -0.14;
      pose.rShoulderPitch = -0.45 - powerNorm * 0.62;
      pose.rShoulderRoll = -0.1;
      pose.rElbowPitch = 0.18;
      pose.lShoulderPitch = -0.18;
      pose.lElbowPitch = 0.35;
      pose.rHipPitch = 0.26;
      pose.rKneePitch = -0.34;
      pose.rAnklePitch = 0.06;
      pose.lHipPitch = -0.20;
      pose.lKneePitch = -0.14;
      pose.lAnklePitch = 0.34;
    } else if (currentState === 'Ready') {
      heldBoule.visible = true;
      const breath = Math.sin(idleTime * 2.1) * 0.012;
      // Iconic stance from 1.png - 10.png: right foot forward near 10m line (heel slightly lifted), left foot trailing flat behind, right hand holding steel boule up near shoulder/head
      pose.pelvisY = 0.90 + breath * 0.15;
      pose.torsoPitch = -0.05 + breath;
      pose.rShoulderPitch = 0.82 + breath;
      pose.rShoulderRoll = -0.24;
      pose.rElbowPitch = 1.42;
      pose.lShoulderPitch = -0.06 - breath;
      pose.lShoulderRoll = 0.14;
      pose.lElbowPitch = 0.18;
      pose.lHipPitch = -0.18;
      pose.lHipYaw = 0.10;
      pose.lKneePitch = -0.12;
      pose.lAnklePitch = 0.30;
      pose.rHipPitch = 0.22;
      pose.rHipYaw = -0.10;
      pose.rKneePitch = -0.26;
      pose.rAnklePitch = -0.12;
    } else {
      // Idle
      heldBoule.visible = true;
      const breath = Math.sin(idleTime * 1.6) * 0.02;
      pose.pelvisY = 0.91;
      pose.torsoPitch = breath;
      pose.rShoulderPitch = 0.12 + breath;
      pose.rShoulderRoll = -0.14;
      pose.rElbowPitch = 0.42;
      pose.lShoulderPitch = -0.05 - breath;
      pose.lShoulderRoll = 0.14;
      pose.lElbowPitch = 0.18;
      pose.lHipPitch = -0.10;
      pose.lHipYaw = 0.08;
      pose.lKneePitch = -0.08;
      pose.lAnklePitch = 0.18;
      pose.rHipPitch = 0.12;
      pose.rHipYaw = -0.08;
      pose.rKneePitch = -0.14;
      pose.rAnklePitch = 0.02;
    }

    const dampK = isThrowing ? 24 : 10;

    pelvis.position.y = THREE.MathUtils.damp(pelvis.position.y, pose.pelvisY, dampK, dt);
    torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, pose.torsoPitch, dampK, dt);
    headGroup.rotation.x = THREE.MathUtils.damp(
      headGroup.rotation.x,
      -pose.torsoPitch * 0.65 - 0.06,
      dampK,
      dt,
    );

    rightShoulder.rotation.x = THREE.MathUtils.damp(
      rightShoulder.rotation.x,
      pose.rShoulderPitch,
      dampK,
      dt,
    );
    rightShoulder.rotation.z = THREE.MathUtils.damp(
      rightShoulder.rotation.z,
      pose.rShoulderRoll,
      dampK,
      dt,
    );
    rightElbow.rotation.x = THREE.MathUtils.damp(
      rightElbow.rotation.x,
      pose.rElbowPitch,
      dampK,
      dt,
    );

    leftShoulder.rotation.x = THREE.MathUtils.damp(
      leftShoulder.rotation.x,
      pose.lShoulderPitch,
      dampK,
      dt,
    );
    leftShoulder.rotation.z = THREE.MathUtils.damp(
      leftShoulder.rotation.z,
      pose.lShoulderRoll,
      dampK,
      dt,
    );
    leftElbow.rotation.x = THREE.MathUtils.damp(
      leftElbow.rotation.x,
      pose.lElbowPitch,
      dampK,
      dt,
    );

    leftLeg.hip.rotation.x = THREE.MathUtils.damp(leftLeg.hip.rotation.x, pose.lHipPitch, dampK, dt);
    leftLeg.hip.rotation.y = THREE.MathUtils.damp(leftLeg.hip.rotation.y, pose.lHipYaw, dampK, dt);
    leftLeg.knee.rotation.x = THREE.MathUtils.damp(
      leftLeg.knee.rotation.x,
      pose.lKneePitch,
      dampK,
      dt,
    );
    leftLeg.ankle.rotation.x = THREE.MathUtils.damp(
      leftLeg.ankle.rotation.x,
      pose.lAnklePitch,
      dampK,
      dt,
    );

    rightLeg.hip.rotation.x = THREE.MathUtils.damp(
      rightLeg.hip.rotation.x,
      pose.rHipPitch,
      dampK,
      dt,
    );
    rightLeg.hip.rotation.y = THREE.MathUtils.damp(
      rightLeg.hip.rotation.y,
      pose.rHipYaw,
      dampK,
      dt,
    );
    rightLeg.knee.rotation.x = THREE.MathUtils.damp(
      rightLeg.knee.rotation.x,
      pose.rKneePitch,
      dampK,
      dt,
    );
    rightLeg.ankle.rotation.x = THREE.MathUtils.damp(
      rightLeg.ankle.rotation.x,
      pose.rAnklePitch,
      dampK,
      dt,
    );
  }

  return {
    group: root,
    heldBoule,
    setPoseParams,
    triggerThrow,
    update,
    getReleasePreviewPos,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      scene.remove(root);
    },
  };
}
