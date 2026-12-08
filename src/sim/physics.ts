import * as THREE from 'three';
import {
  COURT_CONFIG,
  PHYSICS_CONFIG,
  powerToSpeed,
} from '../config/trainingConfig';
import { BallSpec, StationConfig, SubStageConfig } from '../data/stations';

export interface ShotInput {
  distanceMeters: number;
  stanceX: number;
  targetOffsetX: number;
  targetOffsetZ: number;
  powerPercent: number;
  elevationDeg: number;
  yawDeg: number;
  backspin: boolean;
}

export interface SimBallBody {
  id: string;
  role: BallSpec['role'];
  label: string;
  radius: number;
  mass: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  angVel: THREE.Vector3;
  initialPos: THREE.Vector3;
  hitByThrown: boolean;
  hitOrder: number;
}

export type ShotOutcomeType =
  | 'CARREAU_DIRECT'
  | 'TARGET_HIT'
  | 'FOUL_OBSTACLE'
  | 'FOUL_JACK'
  | 'NEAR_MISS'
  | 'MISS';

export interface ShotResult {
  distanceMeters: number;
  powerPercent: number;
  elevationDeg: number;
  yawDeg: number;
  backspin: boolean;
  finalPos: { x: number; z: number };
  firstImpactPos: { x: number; z: number } | null;
  minDistanceToTarget: number;
  outcome: ShotOutcomeType;
  outcomeLabel: string;
  score: number;
  hitTargetIds: string[];
  hitForbiddenIds: string[];
  directAirHit: boolean;
  coachingTip: string;
}

export function createInitialVelocity(input: ShotInput): THREE.Vector3 {
  const speed = powerToSpeed(input.powerPercent);
  const elev = THREE.MathUtils.degToRad(input.elevationDeg);
  const yaw = THREE.MathUtils.degToRad(input.yawDeg);

  // Direction is toward -Z; positive yaw aims right (+X)
  const horizSpeed = speed * Math.cos(elev);
  const vy = speed * Math.sin(elev);
  const vx = horizSpeed * Math.sin(yaw);
  const vz = -horizSpeed * Math.cos(yaw);

  return new THREE.Vector3(vx, vy, vz);
}

export function computeRecommendedPower(
  distanceMeters: number,
  elevationDeg: number,
  stageOffset = 0,
): number {
  // Solve ideal ballistic speed v so projectile lands at target range d
  // y(t) = h0 + v*sin(a)*t - 0.5*g*t^2 = r_boule, x_range = v*cos(a)*t = d
  const g = PHYSICS_CONFIG.gravity;
  const h0 = COURT_CONFIG.releaseHeight - COURT_CONFIG.bouleRadius;
  const a = THREE.MathUtils.degToRad(elevationDeg);
  const cosA = Math.cos(a);
  const sinA = Math.sin(a);
  const denom = 2 * cosA * cosA * (h0 + distanceMeters * Math.tan(a));
  const v = denom > 0.1 ? Math.sqrt((g * distanceMeters * distanceMeters) / denom) : 8.5;
  // Slightly account for mild air drag (+1.8%)
  const vComp = v * 1.018;
  const rawPower = ((vComp - PHYSICS_CONFIG.minSpeed) / PHYSICS_CONFIG.speedSpan) * 100;
  return Math.round(
    THREE.MathUtils.clamp(
      rawPower + stageOffset,
      PHYSICS_CONFIG.minPower,
      PHYSICS_CONFIG.maxPower,
    ),
  );
}

export function computeTrajectoryPreview(
  input: ShotInput,
  maxPoints = 72,
): { points: THREE.Vector3[]; landingPoint: THREE.Vector3 } {
  const pos = new THREE.Vector3(
    input.stanceX,
    COURT_CONFIG.releaseHeight,
    input.distanceMeters,
  );
  const vel = createInitialVelocity(input);
  const points: THREE.Vector3[] = [pos.clone()];
  const dt = 0.02;
  const r = COURT_CONFIG.bouleRadius;
  let landingPoint = pos.clone();

  for (let i = 0; i < maxPoints; i++) {
    vel.y -= PHYSICS_CONFIG.gravity * dt;
    vel.multiplyScalar(1 - PHYSICS_CONFIG.airDrag * dt);
    pos.addScaledVector(vel, dt);

    if (pos.y <= r) {
      // Interpolate exact ground intersection
      const prev = points[points.length - 1];
      const frac = THREE.MathUtils.clamp((prev.y - r) / (prev.y - pos.y || 1), 0, 1);
      landingPoint = prev.clone().lerp(pos, frac);
      landingPoint.y = r;
      points.push(landingPoint.clone());
      break;
    }
    points.push(pos.clone());
  }

  return { points, landingPoint };
}

