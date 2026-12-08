import React from 'react';
import { Award, CheckCircle2, RotateCcw, Square, TriangleAlert, Volume2, X } from 'lucide-react';
import { ShotResult } from '../sim/physics';

interface TrainingResultModalProps {
  result: ShotResult | null;
  onRetry: () => void;
  onClose: () => void;
  isSpeakingResult?: boolean;
  onSpeakResult?: () => void;
}

export const TrainingResultModal: React.FC<TrainingResultModalProps> = ({
  result,
  onRetry,
  onClose,
  isSpeakingResult = false,
  onSpeakResult,
}) => {
  if (!result) return null;

  const isSuccess =
    result.outcome === 'CARREAU_DIRECT' || result.outcome === 'TARGET_HIT';
  const isFoul =
    result.outcome === 'FOUL_OBSTACLE' || result.outcome === 'FOUL_JACK';

  return (
    <div
      className="fixed top-16 left-1/2 -translate-x-1/2 z-30 w-[min(460px,92vw)] bg-[rgba(20,22,26,0.96)] border-2 border-yellow-400 rounded-2xl p-4 shadow-2xl text-slate-100"
      role="dialog"
      aria-label="ผลการฝึกซ้อม"
    >
      <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          {isSuccess ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : isFoul ? (
            <TriangleAlert className="w-5 h-5 text-rose-400 shrink-0" />
          ) : (
            <Award className="w-5 h-5 text-yellow-400 shrink-0" />
          )}
          <div>
            <div className="text-[11px] font-medium text-yellow-400">
              ผลการทดลองตีลูก
            </div>
            <h3 className="font-display text-base font-bold text-white leading-tight">
              {result.outcomeLabel}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="ปิดผลลัพธ์"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 py-3 text-xs">
        <div className="bg-black/35 rounded-lg p-2 border border-white/10">
          <div className="text-slate-400 text-[11px]">ระยะที่เลือก</div>
          <div className="font-mono-tabular font-bold text-white text-sm mt-0.5">
            {result.distanceMeters} m
          </div>
        </div>

        <div className="bg-black/35 rounded-lg p-2 border border-white/10">
          <div className="text-slate-400 text-[11px]">แรงที่ใช้</div>
          <div className="font-mono-tabular font-bold text-white text-sm mt-0.5">
            {result.powerPercent}%
          </div>
        </div>

        <div className="bg-black/35 rounded-lg p-2 border border-white/10">
          <div className="text-slate-400 text-[11px]">มุมที่ใช้</div>
          <div className="font-mono-tabular font-bold text-white text-sm mt-0.5">
            {result.elevationDeg}°
          </div>
        </div>

        <div className="bg-black/35 rounded-lg p-2 border border-white/10">
          <div className="text-slate-400 text-[11px]">ตำแหน่งสุดท้าย</div>
          <div className="font-mono-tabular font-bold text-white text-sm mt-0.5">
            ({result.finalPos.x}m, {result.finalPos.z}m)
          </div>
        </div>

        <div className="bg-black/35 rounded-lg p-2 border border-white/10">
          <div className="text-slate-400 text-[11px]">ระยะห่างจากเป้า</div>
          <div className="font-mono-tabular font-bold text-yellow-400 text-sm mt-0.5">
            {result.minDistanceToTarget.toFixed(2)} m (
            {Math.round(result.minDistanceToTarget * 100)} ซม.)
          </div>
        </div>

        <div className="bg-black/35 rounded-lg p-2 border border-yellow-500/40">
          <div className="text-slate-400 text-[11px]">คะแนนจำลอง</div>
          <div className="font-mono-tabular font-bold text-yellow-400 text-sm mt-0.5">
            {result.score} / 100
          </div>
        </div>
      </div>

      {/* Coaching Tip */}
      <div className="bg-yellow-400/10 border border-yellow-400/40 rounded-xl px-3 py-2 text-xs leading-relaxed text-slate-100">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-bold text-yellow-300">คำแนะนำครั้งถัดไป: </span>
            <span>{result.coachingTip}</span>
          </div>
          {onSpeakResult && (
            <button
              type="button"
              onClick={onSpeakResult}
              title="ฟังผลลัพธ์และคำแนะนำจากโค้ช"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                isSpeakingResult
                  ? 'bg-yellow-400 text-slate-950 border-yellow-300'
                  : 'bg-yellow-400/15 hover:bg-yellow-400/25 text-yellow-300 border-yellow-400/60'
              }`}
            >
              {isSpeakingResult ? (
                <>
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>หยุดเสียง</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3 h-3" />
                  <span>ฟังคำแนะนำโค้ช</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 mt-3">
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
        >
          ดูตำแหน่งลูกในสนาม
        </button>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-yellow-400 hover:bg-yellow-300 text-slate-950 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>ทดลองใหม่</span>
        </button>
      </div>
    </div>
  );
};
