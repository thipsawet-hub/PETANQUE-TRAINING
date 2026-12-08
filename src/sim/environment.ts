import * as THREE from 'three';
import { COURT_CONFIG, DistanceMarkerConfig } from '../config/trainingConfig';
import {
  createAFrameSignTexture,
  createGravelTextures,
  createGrassTexture,
  createWoodTexture,
} from './textures';

export interface EnvironmentHandle {
  group: THREE.Group;
  updateDistanceMarkers: (distances: DistanceMarkerConfig[], activeMeters: number) => void;
  dispose: () => void;
}

function buildParkBench(woodMat: THREE.Material, ironMat: THREE.Material): THREE.Group {
  const bench = new THREE.Group();

  // Legs (left & right iron frames)
  const legGeo = new THREE.BoxGeometry(0.06, 0.44, 0.52);
  const leftLeg = new THREE.Mesh(legGeo, ironMat);
  leftLeg.position.set(-0.72, 0.22, 0);
  leftLeg.castShadow = true;
  leftLeg.receiveShadow = true;
  bench.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, ironMat);
  rightLeg.position.set(0.72, 0.22, 0);
  rightLeg.castShadow = true;
  rightLeg.receiveShadow = true;
  bench.add(rightLeg);

  // Back uprights
  const postGeo = new THREE.BoxGeometry(0.05, 0.46, 0.05);
  for (const sx of [-0.72, 0.72]) {
    const post = new THREE.Mesh(postGeo, ironMat);
    post.position.set(sx, 0.64, -0.22);
    post.rotation.x = -0.15;
    post.castShadow = true;
    bench.add(post);
  }

  // Seat slats (3 planks)
  const slatGeo = new THREE.BoxGeometry(1.7, 0.04, 0.14);
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(slatGeo, woodMat);
    slat.position.set(0, 0.45, -0.15 + i * 0.16);
    slat.castShadow = true;
    slat.receiveShadow = true;
    bench.add(slat);
  }

  // Backrest slats (2 planks)
  for (let i = 0; i < 2; i++) {
    const back = new THREE.Mesh(slatGeo, woodMat);
    back.position.set(0, 0.65 + i * 0.17, -0.23 - i * 0.025);
    back.rotation.x = Math.PI / 2 - 0.15;
    back.castShadow = true;
    back.receiveShadow = true;
    bench.add(back);
  }

  return bench;
}

function buildParkTree(
  barkMat: THREE.Material,
  foliageMats: THREE.Material[],
  scale: number,
  seed: number,
): THREE.Group {
  const tree = new THREE.Group();

  // Main trunk
  const trunkGeo = new THREE.CylinderGeometry(0.18 * scale, 0.32 * scale, 3.8 * scale, 8);
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.position.y = 1.9 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Two angled boughs
  const boughGeo = new THREE.CylinderGeometry(0.08 * scale, 0.16 * scale, 2.0 * scale, 7);
  const b1 = new THREE.Mesh(boughGeo, barkMat);
  b1.position.set(-0.55 * scale, 3.5 * scale, 0.15 * scale);
  b1.rotation.z = 0.55;
  b1.castShadow = true;
  tree.add(b1);

  const b2 = new THREE.Mesh(boughGeo, barkMat);
  b2.position.set(0.5 * scale, 3.6 * scale, -0.2 * scale);
  b2.rotation.z = -0.48;
  b2.castShadow = true;
  tree.add(b2);

  // Multi-cluster leafy canopy (4–5 overlapping organic spheres)
  const clusters: [number, number, number, number][] = [
    [0, 4.9, 0, 1.85],
    [-1.15, 4.3, 0.45, 1.35],
    [1.1, 4.4, -0.35, 1.4],
    [0.25, 4.5, 1.05, 1.25],
    [-0.35, 5.5, -0.55, 1.3],
  ];

  clusters.forEach(([cx, cy, cz, cr], idx) => {
    const mat = foliageMats[(seed + idx) % foliageMats.length];
    const geo = new THREE.IcosahedronGeometry(cr * scale, 2);
    const crown = new THREE.Mesh(geo, mat);
    crown.position.set(cx * scale, cy * scale, cz * scale);
    crown.scale.set(1.12, 0.86, 1.08);
    crown.castShadow = true;
    crown.receiveShadow = true;
    tree.add(crown);
  });

  return tree;
}