export class PetanquePhysicsWorld {
  thrownBall: SimBallBody;
  courtBalls: SimBallBody[] = [];
  flightPath: THREE.Vector3[] = [];
  isRunning = false;
  elapsed = 0;
  hasTouchedGround = false;
  firstGroundImpact: { x: number; z: number } | null = null;
  hitCounter = 0;
  firstHitDirectAir = false;
  hitTargetIds: string[] = [];
  hitForbiddenIds: string[] = [];

  private station: StationConfig;
  private stage: SubStageConfig;
  private input: ShotInput;
  private onComplete?: (result: ShotResult) => void;

  // Reusable temp vectors to guarantee zero GC during stepping
  private _delta = new THREE.Vector3();
  private _normal = new THREE.Vector3();
  private _relVel = new THREE.Vector3();

  constructor(
    station: StationConfig,
    stage: SubStageConfig,
    input: ShotInput,
  ) {
    this.station = station;
    this.stage = stage;
    this.input = input;

    this.thrownBall = {
      id: 'thrown-boule',
      role: 'target',
      label: 'ลูกฝึกของฉัน',
      radius: COURT_CONFIG.bouleRadius,
      mass: COURT_CONFIG.bouleMass,
      pos: new THREE.Vector3(
        input.stanceX,
        COURT_CONFIG.releaseHeight,
        input.distanceMeters,
      ),
      vel: new THREE.Vector3(),
      angVel: new THREE.Vector3(),
      initialPos: new THREE.Vector3(
        input.stanceX,
        COURT_CONFIG.releaseHeight,
        input.distanceMeters,
      ),
      hitByThrown: false,
      hitOrder: 0,
    };

    this.resetLayout(station, stage, input);
  }

  resetLayout(station: StationConfig, stage: SubStageConfig, input: ShotInput) {
    this.station = station;
    this.stage = stage;
    this.input = input;
    this.isRunning = false;
    this.elapsed = 0;
    this.hasTouchedGround = false;
    this.firstGroundImpact = null;
    this.hitCounter = 0;
    this.firstHitDirectAir = false;
    this.hitTargetIds = [];
    this.hitForbiddenIds = [];
    this.flightPath = [];

    this.thrownBall.pos.set(
      input.stanceX,
      COURT_CONFIG.releaseHeight,
      input.distanceMeters,
    );
    this.thrownBall.vel.set(0, 0, 0);
    this.thrownBall.angVel.set(0, 0, 0);

    const sourceBalls = stage.customBalls ?? station.targetBalls;
    this.courtBalls = sourceBalls.map((spec) => {
      const isJack = spec.role === 'jack' || spec.role === 'jack-obstacle';
      const r = isJack ? COURT_CONFIG.jackRadius : COURT_CONFIG.bouleRadius;
      const m = isJack ? COURT_CONFIG.jackMass : COURT_CONFIG.bouleMass;
      const px = THREE.MathUtils.clamp(
        spec.x + input.targetOffsetX,
        -COURT_CONFIG.halfWidth + 0.25,
        COURT_CONFIG.halfWidth - 0.25,
      );
      const pz = THREE.MathUtils.clamp(
        spec.z + input.targetOffsetZ,
        COURT_CONFIG.minZ + 0.5,
        3.5,
      );

      return {
        id: spec.id,
        role: spec.role,
        label: spec.label ?? spec.id,
        radius: r,
        mass: m,
        pos: new THREE.Vector3(px, r, pz),
        vel: new THREE.Vector3(0, 0, 0),
        angVel: new THREE.Vector3(0, 0, 0),
        initialPos: new THREE.Vector3(px, r, pz),
        hitByThrown: false,
        hitOrder: 0,
      };
    });
  }

  launch(releaseWorldPos: THREE.Vector3, input: ShotInput, onComplete: (result: ShotResult) => void) {
    this.input = input;
    this.onComplete = onComplete;
    this.isRunning = true;
    this.elapsed = 0;
    this.hasTouchedGround = false;
    this.firstGroundImpact = null;
    this.hitCounter = 0;
    this.firstHitDirectAir = false;
    this.hitTargetIds = [];
    this.hitForbiddenIds = [];

    this.thrownBall.pos.copy(releaseWorldPos);
    this.thrownBall.vel.copy(createInitialVelocity(input));
    this.thrownBall.angVel.set(input.backspin ? 16 : -4, 0, 0);
    this.flightPath = [releaseWorldPos.clone()];
  }

