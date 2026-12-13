import React from 'react';
import { FINGER_META, type FingerId, type KeystrokeStep } from '@shared';

interface HandGuideProps {
  activeStep: KeystrokeStep | null;
}

interface FingerShape {
  role: 'pinky' | 'ring' | 'middle' | 'index' | 'thumb';
  path: string;
  nail: { cx: number; cy: number; rx: number; ry: number; rotate: number };
  knuckle?: { x1: number; y1: number; x2: number; y2: number };
  glow: { cx: number; cy: number };
}

/**
 * Anatomically proportioned left-hand SVG shapes (dorsal view, fingers pointing up).
 * The right hand is rendered as an exact horizontal mirror so both hands are perfectly symmetrical.
 */
const HAND_FINGER_SHAPES: FingerShape[] = [
  {
    role: 'pinky',
    path: 'M 29 90 C 25 74, 23 58, 25 46 C 26 37, 38 36, 41 44 C 44 56, 45 72, 47 86 C 42 89, 34 91, 29 90 Z',
    nail: { cx: 33, cy: 46, rx: 4.3, ry: 5.5, rotate: -7 },
    knuckle: { x1: 31, y1: 66, x2: 41, y2: 65 },
    glow: { cx: 33, cy: 45 },
  },
  {
    role: 'ring',
    path: 'M 49 85 C 47 65, 47 45, 50 28 C 52 19, 65 19, 67 28 C 69 45, 69 64, 70 82 C 63 85, 55 86, 49 85 Z',
    nail: { cx: 58.5, cy: 28, rx: 4.8, ry: 6.2, rotate: -2 },
    knuckle: { x1: 52, y1: 54, x2: 64, y2: 53 },
    glow: { cx: 58.5, cy: 27 },
  },
  {
    role: 'middle',
    path: 'M 73 82 C 72 60, 73 36, 76 19 C 78 10, 92 10, 94 19 C 96 36, 97 60, 95 82 C 88 84, 80 84, 73 82 Z',
    nail: { cx: 85, cy: 19.5, rx: 5.1, ry: 6.5, rotate: 0 },
    knuckle: { x1: 78, y1: 49, x2: 91, y2: 49 },
    glow: { cx: 85, cy: 19 },
  },
  {
    role: 'index',
    path: 'M 98 83 C 99 63, 102 44, 106 28 C 109 19, 122 20, 123 30 C 123 47, 121 67, 119 88 C 112 87, 104 85, 98 83 Z',
    nail: { cx: 114.5, cy: 29, rx: 4.9, ry: 6.2, rotate: 4 },
    knuckle: { x1: 105, y1: 55, x2: 117, y2: 56 },
    glow: { cx: 114.5, cy: 28 },
  },
  {
    role: 'thumb',
    path: 'M 116 132 C 133 128, 149 116, 160 100 C 166 91, 160 79, 149 82 C 138 85, 130 96, 119 107 C 115 114, 113 124, 116 132 Z',
    nail: { cx: 152, cy: 91.5, rx: 4.8, ry: 6.4, rotate: 38 },
    knuckle: { x1: 132, y1: 104, x2: 141, y2: 112 },
    glow: { cx: 151, cy: 92 },
  },
];

const PALM_PATH =
  'M 46 154 C 41 139, 32 119, 29 90 C 38 82, 54 79, 73 79 C 92 79, 108 82, 119 88 C 122 97, 122 103, 119 108 C 118 117, 119 126, 116 133 C 113 142, 110 148, 108 154 C 90 158, 64 158, 46 154 Z';

const LEFT_ROLE_MAP: Record<FingerShape['role'], FingerId> = {
  pinky: 'left_pinky',
  ring: 'left_ring',
  middle: 'left_middle',
  index: 'left_index',
  thumb: 'thumb',
};

const RIGHT_ROLE_MAP: Record<FingerShape['role'], FingerId> = {
  pinky: 'right_pinky',
  ring: 'right_ring',
  middle: 'right_middle',
  index: 'right_index',
  thumb: 'thumb',
};

interface HandSvgProps {
  side: 'left' | 'right';
  activeFingers: Set<FingerId>;
}

