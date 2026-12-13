import React from 'react';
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

  return (
    <div
      data-testid="typing-arena"
      onClick={onFocusClick}
      className="w-full max-w-4xl mx-auto bg-white rounded-2xl border-2 border-slate-200 focus-within:border-sky-500 shadow-sm p-5 sm:p-6 cursor-text transition-colors"
    >
      {/* Contextual helper bar: CapsLock warning or Dead-key multi-step guidance */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[28px] mb-3">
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

        {capsLockOn && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-400 text-amber-950 text-xs font-bold">
            <AlertTriangle className="w-3.5 h-3.5" />
            Verr. Maj activé !
          </div>
        )}
      </div>

      {/* Main monospace text display */}
      <div
        aria-live="off"
        className="font-mono text-2xl sm:text-[30px] leading-[1.7] tracking-wide break-words select-none"
      >
        {Array.from(text).map((char, idx) => {
          const isSpace = char === ' ';
          const display = isSpace ? '\u00A0' : char;

          if (idx < cursorIndex) {
            return (
              <span key={idx} className="text-emerald-700 bg-emerald-50/70 rounded-sm">
                {display}
              </span>
            );
          }

          if (idx === cursorIndex) {
            const hasErr = Boolean(errorFlash);
            return (
              <span
                key={idx}
                data-testid="current-char"
                data-expected-char={char}
                data-has-error={hasErr ? 'true' : 'false'}
                className={`inline-block rounded-md px-0.5 border-b-4 transition-colors ${
                  hasErr
                    ? 'bg-red-500 text-white border-red-800 animate-shake'
                    : 'bg-sky-200 text-slate-950 border-sky-600'
                }`}
              >
                {isSpace ? '␣' : display}
              </span>
            );
          }

          return (
            <span key={idx} className="text-slate-700">
              {display}
            </span>
          );
        })}
      </div>
    </div>
  );
};
