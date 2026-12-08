import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { DistanceMarkerConfig } from '../config/trainingConfig';
import { StationConfig, WAITING_FOR_INSTRUCTOR_TEXT } from '../data/stations';

interface OriginalPosterModalProps {
  station: StationConfig | null;
  onClose: () => void;
}

export const OriginalPosterModal: React.FC<OriginalPosterModalProps> = ({
  station,
  onClose,
}) => {
  if (!station) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#181a1e] border border-yellow-500/75 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div>
            <div className="text-xs text-yellow-400 font-semibold">
              ภาพต้นฉบับฐานฝึกเปตอง
            </div>
            <h3 className="font-display text-base font-bold text-white">
              {station.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto academy-scroll flex flex-col items-center">
          <img
            src={station.originalImage}
            alt={station.title}
            className="max-h-[72vh] w-auto rounded-xl border border-yellow-500/40 object-contain"
          />
        </div>
      </div>
    </div>
  );
};

interface InstructorConfigModalProps {
  open: boolean;
  station: StationConfig;
  distances: DistanceMarkerConfig[];
  repetitions: string;
  criteria: string;
  onAddCustomDistance: (meters: number) => void;
  onRemoveCustomDistance: (id: string) => void;
  onSaveStationSpecs: (stationId: number, repetitions: string, criteria: string) => void;
  onClose: () => void;
}

export const InstructorConfigModal: React.FC<InstructorConfigModalProps> = ({
  open,
  station,
  distances,
  repetitions,
  criteria,
  onAddCustomDistance,
  onRemoveCustomDistance,
  onSaveStationSpecs,
  onClose,
}) => {
  const [newMeters, setNewMeters] = useState('5.5');
  const [repInput, setRepInput] = useState(repetitions);
  const [critInput, setCritInput] = useState(criteria);

  if (!open) return null;

  const handleAddDistance = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(newMeters);
    if (!Number.isFinite(val) || val < 3 || val > 11.5) return;
    onAddCustomDistance(Number(val.toFixed(1)));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#181a1e] border border-yellow-500/80 rounded-2xl max-w-lg w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div>
            <div className="text-xs font-semibold text-yellow-400">
              ตั้งค่าโดยผู้สอน (Instructor Configuration)
            </div>
            <h3 className="font-display text-base font-bold text-white">
              {station.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto academy-scroll space-y-5">
          {/* Custom Distance Manager */}
          <div>
            <h4 className="text-sm font-bold text-yellow-400 mb-2">
              ระยะฝึกมาตรฐาน & ระยะเพิ่มเติม (เมตร)
            </h4>
            <p className="text-xs text-slate-300 mb-2.5">
              ระบบระยะมาตรฐาน (6m–10m) และระยะเพิ่มเติมจะแสดงเส้นแบ่งสีเหลืองและป้าย A-frame ในสนาม 3D อัตโนมัติ
            </p>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {distances.map((d) => (
                <div
                  key={d.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/40 border border-white/15 text-xs font-mono-tabular"
                >
                  <span className="text-yellow-300 font-bold">{d.label}</span>
                  {!d.isStandard && (
                    <button
                      type="button"
                      onClick={() => onRemoveCustomDistance(d.id)}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                      aria-label={`ลบระยะ ${d.label}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleAddDistance} className="flex items-center gap-2">
              <input
                type="number"
                step="0.5"
                min="3"
                max="11.5"
                value={newMeters}
                onChange={(e) => setNewMeters(e.target.value)}
                placeholder="เช่น 5.5 หรือ 11"
                className="flex-1 bg-black/45 border border-white/20 rounded-lg px-3 py-1.5 text-sm text-white focus:border-yellow-400 outline-none font-mono-tabular"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-yellow-400 hover:bg-yellow-300 text-slate-950 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มระยะ (เมตร)</span>
              </button>
            </form>
          </div>

          {/* Station Repetitions & Evaluation Criteria */}
          <div className="pt-4 border-t border-white/10 space-y-3">
            <h4 className="text-sm font-bold text-yellow-400">
              ข้อมูลเพิ่มเติมของฐานที่ {station.code}
            </h4>
            <p className="text-xs text-slate-300">
              หากเว้นว่างไว้ ระบบจะแสดงสถานะ "{WAITING_FOR_INSTRUCTOR_TEXT}" โดยไม่คาดเดาข้อมูลเอง
            </p>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-200">
                จำนวนครั้งในการฝึก (Repetitions)
              </span>
              <input
                type="text"
                value={repInput}
                onChange={(e) => setRepInput(e.target.value)}
                placeholder={WAITING_FOR_INSTRUCTOR_TEXT}
                className="w-full bg-black/45 border border-white/20 rounded-lg px-3 py-2 text-sm text-white focus:border-yellow-400 outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-200">
                เกณฑ์การประเมิน (Evaluation Criteria)
              </span>
              <textarea
                rows={2}
                value={critInput}
                onChange={(e) => setCritInput(e.target.value)}
                placeholder={WAITING_FOR_INSTRUCTOR_TEXT}
                className="w-full bg-black/45 border border-white/20 rounded-lg px-3 py-2 text-sm text-white focus:border-yellow-400 outline-none resize-none"
              />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-white/10 bg-black/25">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveStationSpecs(station.id, repInput, critInput);
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-yellow-400 hover:bg-yellow-300 text-slate-950 cursor-pointer"
          >
            บันทึกข้อมูลผู้สอน
          </button>
        </div>
      </div>
    </div>
  );
};