  step(delta: number) {
    if (!this.isRunning) return;

    const fixedDt = PHYSICS_CONFIG.timeStep;
    let remaining = Math.min(delta, 0.05);

    while (remaining > 0.0001 && this.isRunning) {
      const dt = Math.min(remaining, fixedDt);
      this.stepSingle(dt);
      remaining -= dt;
      this.elapsed += dt;
    }

    // Record flight trail point periodically
    if (
      this.flightPath.length === 0 ||
      this.flightPath[this.flightPath.length - 1].distanceToSquared(this.thrownBall.pos) > 0.015
    ) {
      this.flightPath.push(this.thrownBall.pos.clone());
    }

    // Check settling condition
    const allBodies = [this.thrownBall, ...this.courtBalls];
    const maxSpeed = allBodies.reduce((max, b) => Math.max(max, b.vel.length()), 0);
    const allGrounded = allBodies.every((b) => b.pos.y <= b.radius + 0.015);

    if (
      (this.elapsed > 0.35 && allGrounded && maxSpeed < PHYSICS_CONFIG.stopSpeedThreshold) ||
      this.elapsed >= PHYSICS_CONFIG.maxSimTime
    ) {
      this.isRunning = false;
      this.flightPath.push(this.thrownBall.pos.clone());
      const result = this.evaluateResult();
      this.onComplete?.(result);
    }
  }

  private stepSingle(dt: number) {
    const allBodies = [this.thrownBall, ...this.courtBalls];

    for (let i = 0; i < allBodies.length; i++) {
      const b = allBodies[i];
      const onGround = b.pos.y <= b.radius + 0.004;

      if (!onGround) {
        b.vel.y -= PHYSICS_CONFIG.gravity * dt;
        b.vel.multiplyScalar(1 - PHYSICS_CONFIG.airDrag * dt);
      }

      b.pos.addScaledVector(b.vel, dt);

      // Ground collision & rolling friction
      if (b.pos.y <= b.radius) {
        b.pos.y = b.radius;

        if (b === this.thrownBall && !this.hasTouchedGround) {
          this.hasTouchedGround = true;
          this.firstGroundImpact = { x: b.pos.x, z: b.pos.z };
        }

        if (b.vel.y < -0.35) {
          b.vel.y = -b.vel.y * PHYSICS_CONFIG.groundRestitutionY;
          // Backspin brakes forward skid on landing
          if (b === this.thrownBall && this.input.backspin) {
            b.vel.x *= 0.48;
            b.vel.z *= 0.48;
          } else {
            b.vel.x *= 0.78;
            b.vel.z *= 0.78;
          }
        } else {
          b.vel.y = 0;
          const horizSpeed = Math.hypot(b.vel.x, b.vel.z);
          if (horizSpeed > 0.001) {
            const decel =
              (b === this.thrownBall && this.input.backspin ? 4.2 : 2.35) * dt;
            const nextSpeed = Math.max(0, horizSpeed - decel);
            const scale = nextSpeed / horizSpeed;
            b.vel.x *= scale;
            b.vel.z *= scale;
          }
        }
      }

      // Timber border containment
      const minX = -COURT_CONFIG.halfWidth + b.radius;
      const maxX = COURT_CONFIG.halfWidth - b.radius;
      const minZ = COURT_CONFIG.minZ + b.radius;
      const maxZ = COURT_CONFIG.maxZ - b.radius;

      if (b.pos.x < minX) {
        b.pos.x = minX;
        b.vel.x = Math.abs(b.vel.x) * 0.45;
      } else if (b.pos.x > maxX) {
        b.pos.x = maxX;
        b.vel.x = -Math.abs(b.vel.x) * 0.45;
      }
      if (b.pos.z < minZ) {
        b.pos.z = minZ;
        b.vel.z = Math.abs(b.vel.z) * 0.45;
      } else if (b.pos.z > maxZ) {
        b.pos.z = maxZ;
        b.vel.z = -Math.abs(b.vel.z) * 0.45;
      }
    }

    // Sphere-to-sphere collisions
    for (let i = 0; i < allBodies.length; i++) {
      for (let j = i + 1; j < allBodies.length; j++) {
        const a = allBodies[i];
        const b = allBodies[j];
        this._delta.subVectors(b.pos, a.pos);
        const minDist = a.radius + b.radius;
        const distSq = this._delta.lengthSq();

        if (distSq < minDist * minDist && distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          this._normal.copy(this._delta).divideScalar(dist);

          // Separate overlap proportionally to inverse mass
          const invMassA = 1 / a.mass;
          const invMassB = 1 / b.mass;
          const overlap = minDist - dist;
          const totalInvMass = invMassA + invMassB;

          a.pos.addScaledVector(this._normal, -overlap * (invMassA / totalInvMass));
          b.pos.addScaledVector(this._normal, overlap * (invMassB / totalInvMass));

          // Relative velocity along normal
          this._relVel.subVectors(b.vel, a.vel);
          const velAlongNormal = this._relVel.dot(this._normal);

          if (velAlongNormal < 0) {
            const isJackInvolved =
              a.role === 'jack' ||
              a.role === 'jack-obstacle' ||
              b.role === 'jack' ||
              b.role === 'jack-obstacle';
            const e = isJackInvolved
              ? PHYSICS_CONFIG.jackRestitution
              : PHYSICS_CONFIG.steelRestitution;

            const jImpulse = (-(1 + e) * velAlongNormal) / totalInvMass;
            a.vel.addScaledVector(this._normal, -jImpulse * invMassA);
            b.vel.addScaledVector(this._normal, jImpulse * invMassB);

            // Track collision events involving thrown ball or chained impacts
            this.recordCollision(a, b);
          }
        }
      }
    }
  }

