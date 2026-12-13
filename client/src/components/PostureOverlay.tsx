import React from 'react';
import { CheckCircle2, Hand } from 'lucide-react';

interface PostureOverlayProps {
  postureStep: 'f' | 'j';
  hintError: string | null;
  onFocusClick: () => void;
}

export const PostureOverlay: React.FC<PostureOverlayProps> = ({
  postureStep,
  hintError,
  onFocusClick,
}) => {
  const fDone = postureStep === 'j';

  return (
    <div
      data-testid="posture-overlay"
      onClick={onFocusClick}
      className="w-full max-w-4xl mx-auto bg-gradient-to-br from-sky-50 to-indigo-50 border-2 border-sky-300 rounded-2xl p-6 text-center shadow-sm cursor-text"
    >
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-sky-600 text-white mb-3 shadow-sm">
        <Hand className="w-6 h-6" />
      </div>

      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1">
        Position de départ : place tes index sur F et J
      </h2>
      <p className="text-sm sm:text-base text-slate-600 mb-5">
        Sens les petits repères tactiles sous tes doigts, puis tape{' '}
        <strong className="text-sky-700">F</strong> ensuite{' '}
        <strong className="text-indigo-700">J</strong> pour démarrer.
      </p>

      <div className="flex items-center justify-center gap-6 mb-3">
        <div
          data-testid="posture-key-f"
          data-done={fDone ? 'true' : 'false'}
          className={`flex flex-col items-center justify-center w-24 h-24 rounded-2xl border-2 transition-all ${
            fDone
              ? 'bg-emerald-500 border-emerald-700 text-white shadow-md scale-95'
              : 'bg-sky-600 border-sky-800 text-white shadow-lg ring-4 ring-sky-200 scale-105'
          }`}
        >
          <span className="font-mono text-3xl font-bold">F</span>
          <span className="w-6 h-1 rounded-full bg-white mt-1.5" />
          <span className="text-[11px] font-medium mt-1.5 flex items-center gap-1">
            {fDone ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" /> OK
              </>
            ) : (
              'Index G'
            )}
          </span>
        </div>

        <span className="text-2xl font-bold text-slate-400">→</span>

        <div
          data-testid="posture-key-j"
          data-done="false"
          className={`flex flex-col items-center justify-center w-24 h-24 rounded-2xl border-2 transition-all ${
            fDone
              ? 'bg-indigo-600 border-indigo-800 text-white shadow-lg ring-4 ring-indigo-200 scale-105'
              : 'bg-white border-slate-300 text-slate-400'
          }`}
        >
          <span className="font-mono text-3xl font-bold">J</span>
          <span
            className={`w-6 h-1 rounded-full mt-1.5 ${fDone ? 'bg-white' : 'bg-slate-300'}`}
          />
          <span className="text-[11px] font-medium mt-1.5">Index D</span>
        </div>
      </div>

      {hintError && (
        <p className="text-sm font-semibold text-amber-800 bg-amber-100 border border-amber-300 rounded-xl inline-block px-3 py-1.5 mt-2">
          {hintError}
        </p>
      )}
    </div>
  );
};
