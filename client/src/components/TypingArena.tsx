import React, { useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import type { CharacterInstruction } from '@shared';
import type { ErrorFlash } from '../engine/useTypingEngine';

interface TypingArenaProps {
  text: string;
  cursorIndex: number;
  instruction: CharacterInstruction | null;
  deadKeyStage: 0 | 1;
  errorFlash: ErrorFlash | null;
  capsLockOn: boolean;
  onFocusClick: () => void;
}

export const TypingArena: React.FC<TypingArenaProps> = ({
  text,
  cursorIndex,
  instruction,
  deadKeyStage,
  errorFlash,
  capsLockOn,
  onFocusClick,
}) => {
  const isMultiStep = instruction && instruction.steps.length === 2;
  const chars = Array.from(text);
  const progressPct = chars.length > 0 ? Math.round((cursorIndex / chars.length) * 100) : 0;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activeCharRef = useRef<HTMLSpanElement | null>(null);

  const [translateX, setTranslateX] = useState(0);
  const [hasOverflowLeft, setHasOverflowLeft] = useState(false);
  const [hasOverflowRight, setHasOverflowRight] = useState(false);

  // Smooth single-line horizontal follow: cursor walks left-to-right, then glides smoothly
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const activeEl = activeCharRef.current;
    if (!viewport || !track) return;

    const viewW = viewport.clientWidth;
    const trackW = track.scrollWidth;

    if (trackW <= viewW || !activeEl) {
      setTranslateX(0);
      setHasOverflowLeft(false);
      setHasOverflowRight(false);
      return;
    }

    const anchorX = viewW * 0.32;
    const charLeft = activeEl.offsetLeft;
    const maxShift = Math.max(0, trackW - viewW + 24);
    const desiredShift = Math.max(0, Math.min(maxShift, charLeft - anchorX));

    setTranslateX(desiredShift);
    setHasOverflowLeft(desiredShift > 4);
    setHasOverflowRight(desiredShift < maxShift - 4);
  }, [cursorIndex, text]);

  return (
    <div
      data-testid="typing-arena"
      onClick={onFocusClick}
      className="w-full max-w-4xl mx-auto bg-white rounded-2xl border-2 border-slate-200 focus-within:border-sky-500 shadow-sm px-5 py-4 sm:px-6 sm:py-5 cursor-text transition-colors"
    >
      {/* Contextual helper bar: CapsLock warning, Dead-key guidance, Error banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[26px] mb-3">
        <div className="flex items-center gap-2">
          {isMultiStep && (
            <div
              data-testid="dead-key-hint"
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-50 border border-fuchsia-300 text-fuchsia-900 text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-600" />
              <span>Accent composé :</span>
              <span
                className={`px-1.5 py-0.5 rounded font-mono ${
                  deadKeyStage === 0
                    ? 'bg-fuchsia-600 text-white'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                1. {instruction.steps[0].label}
              </span>
              <span>puis</span>
              <span
                className={`px-1.5 py-0.5 rounded font-mono ${
                  deadKeyStage === 1
                    ? 'bg-fuchsia-600 text-white'
                    : 'bg-fuchsia-100 text-fuchsia-900'
                }`}
              >
                2. {instruction.steps[1].label}
              </span>
            </div>
          )}

          {errorFlash && (
            <div
              data-testid="typing-error-banner"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-300 text-red-800 text-xs font-semibold"
            >
              Oups ! Attendu :{' '}
              <span className="font-mono font-bold px-1.5 py-0.5 bg-red-100 rounded">
                {errorFlash.expectedChar === ' ' ? 'Espace' : errorFlash.expectedChar}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {capsLockOn && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-400 text-amber-950 text-xs font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              Verr. Maj activé !
            </div>
          )}
          <span className="text-xs font-semibold text-slate-400 tabular-nums">
            {cursorIndex} / {chars.length}
          </span>
        </div>
      </div>

      {/* Single-line smooth scrolling typing track */}
      <div
        ref={viewportRef}
        className="relative w-full overflow-hidden py-3 rounded-xl bg-slate-50/70 border border-slate-100 px-4"
      >
        {hasOverflowLeft && (
          <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-slate-50 via-slate-50/80 to-transparent z-10" />
        )}
        {hasOverflowRight && (
          <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-slate-50 via-slate-50/80 to-transparent z-10" />
        )}

        <div
          ref={trackRef}
          aria-live="off"
          style={{ transform: `translateX(-${translateX}px)` }}
          className="inline-block whitespace-pre font-mono text-3xl sm:text-[34px] leading-snug select-none transition-transform duration-150 ease-out will-change-transform"
        >
          {chars.map((char, idx) => {
            const isSpace = char === ' ';

            if (idx < cursorIndex) {
              return (
                <span key={idx} className="text-emerald-600/80">
                  {char}
                </span>
              );
            }

            if (idx === cursorIndex) {
              const hasErr = Boolean(errorFlash);
              return (
                <span
                  key={idx}
                  ref={activeCharRef}
                  data-testid="current-char"
                  data-expected-char={char}
                  data-has-error={hasErr ? 'true' : 'false'}
                  className={`relative rounded-[4px] border-b-4 transition-colors ${
                    hasErr
                      ? 'bg-red-500 text-white border-red-800'
                      : 'bg-sky-200 text-slate-950 border-sky-600'
                  }`}
                >
                  {isSpace ? '␣' : char}
                </span>
              );
            }

            return (
              <span key={idx} className="text-slate-700">
                {char}
              </span>
            );
          })}
        </div>
      </div>

      {/* Slim exercise progress bar */}
      <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-sky-500 rounded-full transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