  private recordCollision(a: SimBallBody, b: SimBallBody) {
    const involvesThrown = a === this.thrownBall || b === this.thrownBall;
    const other = a === this.thrownBall ? b : b === this.thrownBall ? a : null;

    if (involvesThrown && other) {
      if (!other.hitByThrown) {
        other.hitByThrown = true;
        this.hitCounter += 1;
        other.hitOrder = this.hitCounter;
        if (this.hitCounter === 1 && !this.hasTouchedGround) {
          this.firstHitDirectAir = true;
        }
      }
      if (this.stage.activeTargetIds.includes(other.id)) {
        if (!this.hitTargetIds.includes(other.id)) {
          this.hitTargetIds.push(other.id);
        }
      } else if (this.stage.forbiddenBallIds.includes(other.id)) {
        if (!this.hitForbiddenIds.includes(other.id)) {
          this.hitForbiddenIds.push(other.id);
        }
      }
    } else {
      // Chained collision (e.g. target boule deflected into jack/obstacle in Station 3, 7, 10)
      for (const ball of [a, b]) {
        if (this.stage.forbiddenBallIds.includes(ball.id)) {
          if (!this.hitForbiddenIds.includes(ball.id)) {
            this.hitForbiddenIds.push(ball.id);
          }
        }
      }
    }
  }

