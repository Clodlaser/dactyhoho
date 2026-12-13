import React from 'react';
import {
  FINGER_META,
  KEYBOARD_LAYOUTS,
  type KeyboardLayoutId,
  type KeyDefinition,
  type KeystrokeStep,
} from '@shared';

interface VirtualKeyboardProps {
  layoutId: KeyboardLayoutId;
  activeStep: KeystrokeStep | null;
  wrongKeyCode: string | null;
  postureStep?: 'f' | 'j' | null;
}

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({
  layoutId,
  activeStep,
  wrongKeyCode,
  postureStep = null,
}) => {
  const layout = KEYBOARD_LAYOUTS[layoutId];

  const renderKey = (key: KeyDefinition) => {
    const finger = FINGER_META[key.finger];
    const isTarget = activeStep?.code === key.code;
    const isOppositeShift = activeStep?.shiftCode === key.code;
    const isWrong = wrongKeyCode === key.code && !isTarget;
    const isPostureTarget =
      (postureStep === 'f' && key.code === 'KeyF') ||
      (postureStep === 'j' && key.code === 'KeyJ');

    const highlighted = isTarget || isOppositeShift || isPostureTarget;

    let styleClass = `${finger.bgClass} ${finger.borderClass} ${finger.textClass}`;
    if (isWrong) {
      styleClass =
        'bg-red-500 text-white border-red-700 ring-2 ring-red-300 animate-shake shadow-md';
    } else if (isTarget || isPostureTarget) {
      styleClass = `${finger.activeBgClass} ring-4 ring-slate-900/20 shadow-lg scale-[1.04] z-10`;
    } else if (isOppositeShift) {
      styleClass =
        'bg-amber-500 text-white border-amber-700 ring-4 ring-amber-300/80 shadow-lg scale-[1.03] z-10';
    } else if (key.isModifier) {
      styleClass = 'bg-slate-100 border-slate-300 text-slate-600';
    }

    const isDead = Boolean(key.deadKey || key.shiftDeadKey);

    return (
      <div
        key={key.code}
        data-key-code={key.code}
        data-key-label={key.label}
        data-finger={key.finger}
        data-highlighted={isTarget || isPostureTarget ? 'true' : 'false'}
        data-shift-highlighted={isOppositeShift ? 'true' : 'false'}
        data-error-flash={isWrong ? 'true' : 'false'}
        style={{ flex: `${key.width ?? 1} 1 0%` }}
        className={`relative flex flex-col items-center justify-center h-12 sm:h-14 rounded-lg border-2 select-none transition-all duration-100 ${styleClass}`}
      >
        {key.shiftLabel && (
          <span
            className={`absolute top-1 left-1.5 text-[10px] sm:text-xs font-semibold leading-none ${
              highlighted || isWrong ? 'text-white/90' : 'text-slate-500'
            }`}
          >
            {key.shiftLabel}
          </span>
        )}

        <span
          className={`font-mono font-bold leading-none ${
            key.isModifier ? 'text-[11px] sm:text-xs font-sans' : 'text-sm sm:text-base'
          } ${key.shiftLabel ? 'mt-2' : ''}`}
        >
          {key.label}
        </span>

        {isDead && (
          <span
            title="Touche morte (accent composé)"
            className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${
              highlighted ? 'bg-white' : 'bg-fuchsia-500'
            }`}
          />
        )}

        {key.isHomeKey && (
          <span
            aria-label={`Repère tactile ${key.label}`}
            className={`absolute bottom-1.5 w-4 h-1 rounded-full ${
              highlighted || isWrong ? 'bg-white' : 'bg-slate-800'
            }`}
          />
        )}
      </div>
    );
  };

  return (
    <div
      data-testid="virtual-keyboard"
      data-layout={layoutId}
      className="w-full max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-3 sm:p-4"
    >
      <div className="flex items-center justify-between mb-2.5 px-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Clavier : {layout.name}
        </span>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-1 rounded-full bg-slate-800" />
            Repères F et J
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-fuchsia-500" />
            Touche morte (^ / ¨)
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        {layout.rows.slice(0, 4).map((row, rowIdx) => (
          <div key={rowIdx} className="flex gap-1.5 w-full">
            {row.map(renderKey)}
          </div>
        ))}
        {/* Spacebar row centered */}
        <div className="flex justify-center mt-0.5">
          <div className="w-[46%] flex">{layout.rows[4].map(renderKey)}</div>
        </div>
      </div>
    </div>
  );
};
