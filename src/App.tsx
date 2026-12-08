import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  Settings2,
  Square,
  Volume2,
} from 'lucide-react';
import { useStationAudio } from './utils/stationNarration';
import * as THREE from 'three';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  DistanceMarkerConfig,
  INSTRUCTOR_STORAGE_KEY,
  PHYSICS_CONFIG,
  STANDARD_DISTANCES,
} from './config/trainingConfig';
import { STATIONS, StationConfig } from './data/stations';
import { FourInfoCards } from './components/FourInfoCards';
import {
  InstructorConfigModal,
  OriginalPosterModal,
} from './components/ReferenceAndInstructorModals';
import { TrainingControlDock } from './components/TrainingControlDock';
import { TrainingResultModal } from './components/TrainingResultModal';
import { AthleteAnimState } from './sim/athlete';
import {
  computeRecommendedPower,
  ShotInput,
  ShotResult,
} from './sim/physics';
import { PetanqueViewport } from './sim/PetanqueViewport';

interface InstructorOverrides {
  customDistances: DistanceMarkerConfig[];
  stationSpecs: Record<
    number,
    {
      repetitions: string;
      evaluationCriteria: string;
    }
  >;
}

function loadInstructorOverrides(): InstructorOverrides {
  try {
    const raw = localStorage.getItem(INSTRUCTOR_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as InstructorOverrides;
      return {
        customDistances: Array.isArray(parsed.customDistances)
          ? parsed.customDistances
          : [],
        stationSpecs: parsed.stationSpecs ?? {},
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return { customDistances: [], stationSpecs: {} };
}

function computeAimYawToPoint(
  stanceX: number,
  distanceMeters: number,
  targetX: number,
  targetZ: number,
): number {
  const dx = targetX - stanceX;
  const dz = distanceMeters - targetZ;
  if (dz <= 0.1) return 0;
  const deg = THREE.MathUtils.radToDeg(Math.atan2(dx, dz));
  return Number(
    THREE.MathUtils.clamp(deg, PHYSICS_CONFIG.minYawDeg, PHYSICS_CONFIG.maxYawDeg).toFixed(1),
  );
}

export default function App() {
  const [stationId, setStationId] = useState<number>(1);
  const [stageId, setStageId] = useState<string>(STATIONS[0].procedureSteps[0].id);

  const [instructorOverrides, setInstructorOverrides] = useState<InstructorOverrides>(() =>
    loadInstructorOverrides(),
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        INSTRUCTOR_STORAGE_KEY,
        JSON.stringify(instructorOverrides),
      );
    } catch {
      // Ignore storage write errors
    }
  }, [instructorOverrides]);

  const allDistances = useMemo(() => {
    const combined = [...STANDARD_DISTANCES, ...instructorOverrides.customDistances];
    return combined.sort((a, b) => b.meters - a.meters);
  }, [instructorOverrides.customDistances]);

  const station: StationConfig = useMemo(
    () => STATIONS.find((s) => s.id === stationId) ?? STATIONS[0],
    [stationId],
  );

  const activeStage = useMemo(
    () =>
      station.procedureSteps.find((st) => st.id === stageId) ??
      station.procedureSteps[0],
    [station, stageId],
  );

  const [shotInput, setShotInput] = useState<ShotInput>(() => ({
    distanceMeters: 10,
    stanceX: 0,
    targetOffsetX: 0,
    targetOffsetZ: 0,
    powerPercent: computeRecommendedPower(10, STATIONS[0].defaultAngle, 0),
    elevationDeg: STATIONS[0].defaultAngle,
    yawDeg: 0,
    backspin: STATIONS[0].defaultBackspin,
  }));

  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('over-shoulder');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [showCards, setShowCards] = useState(true);
  const [showTrajectoryPreview, setShowTrajectoryPreview] = useState(true);
  const [athletePose, setAthletePose] = useState<AthleteAnimState>('Ready');
  const [isSimulating, setIsSimulating] = useState(false);
  const [throwRequestId, setThrowRequestId] = useState(0);
  const [resetRequestId, setResetRequestId] = useState(0);
  const [lastResult, setLastResult] = useState<ShotResult | null>(null);

  const [showPosterModal, setShowPosterModal] = useState(false);
  const [showInstructorModal, setShowInstructorModal] = useState(false);

  const getPrimaryTargetCoords = useCallback(
    (st: StationConfig, stgId: string, offX: number, offZ: number) => {
      const stg =
        st.procedureSteps.find((p) => p.id === stgId) ?? st.procedureSteps[0];
      const pool = stg.customBalls ?? st.targetBalls;
      const primaryId = stg.activeTargetIds[0];
      const ball = pool.find((b) => b.id === primaryId) ?? pool[0];
      return {
        x: (ball?.x ?? 0) + offX,
        z: (ball?.z ?? 0) + offZ,
        stage: stg,
      };
    },
    [],
  );

  // Switch station cleanly
  const handleSelectStation = useCallback(
    (nextId: number) => {
      const nextStation = STATIONS.find((s) => s.id === nextId) ?? STATIONS[0];
      const firstStage = nextStation.procedureSteps[0];
      const target = getPrimaryTargetCoords(nextStation, firstStage.id, 0, 0);
      const dist = shotInput.distanceMeters;
      const angle = firstStage.recommendedAngle ?? nextStation.defaultAngle;
      const pwr = computeRecommendedPower(
        dist - target.z,
        angle,
        firstStage.recommendedPowerOffset,
      );
      const yaw = computeAimYawToPoint(0, dist, target.x, target.z);

      setStationId(nextId);
      setStageId(firstStage.id);
      setLastResult(null);
      setIsSimulating(false);
      setShotInput({
        distanceMeters: dist,
        stanceX: 0,
        targetOffsetX: 0,
        targetOffsetZ: 0,
        powerPercent: pwr,
        elevationDeg: angle,
        yawDeg: yaw,
        backspin: firstStage.recommendedBackspin ?? nextStation.defaultBackspin,
      });
      setResetRequestId((n) => n + 1);
    },
    [getPrimaryTargetCoords, shotInput.distanceMeters],
  );

  // Switch sub-stage within station (updates target emphasis and aim)
  const handleSelectStage = useCallback(
    (nextStageId: string) => {
      const target = getPrimaryTargetCoords(
        station,
        nextStageId,
        shotInput.targetOffsetX,
        shotInput.targetOffsetZ,
      );
      const angle = target.stage.recommendedAngle ?? station.defaultAngle;
      const distToTarget = shotInput.distanceMeters - target.z;
      const pwr = computeRecommendedPower(
        distToTarget,
        angle,
        target.stage.recommendedPowerOffset,
      );
      const yaw = computeAimYawToPoint(
        shotInput.stanceX,
        shotInput.distanceMeters,
        target.x,
        target.z,
      );

      setStageId(nextStageId);
      setLastResult(null);
      setShotInput((prev) => ({
        ...prev,
        elevationDeg: angle,
        powerPercent: pwr,
        yawDeg: yaw,
        backspin:
          target.stage.recommendedBackspin !== undefined
            ? target.stage.recommendedBackspin
            : prev.backspin,
      }));
      setResetRequestId((n) => n + 1);
    },
    [
      getPrimaryTargetCoords,
      shotInput.distanceMeters,
      shotInput.stanceX,
      shotInput.targetOffsetX,
      shotInput.targetOffsetZ,
      station,
    ],
  );

  const handleChangeShotInput = useCallback(
    (patch: Partial<ShotInput>) => {
      setShotInput((prev) => {
        const next = { ...prev, ...patch };
        // When distance changes, keep power reasonably scaled if distance itself changed
        if (patch.distanceMeters !== undefined && patch.distanceMeters !== prev.distanceMeters) {
          const target = getPrimaryTargetCoords(
            station,
            activeStage.id,
            next.targetOffsetX,
            next.targetOffsetZ,
          );
          next.powerPercent = computeRecommendedPower(
            next.distanceMeters - target.z,
            next.elevationDeg,
            activeStage.recommendedPowerOffset,
          );
          next.yawDeg = computeAimYawToPoint(
            next.stanceX,
            next.distanceMeters,
            target.x,
            target.z,
          );
        }
        return next;
      });
    },
    [activeStage.id, activeStage.recommendedPowerOffset, getPrimaryTargetCoords, station],
  );

  const handleApplyRecommended = useCallback(() => {
    const target = getPrimaryTargetCoords(
      station,
      activeStage.id,
      shotInput.targetOffsetX,
      shotInput.targetOffsetZ,
    );
    const angle = activeStage.recommendedAngle ?? station.defaultAngle;
    const pwr = computeRecommendedPower(
      shotInput.distanceMeters - target.z,
      angle,
      activeStage.recommendedPowerOffset,
    );
    const yaw = computeAimYawToPoint(
      shotInput.stanceX,
      shotInput.distanceMeters,
      target.x,
      target.z,
    );
    setShotInput((prev) => ({
      ...prev,
      elevationDeg: angle,
      powerPercent: pwr,
      yawDeg: yaw,
      backspin: activeStage.recommendedBackspin ?? station.defaultBackspin,
    }));
  }, [
    activeStage,
    getPrimaryTargetCoords,
    shotInput.distanceMeters,
    shotInput.stanceX,
    shotInput.targetOffsetX,
    shotInput.targetOffsetZ,
    station,
  ]);

  const handleCourtClickAim = useCallback(
    (aimX: number, aimZ: number) => {
      if (aimZ >= shotInput.distanceMeters - 0.5) return;
      const yaw = computeAimYawToPoint(
        shotInput.stanceX,
        shotInput.distanceMeters,
        aimX,
        aimZ,
      );
      const distToClick = Math.hypot(
        aimX - shotInput.stanceX,
        shotInput.distanceMeters - aimZ,
      );
      const pwr = computeRecommendedPower(
        distToClick,
        shotInput.elevationDeg,
        0,
      );
      setShotInput((prev) => ({
        ...prev,
        yawDeg: yaw,
        powerPercent: pwr,
      }));
    },
    [shotInput.distanceMeters, shotInput.elevationDeg, shotInput.stanceX],
  );

  const handleThrow = useCallback(() => {
    if (isSimulating) return;
    setLastResult(null);
    setIsSimulating(true);
    setThrowRequestId((n) => n + 1);
  }, [isSimulating]);

  const handleReset = useCallback(() => {
    setLastResult(null);
    setIsSimulating(false);
    setResetRequestId((n) => n + 1);
  }, []);

  const handleShotComplete = useCallback((result: ShotResult) => {
    setIsSimulating(false);
    setLastResult(result);
  }, []);

  const handleAddCustomDistance = useCallback((meters: number) => {
    setInstructorOverrides((prev) => {
      const exists =
        STANDARD_DISTANCES.some((d) => Math.abs(d.meters - meters) < 0.05) ||
        prev.customDistances.some((d) => Math.abs(d.meters - meters) < 0.05);
      if (exists) return prev;
      return {
        ...prev,
        customDistances: [
          ...prev.customDistances,
          {
            id: `custom-${meters}`,
            meters,
            label: `${meters}m`,
            isStandard: false,
          },
        ],
      };
    });
  }, []);

  const handleRemoveCustomDistance = useCallback((id: string) => {
    setInstructorOverrides((prev) => ({
      ...prev,
      customDistances: prev.customDistances.filter((d) => d.id !== id),
    }));
  }, []);

  const handleSaveStationSpecs = useCallback(
    (id: number, repetitions: string, evaluationCriteria: string) => {
      setInstructorOverrides((prev) => ({
        ...prev,
        stationSpecs: {
          ...prev.stationSpecs,
          [id]: { repetitions, evaluationCriteria },
        },
      }));
    },
    [],
  );

  const currentSpecs = instructorOverrides.stationSpecs[station.id];

  const {
    isLoading: isAudioLoading,
    isPlaying: isAudioPlaying,
    error: audioError,
    togglePlay: toggleStationAudio,
    clearError: clearAudioError,
  } = useStationAudio(station, activeStage);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#111315]">
      {/* Full-Viewport 3D Simulator */}
      <PetanqueViewport
        station={station}
        stage={activeStage}
        distances={allDistances}
        shotInput={shotInput}
        cameraPreset={cameraPreset}
        cameraTrigger={cameraTrigger}
        showTrajectoryPreview={showTrajectoryPreview}
        athleteState={athletePose}
        throwRequestId={throwRequestId}
        resetRequestId={resetRequestId}
        onShotComplete={handleShotComplete}
        onCourtClickAim={handleCourtClickAim}
      />

      {/* Top Header Bar: Brand, 10-Station Selector, Yellow Station Banner, Utility Actions */}
      <header className="fixed top-0 inset-x-0 z-20 px-3 sm:px-4 py-2 bg-[rgba(17,19,21,0.9)] border-b border-yellow-500/45 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Academy Title & Station Pills */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="font-display text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
            PETANQUE <span className="text-yellow-400">ACADEMY</span>
          </h1>

          <div
            className="flex items-center gap-1 bg-black/45 p-0.5 rounded-lg border border-white/10"
            role="tablist"
            aria-label="เลือกฐานฝึก 1 ถึง 10"
          >
            {STATIONS.map((s) => {
              const active = s.id === station.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectStation(s.id)}
                  title={s.title}
                  className={`px-2 py-0.5 rounded text-xs font-bold font-mono-tabular transition-colors cursor-pointer ${
                    active
                      ? 'bg-yellow-400 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {s.code}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center/Right: Yellow Station Title Banner + Voice Narration + Camera + View Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="hidden md:block bg-yellow-400 text-slate-950 font-display font-extrabold text-xs xl:text-sm px-3 py-1 rounded-md shadow-sm whitespace-nowrap">
            {station.title}
          </div>

          {/* Thai Voice Narration Button */}
          <button
            type="button"
            onClick={toggleStationAudio}
            title="ฟังคำอธิบายฐานฝึกเป็นเสียงภาษาไทย"
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              isAudioPlaying
                ? 'bg-yellow-400 text-slate-950 border-yellow-300'
                : isAudioLoading
                  ? 'bg-yellow-400/20 text-yellow-300 border-yellow-400/70'
                  : 'bg-yellow-400/15 hover:bg-yellow-400/25 text-yellow-300 border-yellow-400/70'
            }`}
          >
            {isAudioLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isAudioPlaying ? (
              <Square className="w-3 h-3 fill-current" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span>
              {isAudioLoading
                ? 'กำลังสร้างเสียง...'
                : isAudioPlaying
                  ? 'หยุดเสียง'
                  : 'ฟังคำอธิบาย'}
            </span>
          </button>

          {/* Camera Preset Switcher */}
          <div className="flex items-center gap-1 bg-black/45 border border-white/15 rounded-lg px-2 py-1">
            <Camera className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
            <select
              aria-label="มุมกล้อง"
              value={cameraPreset}
              onChange={(e) => {
                setCameraPreset(e.target.value as CameraPresetId);
                setCameraTrigger((n) => n + 1);
              }}
              className="bg-transparent text-xs text-slate-100 font-medium outline-none cursor-pointer"
            >
              {CAMERA_PRESETS.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#181a1e] text-white">
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Toggle 4 Info Cards */}
          <button
            type="button"
            onClick={() => setShowCards((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              showCards
                ? 'bg-yellow-400/15 border-yellow-400/70 text-yellow-300'
                : 'bg-white/10 border-white/15 text-slate-200 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">การ์ด 4 มุม</span>
          </button>

          {/* Original Image Reference */}
          <button
            type="button"
            onClick={() => setShowPosterModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 border border-white/15 text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ImageIcon className="w-3.5 h-3.5 text-yellow-400" />
            <span className="hidden sm:inline">ภาพต้นฉบับ</span>
          </button>

          {/* Instructor Mode */}
          <button
            type="button"
            onClick={() => setShowInstructorModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 border border-white/15 text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-3.5 h-3.5 text-yellow-400" />
            <span className="hidden sm:inline">ผู้สอน</span>
          </button>
        </div>
      </header>

      {/* Audio Error Notification if TTS fails */}
      {audioError && (
        <div
          role="alert"
          className="fixed top-14 left-1/2 -translate-x-1/2 z-30 bg-[rgba(24,26,30,0.96)] border border-rose-500/80 text-rose-200 px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 shadow-xl"
        >
          <span>{audioError}</span>
          <button
            type="button"
            onClick={clearAudioError}
            className="text-slate-300 hover:text-white underline cursor-pointer"
          >
            ปิด
          </button>
        </div>
      )}

      {/* Four Corner Information Cards */}
      <FourInfoCards
        station={station}
        activeStage={activeStage}
        onSelectStage={handleSelectStage}
        repetitionsOverride={currentSpecs?.repetitions ?? null}
        criteriaOverride={currentSpecs?.evaluationCriteria ?? null}
        visible={showCards}
      />

      {/* Bottom Interactive Control Dock */}
      <TrainingControlDock
        distances={allDistances}
        shotInput={shotInput}
        onChangeShotInput={handleChangeShotInput}
        athletePose={athletePose}
        onChangeAthletePose={setAthletePose}
        showTrajectoryPreview={showTrajectoryPreview}
        onToggleTrajectoryPreview={() => setShowTrajectoryPreview((v) => !v)}
        isSimulating={isSimulating}
        onThrow={handleThrow}
        onReset={handleReset}
        onApplyRecommended={handleApplyRecommended}
      />

      {/* Post-Shot Training Result Modal */}
      <TrainingResultModal
        result={lastResult}
        onRetry={handleReset}
        onClose={() => setLastResult(null)}
      />

      {/* Original Poster Inspection Modal */}
      <OriginalPosterModal
        station={showPosterModal ? station : null}
        onClose={() => setShowPosterModal(false)}
      />

      {/* Instructor Configuration Modal */}
      <InstructorConfigModal
        key={`inst-${station.id}-${showInstructorModal}`}
        open={showInstructorModal}
        station={station}
        distances={allDistances}
        repetitions={currentSpecs?.repetitions ?? ''}
        criteria={currentSpecs?.evaluationCriteria ?? ''}
        onAddCustomDistance={handleAddCustomDistance}
        onRemoveCustomDistance={handleRemoveCustomDistance}
        onSaveStationSpecs={handleSaveStationSpecs}
        onClose={() => setShowInstructorModal(false)}
      />
    </div>
  );
}