const HandSvg: React.FC<HandSvgProps> = ({ side, activeFingers }) => {
  const roleMap = side === 'left' ? LEFT_ROLE_MAP : RIGHT_ROLE_MAP;
  const gradId = `palm-grad-${side}`;
  const shadowId = `hand-shadow-${side}`;

  return (
    <svg
      width="164"
      height="136"
      viewBox="0 0 184 164"
      className="overflow-visible select-none"
      aria-label={side === 'left' ? 'Main gauche' : 'Main droite'}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f1f5f9" />
        </linearGradient>
        <filter id={shadowId} x="-15%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.08" />
        </filter>
      </defs>

      <g
        transform={side === 'right' ? 'translate(184, 0) scale(-1, 1)' : undefined}
        filter={`url(#${shadowId})`}
      >
        {/* Fingers + Thumb */}
        {HAND_FINGER_SHAPES.map((shape) => {
          const fingerId = roleMap[shape.role];
          const meta = FINGER_META[fingerId];
          const isActive = activeFingers.has(fingerId);

          return (
            <g key={shape.role} className="transition-all duration-150">
              {isActive && (
                <circle
                  cx={shape.glow.cx}
                  cy={shape.glow.cy}
                  r={13}
                  fill={meta.hex}
                  opacity={0.2}
                />
              )}
              <path
                d={shape.path}
                fill={isActive ? meta.hex : meta.hexSoft}
                stroke={meta.hex}
                strokeWidth={isActive ? 2.4 : 1.5}
                strokeLinejoin="round"
              />
              {/* Subtle knuckle crease */}
              {shape.knuckle && (
                <line
                  x1={shape.knuckle.x1}
                  y1={shape.knuckle.y1}
                  x2={shape.knuckle.x2}
                  y2={shape.knuckle.y2}
                  stroke={isActive ? '#ffffff' : meta.hex}
                  strokeOpacity={isActive ? 0.35 : 0.25}
                  strokeWidth={1.3}
                  strokeLinecap="round"
                />
              )}
              {/* Fingernail */}
              <ellipse
                cx={shape.nail.cx}
                cy={shape.nail.cy}
                rx={shape.nail.rx}
                ry={shape.nail.ry}
                transform={`rotate(${shape.nail.rotate} ${shape.nail.cx} ${shape.nail.cy})`}
                fill={isActive ? '#ffffff' : '#ffffff'}
                fillOpacity={isActive ? 0.88 : 0.65}
                stroke={meta.hex}
                strokeOpacity={isActive ? 0.25 : 0.3}
                strokeWidth={0.9}
              />
            </g>
          );
        })}

        {/* Seamless Palm & Wrist overlay */}
        <path
          d={PALM_PATH}
          fill={`url(#${gradId})`}
          stroke="#94a3b8"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />

        {/* Subtle dorsal hand shading line */}
        <path
          d="M 48 112 C 66 105, 92 106, 108 114"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth={1.3}
          strokeLinecap="round"
          opacity={0.75}
        />
      </g>
    </svg>
  );
};

export const HandGuide: React.FC<HandGuideProps> = ({ activeStep }) => {
  const activeFingers = new Set<FingerId>();
  if (activeStep) {
    activeFingers.add(activeStep.finger);
    if (activeStep.shiftFinger) {
      activeFingers.add(activeStep.shiftFinger);
    }
  }

  return (
    <div
      data-testid="hand-guide"
      className="w-full max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm px-5 py-3.5 flex flex-col md:flex-row items-center justify-between gap-5"
    >
      {/* Pair of organic symmetrical hands */}
      <div className="flex items-center justify-center gap-4 sm:gap-7 shrink-0">
        <div className="flex flex-col items-center">
          <HandSvg side="left" activeFingers={activeFingers} />
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 -mt-1">
            Main gauche
          </span>
        </div>

        <div className="flex flex-col items-center">
          <HandSvg side="right" activeFingers={activeFingers} />
          <span className="text-[11px] font-semibold tracking-wide text-slate-500 -mt-1">
            Main droite
          </span>
        </div>
      </div>

      {/* Active finger callout + clean legend */}
      <div className="flex-1 w-full flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 min-h-[30px]">
          {activeStep ? (
            <>
              <span
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm"
                style={{ backgroundColor: FINGER_META[activeStep.finger].hex }}
              >
                <span className="w-2 h-2 rounded-full bg-white/90" />
                {FINGER_META[activeStep.finger].label}
              </span>
              {activeStep.shiftFinger && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500 text-white shadow-sm">
                  + Shift ({FINGER_META[activeStep.shiftFinger].shortLabel})
                </span>
              )}
            </>
          ) : (
            <span className="text-xs font-medium text-slate-500">
              Chaque couleur indique le doigt à utiliser.
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-x-3 gap-y-2 text-[11px] bg-slate-50/80 border border-slate-100 rounded-xl p-2.5">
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
            const isActive = activeFingers.has(fid);
            return (
              <div
                key={fid}
                className={`flex items-center gap-1.5 transition-colors ${
                  isActive ? 'text-slate-950 font-bold' : 'text-slate-600'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0 border-2"
                  style={{
                    backgroundColor: isActive ? m.hex : m.hexSoft,
                    borderColor: m.hex,
                  }}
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