export function createPetanqueEnvironment(
  scene: THREE.Scene,
  maxAnisotropy: number,
): EnvironmentHandle {
  const root = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const markerGroup = new THREE.Group();
  let markerDisposables: { dispose: () => void }[] = [];

  // Textures & Materials
  const { map: gravelMap, bumpMap: gravelBump } = createGravelTextures(maxAnisotropy);
  const darkWoodTex = createWoodTexture(maxAnisotropy, true);
  const benchWoodTex = createWoodTexture(maxAnisotropy, false);
  const grassTex = createGrassTexture(maxAnisotropy);
  disposables.push(gravelMap, gravelBump, darkWoodTex, benchWoodTex, grassTex);

  // 1. Extended natural park lawn + dirt apron (never a floating box)
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.94,
    metalness: 0.0,
  });
  const grassGeo = new THREE.PlaneGeometry(130, 130);
  grassGeo.rotateX(-Math.PI / 2);
  const grassMesh = new THREE.Mesh(grassGeo, grassMat);
  grassMesh.position.y = -0.025;
  grassMesh.receiveShadow = true;
  root.add(grassMesh);
  disposables.push(grassMat, grassGeo);

  // Dirt/soil path apron flanking the wooden borders (matching the poster perimeter)
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0x8e7457,
    roughness: 0.95,
    metalness: 0.0,
  });
  const apronGeo = new THREE.PlaneGeometry(7.2, 19.5);
  apronGeo.rotateX(-Math.PI / 2);
  const apronMesh = new THREE.Mesh(apronGeo, apronMat);
  apronMesh.position.set(0, -0.014, (COURT_CONFIG.minZ + COURT_CONFIG.maxZ) * 0.5);
  apronMesh.receiveShadow = true;
  root.add(apronMesh);
  disposables.push(apronMat, apronGeo);

  // 2. Gravel Petanque Court Floor (4.0m wide x 15.1m long)
  const courtLength = COURT_CONFIG.maxZ - COURT_CONFIG.minZ;
  const courtCenterZ = (COURT_CONFIG.minZ + COURT_CONFIG.maxZ) * 0.5;
  const gravelMat = new THREE.MeshStandardMaterial({
    map: gravelMap,
    bumpMap: gravelBump,
    bumpScale: 0.018,
    roughness: 0.92,
    metalness: 0.02,
  });
  const gravelGeo = new THREE.PlaneGeometry(COURT_CONFIG.width, courtLength);
  gravelGeo.rotateX(-Math.PI / 2);
  const gravelMesh = new THREE.Mesh(gravelGeo, gravelMat);
  gravelMesh.position.set(0, COURT_CONFIG.gravelY, courtCenterZ);
  gravelMesh.receiveShadow = true;
  root.add(gravelMesh);
  disposables.push(gravelMat, gravelGeo);

  // 3. Dark Timber Court Borders (railroad-tie beams)
  const timberMat = new THREE.MeshStandardMaterial({
    map: darkWoodTex,
    roughness: 0.85,
    metalness: 0.04,
  });
  const bh = COURT_CONFIG.borderHeight;
  const bt = COURT_CONFIG.borderThickness;
  const sideBeamLen = courtLength + bt * 2;
  const sideBeamGeo = new THREE.BoxGeometry(bt, bh, sideBeamLen);

  const leftBeam = new THREE.Mesh(sideBeamGeo, timberMat);
  leftBeam.position.set(-COURT_CONFIG.halfWidth - bt * 0.5, bh * 0.5 - 0.02, courtCenterZ);
  leftBeam.castShadow = true;
  leftBeam.receiveShadow = true;
  root.add(leftBeam);

  const rightBeam = new THREE.Mesh(sideBeamGeo, timberMat);
  rightBeam.position.set(COURT_CONFIG.halfWidth + bt * 0.5, bh * 0.5 - 0.02, courtCenterZ);
  rightBeam.castShadow = true;
  rightBeam.receiveShadow = true;
  root.add(rightBeam);

  const endBeamGeo = new THREE.BoxGeometry(COURT_CONFIG.width, bh, bt);
  const farBeam = new THREE.Mesh(endBeamGeo, timberMat);
  farBeam.position.set(0, bh * 0.5 - 0.02, COURT_CONFIG.minZ - bt * 0.5);
  farBeam.castShadow = true;
  farBeam.receiveShadow = true;
  root.add(farBeam);

  const nearBeam = new THREE.Mesh(endBeamGeo, timberMat);
  nearBeam.position.set(0, bh * 0.5 - 0.02, COURT_CONFIG.maxZ + bt * 0.5);
  nearBeam.castShadow = true;
  nearBeam.receiveShadow = true;
  root.add(nearBeam);
  disposables.push(timberMat, sideBeamGeo, endBeamGeo);

  // 4. Park Benches & Trash Bin (matching background composition of 1.png - 10.png)
  const benchWoodMat = new THREE.MeshStandardMaterial({
    map: benchWoodTex,
    roughness: 0.78,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.6,
    metalness: 0.5,
  });
  disposables.push(benchWoodMat, ironMat);

  const rearBench = buildParkBench(benchWoodMat, ironMat);
  rearBench.position.set(0.1, 0, -5.8);
  root.add(rearBench);

  const sideBench = buildParkBench(benchWoodMat, ironMat);
  sideBench.position.set(3.25, 0, 4.8);
  sideBench.rotation.y = -Math.PI / 2;
  root.add(sideBench);

  // Park waste bin beside rear bench
  const binMat = new THREE.MeshStandardMaterial({
    color: 0x684831,
    roughness: 0.75,
    metalness: 0.1,
  });
  const binGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.76, 12);
  const binMesh = new THREE.Mesh(binGeo, binMat);
  binMesh.position.set(-2.3, 0.38, -6.2);
  binMesh.castShadow = true;
  binMesh.receiveShadow = true;
  root.add(binMesh);
  disposables.push(binMat, binGeo);

  // 5. Lush Park Trees framing the court (left, right, and rear grove)
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x453528,
    roughness: 0.92,
    metalness: 0.0,
  });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: 0x2e4f23, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x3b632b, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x4d7734, roughness: 0.84 }),
  ];
  disposables.push(barkMat, ...foliageMats);

  const treePlacements: [number, number, number, number][] = [
    [-4.9, -4.5, 1.18, 0],
    [-5.8, 1.5, 1.32, 1],
    [-4.6, 7.2, 1.12, 2],
    [-6.5, 12.0, 1.25, 0],
    [4.9, -3.8, 1.2, 1],
    [5.6, 2.2, 1.3, 2],
    [5.1, 8.8, 1.15, 0],
    [-3.5, -10.5, 1.4, 2],
    [0.8, -12.0, 1.5, 1],
    [4.5, -10.2, 1.35, 0],
    [-8.5, -9.0, 1.45, 1],
    [8.8, -8.5, 1.4, 2],
    [-9.5, 5.5, 1.35, 0],
    [9.4, 6.2, 1.38, 1],
  ];

  treePlacements.forEach(([tx, tz, sc, seed]) => {
    const tree = buildParkTree(barkMat, foliageMats, sc, seed);
    tree.position.set(tx, -0.02, tz);
    tree.rotation.y = seed * 1.37;
    root.add(tree);
  });

  // 6. Dynamic Distance Marker System (Yellow lines + Yellow A-frame signs)
  root.add(markerGroup);

  function clearMarkers() {
    while (markerGroup.children.length > 0) {
      markerGroup.remove(markerGroup.children[0]);
    }
    markerDisposables.forEach((d) => d.dispose());
    markerDisposables = [];
  }

  function updateDistanceMarkers(distances: DistanceMarkerConfig[], activeMeters: number) {
    clearMarkers();

    const lineWidth = COURT_CONFIG.width - 0.04;
    const lineGeo = new THREE.BoxGeometry(lineWidth, 0.008, 0.065);
    const activeLineGeo = new THREE.BoxGeometry(lineWidth, 0.012, 0.095);
    markerDisposables.push(lineGeo, activeLineGeo);

    const activeLineMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xca8a04,
      emissiveIntensity: 0.45,
      roughness: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const normalLineMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0x854d0e,
      emissiveIntensity: 0.12,
      roughness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    markerDisposables.push(activeLineMat, normalLineMat);

    // Shared A-frame panel geometry
    const boardGeo = new THREE.BoxGeometry(0.38, 0.46, 0.024);
    const hingeGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.39, 8);
    hingeGeo.rotateZ(Math.PI / 2);
    markerDisposables.push(boardGeo, hingeGeo);

    distances.forEach((dist) => {
      const isActive = Math.abs(dist.meters - activeMeters) < 0.01;
      const z = dist.meters;

      // Yellow line across gravel court
      const lineMesh = new THREE.Mesh(
        isActive ? activeLineGeo : lineGeo,
        isActive ? activeLineMat : normalLineMat,
      );
      lineMesh.position.set(0, 0.006, z);
      lineMesh.receiveShadow = true;
      markerGroup.add(lineMesh);

      // Yellow A-frame sign on the right side of the lane
      const signGroup = new THREE.Group();
      const tex = createAFrameSignTexture(dist.label, isActive, maxAnisotropy);
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.48,
        metalness: 0.05,
        emissive: isActive ? 0x713f12 : 0x000000,
        emissiveIntensity: isActive ? 0.25 : 0,
      });
      const backMat = new THREE.MeshStandardMaterial({
        color: isActive ? 0xfacc15 : 0xeab308,
        roughness: 0.55,
        metalness: 0.05,
      });
      markerDisposables.push(tex, faceMat, backMat);

      const frontPanel = new THREE.Mesh(boardGeo, faceMat);
      frontPanel.position.set(0, 0.22, 0.065);
      frontPanel.rotation.x = -0.26;
      frontPanel.castShadow = true;
      frontPanel.receiveShadow = true;
      signGroup.add(frontPanel);

      const rearPanel = new THREE.Mesh(boardGeo, backMat);
      rearPanel.position.set(0, 0.22, -0.065);
      rearPanel.rotation.x = 0.26;
      rearPanel.castShadow = true;
      rearPanel.receiveShadow = true;
      signGroup.add(rearPanel);

      const hinge = new THREE.Mesh(hingeGeo, backMat);
      hinge.position.set(0, 0.435, 0);
      signGroup.add(hinge);

      const scale = isActive ? 1.12 : 0.96;
      signGroup.scale.setScalar(scale);
      signGroup.position.set(COURT_CONFIG.halfWidth - 0.24, 0, z);
      // Slight inward angle so numbers read cleanly from over-the-shoulder view
      signGroup.rotation.y = -0.16;

      markerGroup.add(signGroup);
    });
  }

  scene.add(root);

  return {
    group: root,
    updateDistanceMarkers,
    dispose: () => {
      clearMarkers();
      disposables.forEach((d) => d.dispose());
      scene.remove(root);
    },
  };
}
