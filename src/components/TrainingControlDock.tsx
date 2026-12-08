import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import {
  DistanceMarkerConfig,
  PHYSICS_CONFIG,
} from '../config/trainingConfig';
import { AthleteAnimState } from '../sim/athlete';
import { ShotInput } from '../sim/physics';

interface TrainingControlDockProps {
  distances: DistanceMarkerConfig[];
  shotInput: ShotInput;
  onChangeShotInput: (patch: Partial<ShotInput>) => void;
  athletePose: AthleteAnimState;
  onChangeAthletePose: (pose: AthleteAnimState) => void;
  showTrajectoryPreview: boolean;
  onToggleTrajectoryPreview: () => void;
  isSimulating: boolean;
  onThrow: () => void;
  onReset: () => void;
  onApplyRecommended: () => void;
}

export const TrainingControlDock: React.FC<TrainingControlDockProps> = ({
  distances,
  shotInput,
  onChangeShotInput,
  athletePose,
  onChangeAthletePose,
  showTrajectoryPreview,
  onToggleTrajectoryPreview,
  isSimulating,
  onThrow,
  onReset,
  onApplyRecommended,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'shot' | 'position'>('shot');

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(920px,95vw)] pointer-events-none flex flex-col items-center">
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[rgba(22,24,28,0.92)] border border-yellow-500/70 text-yellow-300 text-xs font-medium hover:bg-zinc-800 transition-colors cursor-pointer"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>เปิดแผงควบคุมการฝึก</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>ซ่อนแผงควบคุม</span>
          </>
        )}
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full bg-[rgba(22,24,28,0.92)] border border-yellow-500/75 rounded-2xl px-4 py-3 shadow-2xl text-slate-100">
          {/* Top Row: Distance Pills + Tab Switch + Primary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-white/10">
            {/* Distance Selector */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-semibold text-yellow-400 mr-1 whitespace-nowrap">
                ระยะฝึก:
              </span>
              {distances.map((d) => {
                const active = Math.abs(shotInput.distanceMeters - d.meters) < 0.01;
                return (
                  <button
                    key={d.id}
                    type="button"
                    disabled={isSimulating}
                    onClick={() => onChangeShotInput({ distanceMeters: d.meters })}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono-tabular transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-yellow-400 text-slate-950 shadow-sm'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    } disabled:opacity-50`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>

            {/* Sub-panel Switch & Trajectory Toggle */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center bg-black/35 rounded-lg p-0.5 border border-white/10">
                <button
                  type="button"
                  onClick={() => setActiveTab('shot')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'shot'
                      ? 'bg-yellow-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>แรง & วิถี</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('position')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'position'
                      ? 'bg-yellow-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>ตำแหน่งยืน & เป้า</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleTrajectoryPreview}
                title="แสดง/ซ่อนเส้นวิถีเล็ง"
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  showTrajectoryPreview
                    ? 'bg-yellow-400/15 border-yellow-400/70 text-yellow-300'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                {showTrajectoryPreview ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">เส้นเล็ง</span>
              </button>
            </div>
          </div>

          {/* Sliders Row */}
          {activeTab === 'shot' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2.5">
              {/* Power */}
              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">แรงส่งลูก</span>
                  <span className="font-mono-tabular font-bold text-yellow-400">
                    {shotInput.powerPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={PHYSICS_CONFIG.minPower}
                  max={PHYSICS_CONFIG.maxPower}
                  step={1}
                  disabled={isSimulating}
                  value={shotInput.powerPercent}
                  onChange={(e) =>
                    onChangeShotInput({ powerPercent: Number(e.target.value) })
                  }
                  className="academy-slider w-full"
                />
              </label>

              {/* Elevation Angle */}
              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">มุมปล่อยลูก</span>
                  <span className="font-mono-tabular font-bold text-yellow-400">
                    {shotInput.elevationDeg}°
                  </span>
                </div>
                <input
                  type="range"
                  min={PHYSICS_CONFIG.minAngleDeg}
                  max={PHYSICS_CONFIG.maxAngleDeg}
                  step={1}
                  disabled={isSimulating}
                  value={shotInput.elevationDeg}
                  onChange={(e) =>
                    onChangeShotInput({ elevationDeg: Number(e.target.value) })
                  }
                  className="academy-slider w-full"
                />
              </label>

              {/* Aim Direction Yaw */}
              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">ทิศทาง (ซ้าย / ขวา)</span>
                  <span className="font-mono-tabular font-bold text-yellow-400">
                    {shotInput.yawDeg > 0 ? `+${shotInput.yawDeg}°` : `${shotInput.yawDeg}°`}
                  </span>
                </div>
                <input
                  type="range"
                  min={PHYSICS_CONFIG.minYawDeg}
                  max={PHYSICS_CONFIG.maxYawDeg}
                  step={0.5}
                  disabled={isSimulating}
                  value={shotInput.yawDeg}
                  onChange={(e) =>
                    onChangeShotInput({ yawDeg: Number(e.target.value) })
                  }
                  className="academy-slider w-full"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2.5">
              {/* Stance Lateral X */}
              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">ตำแหน่งยืน (X)</span>
                  <span className="font-mono-tabular font-bold text-yellow-400">
                    {shotInput.stanceX.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={-1.35}
                  max={1.35}
                  step={0.05}
                  disabled={isSimulating}
                  value={shotInput.stanceX}
                  onChange={(e) =>
                    onChangeShotInput({ stanceX: Number(e.target.value) })
                  }
                  className="academy-slider w-full"
                />
              </label>

              {/* Target Offset X */}
              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">เลื่อนเป้าซ้าย/ขวา (X)</span>
                  <span className="font-mono-tabular font-bold text-yellow-400">
                    {shotInput.targetOffsetX.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.75}
                  max={0.75}
                  step={0.05}
                  disabled={isSimulating}
                  value={shotInput.targetOffsetX}
                  onChange={(e) =>
                    onChangeShotInput({ targetOffsetX: Number(e.target.value) })
                  }
                  className="academy-slider w-full"
                />
              </label>

              {/* Target Offset Z */}
              <label className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">เลื่อนเป้าใกล้/ไกล (Z)</span>
                  <span className="font-mono-tabular font-bold text-yellow-400">
                    {shotInput.targetOffsetZ.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={-1.2}
                  max={1.2}
                  step={0.1}
                  disabled={isSimulating}
                  value={shotInput.targetOffsetZ}
                  onChange={(e) =>
                    onChangeShotInput({ targetOffsetZ: Number(e.target.value) })
                  }
                  className="academy-slider w-full"
                />
              </label>
            </div>
          )}

          {/* Bottom Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 mt-2.5 border-t border-white/10">
            {/* Athlete Stance Mode + Backspin */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-black/35 rounded-lg p-0.5 border border-white/10">
                {(['Ready', 'Aiming', 'Idle'] as AthleteAnimState[]).map((pose) => (
                  <button
                    key={pose}
                    type="button"
                    disabled={isSimulating}
                    onClick={() => onChangeAthletePose(pose)}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                      athletePose === pose
                        ? 'bg-slate-200 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {pose === 'Ready'
                      ? 'ท่าเตรียม (Ready)'
                      : pose === 'Aiming'
                        ? 'ง้างแขน (Aim)'
                        : 'พัก (Idle)'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={isSimulating}
                onClick={() => onChangeShotInput({ backspin: !shotInput.backspin })}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  shotInput.backspin
                    ? 'bg-yellow-400/20 border-yellow-400 text-yellow-300'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:text-white'
                }`}
              >
                Backspin: {shotInput.backspin ? 'เปิด' : 'ปิด'}
              </button>

              <button
                type="button"
                disabled={isSimulating}
                onClick={onApplyRecommended}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Crosshair className="w-3.5 h-3.5 text-yellow-400" />
                <span>เล็งจุดแนะนำ</span>
              </button>
            </div>

            {/* Throw & Reset */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ทดลองใหม่</span>
              </button>

              <button
                type="button"
                disabled={isSimulating}
                onClick={onThrow}
                className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-xl text-sm font-bold bg-yellow-400 hover:bg-yellow-300 text-slate-950 shadow-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <span>{isSimulating ? 'กำลังโยนลูก...' : 'ทดลองตีลูก'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