  private evaluateResult(): ShotResult {
    const activeTargets = this.courtBalls.filter((b) =>
      this.stage.activeTargetIds.includes(b.id),
    );
    let minDist = Infinity;
    let closestTarget: SimBallBody | null = null;

    for (const t of activeTargets) {
      const d = Math.hypot(
        this.thrownBall.pos.x - t.initialPos.x,
        this.thrownBall.pos.z - t.initialPos.z,
      );
      if (d < minDist) {
        minDist = d;
        closestTarget = t;
      }
    }

    if (!Number.isFinite(minDist)) {
      minDist = Math.hypot(this.thrownBall.pos.x, this.thrownBall.pos.z);
    }

    const hitTarget = this.hitTargetIds.length > 0;
    const hitForbidden = this.hitForbiddenIds.length > 0;
    const forbiddenIsJack = this.courtBalls.some(
      (b) =>
        this.hitForbiddenIds.includes(b.id) &&
        (b.role === 'jack' || b.role === 'jack-obstacle'),
    );

    let outcome: ShotOutcomeType = 'MISS';
    let outcomeLabel = 'พลาดเป้า';
    let score = 0;

    if (hitForbidden) {
      outcome = forbiddenIsJack ? 'FOUL_JACK' : 'FOUL_OBSTACLE';
      outcomeLabel = forbiddenIsJack
        ? 'ฟาวล์: ชนโดนลูกเป้า (แก่น)'
        : 'ฟาวล์: ชนโดนลูกอุปสรรค/ลูกข้างเคียง';
      score = hitTarget ? 35 : 15;
    } else if (hitTarget && this.firstHitDirectAir && minDist < 0.35) {
      outcome = 'CARREAU_DIRECT';
      outcomeLabel = 'โดนเต็มเป้ากลางอากาศ (Plein Fer / Carreau)';
      score = 100;
    } else if (hitTarget) {
      outcome = 'TARGET_HIT';
      outcomeLabel = this.firstHitDirectAir
        ? 'ตีโดนเป้าหมายตรงจุด (Tir au Fer)'
        : 'ตีโดนเป้าหมายสำเร็จ';
      score = this.firstHitDirectAir ? 92 : 82;
    } else if (minDist < 0.35) {
      outcome = 'NEAR_MISS';
      outcomeLabel = 'เฉียดเป้าหมาย (ห่างไม่ถึง 35 ซม.)';
      score = Math.round(THREE.MathUtils.clamp(70 - minDist * 90, 40, 68));
    } else {
      outcome = 'MISS';
      outcomeLabel = 'พลาดเป้าหมาย';
      score = Math.round(THREE.MathUtils.clamp(45 - minDist * 18, 0, 38));
    }

    // Generate physics-grounded Thai coaching tip
    let coachingTip = '';
    if (outcome === 'CARREAU_DIRECT') {
      coachingTip = 'ยอดเยี่ยม! น้ำหนักมือ มุมปล่อย และแนวสายตาแม่นยำสมบูรณ์แบบ ลองขยับระยะฝึกถัดไป';
    } else if (outcome === 'FOUL_JACK') {
      coachingTip =
        this.station.id === 10
          ? 'ลูกเหล็กหรือลูกยิงไหลไปโดนลูกเป้าด้านหลัง ลองเล็งตัดเหลี่ยมด้านข้างเพิ่ม ±1.5° และเปิด Backspin เพื่อเบรกลูก'
          : 'ลูกสะท้อนโดนแก่น! ลองเพิ่มมุมปล่อยให้โค้งสูงขึ้น (39°–44°) เพื่อหยุดแทนที่หน้าแก่น';
    } else if (outcome === 'FOUL_OBSTACLE') {
      coachingTip =
        'ชนโดนลูกอุปสรรคด้านหน้า ลองเพิ่มมุมปล่อยลูกให้สูงขึ้นเป็น 38°–45° เพื่อส่งลูกลอยข้ามจุดกีดขวาง';
    } else if (outcome === 'TARGET_HIT') {
      coachingTip = 'ตีโดนเป้าหมายได้สำเร็จโดยไม่ฟาวล์! ลองเพิ่มมุมโค้งอีกเล็กน้อยเพื่อให้ตกกลางลูกตรงๆ แบบ Plein Fer';
    } else if (closestTarget) {
      const dz =
        (this.firstGroundImpact?.z ?? this.thrownBall.pos.z) - closestTarget.initialPos.z;
      const dx =
        (this.firstGroundImpact?.x ?? this.thrownBall.pos.x) - closestTarget.initialPos.x;

      if (Math.abs(dx) > 0.14) {
        const dirText = dx > 0 ? 'ขวา' : 'ซ้าย';
        const fixText = dx > 0 ? 'ซ้าย' : 'ขวา';
        coachingTip = `ลูกเบี่ยงไปทาง${dirText} ~${Math.round(Math.abs(dx) * 100)} ซม. ให้ปรับมุมยืน/ทิศทางไปทาง${fixText} ~1°–2°`;
      } else if (dz > 0.25) {
        coachingTip = `จุดตกสั้นกว่าเป้า ~${dz.toFixed(2)} ม. ลองเพิ่มแรงส่งขึ้นอีก +4% ถึง +6%`;
      } else if (dz < -0.25) {
        coachingTip = `จุดตกเลยเป้าไป ~${Math.abs(dz).toFixed(2)} ม. ลองลดแรงส่งลง -4% หรือเพิ่มมุมปล่อยให้ย้อยลง`;
      } else {
        coachingTip = 'ใกล้เคียงมาก! รักษาแนวไหล่ให้ตรงเป้าและปล่อยลูกระดับสายตาอย่างสม่ำเสมอ';
      }
    }

    return {
      distanceMeters: this.input.distanceMeters,
      powerPercent: this.input.powerPercent,
      elevationDeg: this.input.elevationDeg,
      yawDeg: this.input.yawDeg,
      backspin: this.input.backspin,
      finalPos: {
        x: Number(this.thrownBall.pos.x.toFixed(2)),
        z: Number(this.thrownBall.pos.z.toFixed(2)),
      },
      firstImpactPos: this.firstGroundImpact
        ? {
            x: Number(this.firstGroundImpact.x.toFixed(2)),
            z: Number(this.firstGroundImpact.z.toFixed(2)),
          }
        : null,
      minDistanceToTarget: Number(minDist.toFixed(2)),
      outcome,
      outcomeLabel,
      score,
      hitTargetIds: [...this.hitTargetIds],
      hitForbiddenIds: [...this.hitForbiddenIds],
      directAirHit: this.firstHitDirectAir,
      coachingTip,
    };
  }
}
