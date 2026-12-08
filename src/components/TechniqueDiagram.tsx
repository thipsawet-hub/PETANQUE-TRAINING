import React from 'react';
import { DiagramType } from '../data/stations';

interface TechniqueDiagramProps {
  type: DiagramType;
}

export const TechniqueDiagram: React.FC<TechniqueDiagramProps> = ({ type }) => {
  return (
    <div className="w-full h-20 flex items-center justify-center rounded-lg bg-black/35 border border-white/10 px-3 py-1.5 my-1.5">
      {type === 'pendulum' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          {/* Pendulum swing */}
          <circle cx="52" cy="14" r="3.5" fill="none" stroke="#e2e8f0" strokeWidth="1.8" />
          <line x1="52" y1="17" x2="32" y2="54" stroke="#cbd5e1" strokeWidth="1.6" />
          <line x1="52" y1="17" x2="72" y2="54" stroke="#cbd5e1" strokeWidth="1.6" />
          <circle cx="30" cy="57" r="7" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.5" />
          <circle cx="74" cy="57" r="7" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.5" />
          <path d="M 38 60 Q 52 68 66 60" fill="none" stroke="#facc15" strokeWidth="1.6" strokeDasharray="3 2" />
          {/* Hand release */}
          <path d="M 118 52 Q 145 58 172 48 L 185 40" fill="none" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
          <circle cx="155" cy="36" r="10" fill="url(#steelGrad)" stroke="#f8fafc" strokeWidth="1.2" />
          <path d="M 176 34 Q 186 24 184 13" fill="none" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="184,9 180,17 188,16" fill="#facc15" />
          <defs>
            <radialGradient id="steelGrad" cx="35%" cy="30%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="60%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </radialGradient>
          </defs>
        </svg>
      )}

      {type === 'shoulder-align' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          {/* Athlete shoulders silhouette */}
          <circle cx="44" cy="20" r="9" fill="none" stroke="#cbd5e1" strokeWidth="1.8" />
          <path d="M 22 58 Q 22 36 44 36 Q 66 36 66 58" fill="none" stroke="#cbd5e1" strokeWidth="1.8" />
          {/* Shoulder plane arrows */}
          <line x1="16" y1="44" x2="72" y2="44" stroke="#facc15" strokeWidth="2" />
          <polygon points="12,44 19,40 19,48" fill="#facc15" />
          <polygon points="76,44 69,40 69,48" fill="#facc15" />
          {/* Gaze & aim lines to 3 targets */}
          <line x1="58" y1="20" x2="124" y2="20" stroke="#facc15" strokeWidth="1.8" />
          <polygon points="128,20 120,16 120,24" fill="#facc15" />
          <line x1="58" y1="24" x2="124" y2="40" stroke="#fde047" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* 3 target boules */}
          <circle cx="144" cy="22" r="8.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.4" />
          <circle cx="168" cy="22" r="8.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.4" />
          <circle cx="192" cy="22" r="8.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.4" />
        </svg>
      )}

      {type === 'high-arc' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          <line x1="16" y1="62" x2="204" y2="62" stroke="#64748b" strokeWidth="1.2" />
          <path d="M 28 56 Q 105 4 156 44" fill="none" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="160,48 151,45 157,38" fill="#facc15" />
          <circle cx="165" cy="53" r="9" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.5" />
          <circle cx="185" cy="53" r="9" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
        </svg>
      )}

      {type === 'lob-35-45' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          <line x1="14" y1="62" x2="206" y2="62" stroke="#64748b" strokeWidth="1.2" />
          <line x1="48" y1="48" x2="90" y2="48" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
          <text x="68" y="34" fill="#facc15" fontSize="11" fontWeight="700">35°–45°</text>
          <path d="M 38 48 Q 112 2 162 46" fill="none" stroke="#facc15" strokeWidth="2.4" />
          <polygon points="166,50 157,47 163,40" fill="#facc15" />
          <circle cx="118" cy="54" r="7.5" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="172" cy="53" r="9" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.5" />
        </svg>
      )}

      {type === 'parabola-30-45' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          <line x1="14" y1="62" x2="206" y2="62" stroke="#64748b" strokeWidth="1.2" />
          <text x="70" y="36" fill="#facc15" fontSize="11" fontWeight="700">30°–45°</text>
          <path d="M 28 53 Q 112 2 178 46" fill="none" stroke="#facc15" strokeWidth="2.4" />
          <polygon points="182,50 173,47 179,40" fill="#facc15" />
          <circle cx="28" cy="53" r="8" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="136" cy="53" r="8.5" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="188" cy="55" r="6" fill="#ea580c" stroke="#fed7aa" strokeWidth="1.2" />
        </svg>
      )}

      {type === 'pyramid-arc' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          <line x1="14" y1="62" x2="206" y2="62" stroke="#64748b" strokeWidth="1.2" />
          <path d="M 28 53 Q 104 4 166 39" fill="none" stroke="#facc15" strokeWidth="2.4" />
          <polygon points="170,42 160,41 165,34" fill="#facc15" />
          <circle cx="28" cy="53" r="7.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.2" />
          {/* 6-ball triangle profile */}
          <circle cx="146" cy="55" r="6.5" fill="#64748b" stroke="#cbd5e1" strokeWidth="1" />
          <circle cx="162" cy="55" r="6.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1" />
          <circle cx="178" cy="55" r="6.5" fill="#64748b" stroke="#cbd5e1" strokeWidth="1" />
          <circle cx="154" cy="43" r="6.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1" />
          <circle cx="170" cy="43" r="6.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1" />
          <circle cx="162" cy="31" r="6.5" fill="#e2e8f0" stroke="#facc15" strokeWidth="1.5" />
        </svg>
      )}

      {type === 'spot-avoid-jack' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          <line x1="14" y1="62" x2="206" y2="62" stroke="#64748b" strokeWidth="1.2" />
          <path d="M 24 44 L 40 60 L 66 28 Q 108 2 146 41" fill="none" stroke="#facc15" strokeWidth="2.3" />
          <polygon points="150,45 141,42 147,35" fill="#facc15" />
          <circle cx="156" cy="52" r="9.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.5" />
          <circle cx="182" cy="56" r="5.5" fill="#ea580c" stroke="#fed7aa" strokeWidth="1.2" />
        </svg>
      )}

      {type === 'mixed-3-r-to-l' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          <line x1="14" y1="62" x2="206" y2="62" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="24" cy="53" r="7.5" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
          <path d="M 32 48 Q 76 6 112 42" fill="none" stroke="#facc15" strokeWidth="2.2" />
          <polygon points="115,45 107,42 113,36" fill="#facc15" />
          <circle cx="122" cy="53" r="7.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.2" />
          <circle cx="137" cy="53" r="7.5" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
          <path d="M 128 45 Q 158 26 184 44" fill="none" stroke="#facc15" strokeWidth="2.2" />
          <polygon points="188,47 179,45 184,39" fill="#facc15" />
          <circle cx="195" cy="53" r="7.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.4" />
        </svg>
      )}

      {type === 'mixed-3-l-to-r' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          <line x1="14" y1="62" x2="206" y2="62" stroke="#64748b" strokeWidth="1.2" />
          <text x="128" y="18" fill="#facc15" fontSize="11" fontWeight="700">30°–45°</text>
          <circle cx="28" cy="53" r="7.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.2" />
          <circle cx="43" cy="53" r="7.5" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
          <path d="M 35 45 Q 82 14 128 44" fill="none" stroke="#facc15" strokeWidth="2.1" />
          <circle cx="116" cy="53" r="7.5" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
          <path d="M 48 44 Q 108 12 162 44" fill="none" stroke="#facc15" strokeWidth="2.1" />
          <circle cx="164" cy="56" r="5" fill="#ea580c" stroke="#fed7aa" strokeWidth="1.2" />
          <circle cx="192" cy="53" r="7.5" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.4" />
        </svg>
      )}

      {type === 'cut-angle-backspin' && (
        <svg viewBox="0 0 220 72" className="w-full h-full" aria-hidden="true">
          <line x1="14" y1="62" x2="206" y2="62" stroke="#64748b" strokeWidth="1.2" />
          {/* Motion blur lines */}
          <line x1="32" y1="40" x2="54" y2="45" stroke="#94a3b8" strokeWidth="1.4" />
          <line x1="28" y1="48" x2="52" y2="51" stroke="#94a3b8" strokeWidth="1.4" />
          <circle cx="70" cy="48" r="10" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.3" />
          <circle cx="96" cy="52" r="10" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1.5" />
          <path d="M 104 44 Q 134 22 160 36" fill="none" stroke="#facc15" strokeWidth="2.2" />
          <polygon points="165,38 156,39 160,31" fill="#facc15" />
          <circle cx="166" cy="56" r="6" fill="#ea580c" stroke="#fed7aa" strokeWidth="1.2" />
        </svg>
      )}
    </div>
  );
};
