import React from 'react';
import { Square, Volume2 } from 'lucide-react';
import {
  StationConfig,
  SubStageConfig,
  WAITING_FOR_INSTRUCTOR_TEXT,
} from '../data/stations';
import { SpeechStatus, SpeechTopic } from '../utils/stationNarration';
import { TechniqueDiagram } from './TechniqueDiagram';

interface FourInfoCardsProps {
  station: StationConfig;
  activeStage: SubStageConfig;
  onSelectStage: (stageId: string) => void;
  repetitionsOverride: string | null;
  criteriaOverride: string | null;
  visible: boolean;
  speechStatus?: SpeechStatus;
  activeSpeechTopic?: SpeechTopic | null;
  onSpeakTechnique?: () => void;
  onSpeakTips?: () => void;
}

const CARD_SHELL =
  'pointer-events-auto bg-[rgba(24,26,30,0.88)] border border-yellow-500/75 rounded-xl p-3.5 text-slate-100 shadow-xl';

export const FourInfoCards: React.FC<FourInfoCardsProps> = ({
  station,
  activeStage,
  onSelectStage,
  repetitionsOverride,
  criteriaOverride,
  visible,
  speechStatus = 'idle',
  activeSpeechTopic = null,
  onSpeakTechnique,
  onSpeakTips,
}) => {
  if (!visible) return null;

  const isTechniqueSpeaking =
    speechStatus !== 'idle' && activeSpeechTopic === 'technique';
  const isTipsSpeaking =
    speechStatus !== 'idle' && activeSpeechTopic === 'tips';

  const repetitionsText = repetitionsOverride?.trim()
    ? repetitionsOverride
    : station.repetitions ?? WAITING_FOR_INSTRUCTOR_TEXT;
  const criteriaText = criteriaOverride?.trim()
    ? criteriaOverride
    : station.evaluationCriteria ?? WAITING_FOR_INSTRUCTOR_TEXT;

  const isRepMissing = repetitionsText === WAITING_FOR_INSTRUCTOR_TEXT;
  const isCriteriaMissing = criteriaText === WAITING_FOR_INSTRUCTOR_TEXT;

  return (
    <>
      {/* Desktop 4-corner layout leaving center 3D court unobstructed */}
      <div className="hidden lg:block pointer-events-none fixed inset-0 z-10 px-4 pt-16 pb-28">
        <div className="w-full h-full flex justify-between items-stretch gap-4">
          {/* LEFT COLUMN: CARD 1 (Top-Left) & CARD 2 (Bottom-Left) */}
          <div className="w-[278px] xl:w-[312px] flex flex-col justify-between gap-3 h-full">
            {/* CARD 1: TRAINING OBJECTIVE */}
            <section
              className={`${CARD_SHELL} max-h-[44%] overflow-y-auto academy-scroll`}
              aria-label="Card 1 Training Objective"
            >
              <h2 className="font-display text-sm xl:text-base font-bold text-yellow-400 mb-2 leading-snug">
                {station.objectiveTitle}
              </h2>
              <ul className="space-y-1.5 text-xs xl:text-[13px] leading-relaxed text-slate-100">
                {station.objectiveBullets.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-yellow-400 font-bold mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* CARD 2: TECHNIQUE & TRAJECTORY */}
            <section
              className={`${CARD_SHELL} max-h-[54%] overflow-y-auto academy-scroll`}
              aria-label="Card 2 Technique and Trajectory"
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <h2 className="font-display text-sm xl:text-base font-bold text-yellow-400 leading-snug">
                  {station.techniqueTitle}
                </h2>
                {onSpeakTechnique && (
                  <button
                    type="button"
                    onClick={onSpeakTechnique}
                    title="ฟังเทคนิคการโยนลูกเปตอง"
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                      isTechniqueSpeaking
                        ? 'bg-yellow-400 text-slate-950 border-yellow-300'
                        : 'bg-yellow-400/15 hover:bg-yellow-400/25 text-yellow-300 border-yellow-400/60'
                    }`}
                  >
                    {isTechniqueSpeaking ? (
                      <>
                        <Square className="w-2.5 h-2.5 fill-current" />
                        <span>หยุด</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3 h-3" />
                        <span>ฟังเทคนิค</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              <TechniqueDiagram type={station.techniqueDiagram} />
              <ul className="space-y-1.5 text-xs xl:text-[13px] leading-relaxed text-slate-100 mt-1.5">
                {station.techniqueBullets.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-yellow-400 font-bold mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* RIGHT COLUMN: CARD 3 (Top-Right) & CARD 4 (Bottom-Right) */}
          <div className="w-[278px] xl:w-[312px] flex flex-col justify-between gap-3 h-full">
            {/* CARD 3: TRAINING PROCEDURE */}
            <section
              className={`${CARD_SHELL} max-h-[49%] overflow-y-auto academy-scroll`}
              aria-label="Card 3 Training Procedure"
            >
              <h2 className="font-display text-sm xl:text-base font-bold text-yellow-400 mb-2 leading-snug">
                {station.procedureTitle}
              </h2>
              <div className="space-y-1.5">
                {station.procedureSteps.map((step) => {
                  const isActive = step.id === activeStage.id;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => onSelectStage(step.id)}
                      className={`w-full text-left rounded-lg px-2.5 py-2 transition-colors border cursor-pointer ${
                        isActive
                          ? 'bg-yellow-400/15 border-yellow-400 text-white'
                          : 'bg-black/25 border-white/10 text-slate-200 hover:border-yellow-500/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-bold ${
                            isActive ? 'text-yellow-300' : 'text-yellow-400/90'
                          }`}
                        >
                          {step.title}
                        </span>
                        {isActive && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-yellow-400 text-slate-950 whitespace-nowrap shrink-0">
                            กำลังฝึก
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] xl:text-xs text-slate-200/90 leading-snug mt-0.5">
                        {step.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* CARD 4: TRAINING TIPS + STATION SPECS */}
            <section
              className={`${CARD_SHELL} max-h-[49%] overflow-y-auto academy-scroll`}
              aria-label="Card 4 Training Tips"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <h2 className="font-display text-sm xl:text-base font-bold text-yellow-400 leading-snug">
                  {station.tipsTitle}
                </h2>
                {onSpeakTips && (
                  <button
                    type="button"
                    onClick={onSpeakTips}
                    title="ฟังคำแนะนำจากโค้ช"
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                      isTipsSpeaking
                        ? 'bg-yellow-400 text-slate-950 border-yellow-300'
                        : 'bg-yellow-400/15 hover:bg-yellow-400/25 text-yellow-300 border-yellow-400/60'
                    }`}
                  >
                    {isTipsSpeaking ? (
                      <>
                        <Square className="w-2.5 h-2.5 fill-current" />
                        <span>หยุด</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3 h-3" />
                        <span>ฟังเคล็ดลับโค้ช</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              <div className="space-y-2.5">
                {station.tipsBlocks.map((block, idx) => (
                  <div key={idx} className="space-y-1">
                    {block.heading && (
                      <div className="text-xs font-semibold text-white">
                        {block.heading}
                      </div>
                    )}
                    {block.pill && (
                      <div className="inline-block bg-yellow-400 text-slate-950 font-bold text-[11px] px-2.5 py-0.5 rounded-full">
                        {block.pill}
                      </div>
                    )}
                    <p className="text-xs text-slate-100/95 leading-relaxed">
                      {block.body}
                    </p>
                  </div>
                ))}

                {/* Strict instructor-sourced fields: show Waiting for Instructor if unset */}
                <div className="pt-2 border-t border-yellow-500/30 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-300">จำนวนครั้ง:</span>
                    <span
                      className={
                        isRepMissing
                          ? 'text-amber-300 font-medium'
                          : 'text-white font-semibold tabular-nums'
                      }
                    >
                      {repetitionsText}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-300">เกณฑ์การประเมิน:</span>
                    <span
                      className={`text-right ${
                        isCriteriaMissing
                          ? 'text-amber-300 font-medium'
                          : 'text-white font-semibold'
                      }`}
                    >
                      {criteriaText}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Compact Mobile/Tablet Slide-Over Cards Drawer */}
      <div className="lg:hidden pointer-events-auto fixed top-14 left-2 right-2 z-10 max-h-[48vh] overflow-y-auto academy-scroll space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className={CARD_SHELL}>
            <h2 className="font-display text-xs font-bold text-yellow-400 mb-1">
              1. {station.objectiveTitle}
            </h2>
            <ul className="space-y-1 text-[11px] text-slate-100">
              {station.objectiveBullets.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          </div>

          <div className={CARD_SHELL}>
            <div className="flex items-start justify-between gap-2 mb-1">
              <h2 className="font-display text-xs font-bold text-yellow-400">
                2. {station.techniqueTitle}
              </h2>
              {onSpeakTechnique && (
                <button
                  type="button"
                  onClick={onSpeakTechnique}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                    isTechniqueSpeaking
                      ? 'bg-yellow-400 text-slate-950 border-yellow-300'
                      : 'bg-yellow-400/15 hover:bg-yellow-400/25 text-yellow-300 border-yellow-400/60'
                  }`}
                >
                  {isTechniqueSpeaking ? (
                    <>
                      <Square className="w-2.5 h-2.5 fill-current" />
                      <span>หยุด</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" />
                      <span>ฟังเทคนิค</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <TechniqueDiagram type={station.techniqueDiagram} />
            <ul className="space-y-1 text-[11px] text-slate-100">
              {station.techniqueBullets.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          </div>

          <div className={CARD_SHELL}>
            <h2 className="font-display text-xs font-bold text-yellow-400 mb-1">
              3. {station.procedureTitle}
            </h2>
            <div className="space-y-1">
              {station.procedureSteps.map((step) => {
                const isActive = step.id === activeStage.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onSelectStage(step.id)}
                    className={`w-full text-left rounded px-2 py-1 text-[11px] border ${
                      isActive
                        ? 'bg-yellow-400/20 border-yellow-400 text-white'
                        : 'bg-black/25 border-white/10 text-slate-200'
                    }`}
                  >
                    <span className="font-bold text-yellow-400">{step.title}: </span>
                    <span>{step.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={CARD_SHELL}>
            <div className="flex items-start justify-between gap-2 mb-1">
              <h2 className="font-display text-xs font-bold text-yellow-400">
                4. {station.tipsTitle}
              </h2>
              {onSpeakTips && (
                <button
                  type="button"
                  onClick={onSpeakTips}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                    isTipsSpeaking
                      ? 'bg-yellow-400 text-slate-950 border-yellow-300'
                      : 'bg-yellow-400/15 hover:bg-yellow-400/25 text-yellow-300 border-yellow-400/60'
                  }`}
                >
                  {isTipsSpeaking ? (
                    <>
                      <Square className="w-2.5 h-2.5 fill-current" />
                      <span>หยุด</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" />
                      <span>ฟังเคล็ดลับโค้ช</span>
                    </>
                  )}
                </button>
              )}
            </div>
            {station.tipsBlocks.map((block, idx) => (
              <div key={idx} className="mb-1.5">
                {block.pill && (
                  <span className="inline-block bg-yellow-400 text-slate-950 font-bold text-[10px] px-2 py-0.5 rounded-full mb-0.5">
                    {block.pill}
                  </span>
                )}
                <p className="text-[11px] text-slate-100">{block.body}</p>
              </div>
            ))}
            <div className="pt-1.5 border-t border-yellow-500/30 text-[10px] space-y-0.5">
              <div>
                <span className="text-slate-300">จำนวนครั้ง: </span>
                <span className="text-amber-300">{repetitionsText}</span>
              </div>
              <div>
                <span className="text-slate-300">เกณฑ์การประเมิน: </span>
                <span className="text-amber-300">{criteriaText}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
