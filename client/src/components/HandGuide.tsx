import React from 'react';
import { FINGER_META, type FingerId, type KeystrokeStep } from '@shared';

interface HandGuideProps {
  activeStep: KeystrokeStep | null;
}

const LEFT_FINGERS: Array<{ id: FingerId; x: number; y: number; h: number }> = [
  { id: 'left_pinky', x: 18, y: 36, h: 42 },
  { id: 'left_ring', x: 42, y: 20, h: 56 },
  { id: 'left_middle', x: 66, y: 12, h: 64 },
  { id: 'left_index', x: 90, y: 22, h: 54 },
];

const RIGHT_FINGERS: Array<{ id: FingerId; x: number; y: number; h: number }> = [
  { id: 'right_index', x: 44, y: 22, h: 54 },
  { id: 'right_middle', x: 68, y: 12, h: 64 },
  { id: 'right_ring', x: 92, y: 20, h: 56 },
  { id: 'right_pinky', x: 116, y: 36, h: 42 },
];

export const HandGuide: React.FC<HandGuideProps> = ({ activeStep }) => {
  const activeFingers = new Set<FingerId>();
  if (activeStep) {
    activeFingers.add(activeStep.finger);
    if (activeStep.shiftFinger) {
      activeFingers.add(activeStep.shiftFinger);
    }
  }

  const renderFingerRect = (f: { id: FingerId; x: number; y: number; h: number }) => {
    const meta = FINGER_META[f.id];
    const isActive = activeFingers.has(f.id);
    return (
      <g key={f.id}>
        <rect
          x={f.x}
          y={f.y}
          width={18}
          height={f.h}
          rx={9}
          fill={isActive ? meta.hex : meta.hexSoft}
          stroke={meta.hex}
          strokeWidth={isActive ? 2.5 : 1.5}
        />
        {isActive && (
          <circle cx={f.x + 9} cy={f.y + 9} r={4} fill="#ffffff" />
        )}
      </g>
    );
  };

  const thumbActive = activeFingers.has('thumb');

  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="flex items-center gap-6">
        {/* Left Hand SVG */}
        <div className="flex flex-col items-center">
          <svg width="146" height="106" viewBox="0 0 150 110" aria-label="Main gauche">
            {LEFT_FINGERS.map(renderFingerRect)}
            {/* Palm */}
            <rect
              x={18}
              y={70}
              width={90}
              height={32}
              rx={14}
              fill="#f8fafc"
              stroke="#94a3b8"
              strokeWidth={1.5}
            />
            {/* Left Thumb */}
            <rect
              x={112}
              y={66}
              width={26}
              height={16}
              rx={8}
              transform="rotate(-22 112 66)"
              fill={thumbActive ? FINGER_META.thumb.hex : FINGER_META.thumb.hexSoft}
              stroke={FINGER_META.thumb.hex}
              strokeWidth={thumbActive ? 2.5 : 1.5}
            />
          </svg>
          <span className="text-[11px] font-semibold text-slate-500 -mt-1">Main gauche</span>
        </div>

        {/* Right Hand SVG */}
        <div className="flex flex-col items-center">
          <svg width="146" height="106" viewBox="0 0 150 110" aria-label="Main droite">
            {RIGHT_FINGERS.map(renderFingerRect)}
            {/* Palm */}
            <rect
              x={44}
              y={70}
              width={90}
              height={32}
              rx={14}
              fill="#f8fafc"
              stroke="#94a3b8"
              strokeWidth={1.5}
            />
            {/* Right Thumb */}
            <rect
              x={12}
              y={56}
              width={26}
              height={16}
              rx={8}
              transform="rotate(22 38 66)"
              fill={thumbActive ? FINGER_META.thumb.hex : FINGER_META.thumb.hexSoft}
              stroke={FINGER_META.thumb.hex}
              strokeWidth={thumbActive ? 2.5 : 1.5}
            />
          </svg>
          <span className="text-[11px] font-semibold text-slate-500 -mt-1">Main droite</span>
        </div>
      </div>

      {/* Active instruction + Legend */}
      <div className="flex-1 flex flex-col gap-2">
        {activeStep ? (
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: FINGER_META[activeStep.finger].hex }}
            >
              {FINGER_META[activeStep.finger].label}
            </span>
            {activeStep.shiftFinger && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500 text-white">
                + Shift ({FINGER_META[activeStep.shiftFinger].shortLabel})
              </span>
            )}
          </div>
        ) : (
          <div className="text-xs font-medium text-slate-500">
            Chaque couleur correspond à un doigt.
          </div>
        )}

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 text-[11px]">
          {(
            [
              'left_pinky',
              'left_ring',
              'left_middle',
              'left_index',
              'thumb',
              'right_index',
              'right_middle',
              'right_ring',
              'right_pinky',
            ] as FingerId[]
          ).map((fid) => {
            const m = FINGER_META[fid];
            return (
              <div key={fid} className="flex items-center gap-1.5 text-slate-700">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border"
                  style={{ backgroundColor: m.hexSoft, borderColor: m.hex }}
                />
                <span className="truncate">{m.shortLabel}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
