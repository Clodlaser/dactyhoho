import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateAccuracy,
  calculateNetWpm,
  findKeyCodeForChar,
  getCharacterInstruction,
  type CharacterInstruction,
  type DailyProgressSummary,
  type KeyboardLayoutId,
  type SessionMode,
  type StreakInfo,
} from '@shared';
import { useActiveTimer } from './useActiveTimer';

export type EnginePhase = 'posture' | 'typing' | 'completed';

export interface ErrorFlash {
  expectedChar: string;
  typedChar: string;
  wrongKeyCode: string | null;
  id: number;
}

const SOFTWARE_DEAD_MAP: Record<string, Record<string, string>> = {
  '^': {
    a: 'â',
    e: 'ê',
    i: 'î',
    o: 'ô',
    u: 'û',
    A: 'Â',
    E: 'Ê',
    I: 'Î',
    O: 'Ô',
    U: 'Û',
  },
  '¨': {
    a: 'ä',
    e: 'ë',
    i: 'ï',
    o: 'ö',
    u: 'ü',
    A: 'Ä',
    E: 'Ë',
    I: 'Ï',
    O: 'Ö',
    U: 'Ü',
  },
  '`': {
    a: 'à',
    e: 'è',
    u: 'ù',
    A: 'À',
    E: 'È',
    U: 'Ù',
  },
};

export interface TypingEngineOptions {
  userId?: number;
  attemptUuid: string;
  text: string;
  layoutId: KeyboardLayoutId;
  lessonId: string | null;
  mode: SessionMode;
  /** Optional countdown limit in ms (120_000 for 2-minute targeted drill) */
  maxActiveMs?: number;
  onSync?: (data: { today: DailyProgressSummary; streak: StreakInfo; ntfy_sent: boolean }) => void;
  onFinish?: (result: {
    attempt_uuid: string;
    active_ms: number;
    valid_chars: number;
    error_chars: number;
    new_key_errors: Array<{ expected_char: string; typed_char: string }>;
  }) => void;
}

export function useTypingEngine({
  userId,
  attemptUuid,
  text,
  layoutId,
  lessonId,
  mode,
  maxActiveMs,
  onSync,
  onFinish,
}: TypingEngineOptions) {
  const [phase, setPhase] = useState<EnginePhase>('posture');
  const [postureStep, setPostureStep] = useState<'f' | 'j'>('f');
  const [postureHintError, setPostureHintError] = useState<string | null>(null);
  const [cursorIndex, setCursorIndex] = useState(0);
  const [validChars, setValidChars] = useState(0);
  const [errorChars, setErrorChars] = useState(0);
  const [deadKeyStage, setDeadKeyStage] = useState<0 | 1>(0);
  const [errorFlash, setErrorFlash] = useState<ErrorFlash | null>(null);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const isComposingRef = useRef(false);
  const nativeDeadKeyActiveRef = useRef(false);
  const softwareDeadKeyRef = useRef<'^' | '¨' | '`' | null>(null);
  const lastKeyDownCodeRef = useRef<string | null>(null);
  const lastKeyDownProcessedRef = useRef<{ char: string; at: number }>({ char: '', at: 0 });
  const lastCompositionEndAtRef = useRef(0);
  const lastCompositionDataRef = useRef('');
  const finishedRef = useRef(false);
  const errorFlashCounterRef = useRef(0);

  const cursorRef = useRef(0);
  const phaseRef = useRef<EnginePhase>('posture');
  const postureStepRef = useRef<'f' | 'j'>('f');
  const deadKeyStageRef = useRef<0 | 1>(0);
  const textRef = useRef(text);
  const layoutRef = useRef(layoutId);
  const onFinishRef = useRef(onFinish);

  cursorRef.current = cursorIndex;
  phaseRef.current = phase;
  postureStepRef.current = postureStep;
  deadKeyStageRef.current = deadKeyStage;
  textRef.current = text;
  layoutRef.current = layoutId;
  onFinishRef.current = onFinish;

  const timer = useActiveTimer({
    userId,
    attemptUuid,
    lessonId,
    mode,
    enabled: phase === 'typing',
    onSync,
  });

  // Reset engine state when starting a new attempt
  useEffect(() => {
    phaseRef.current = 'posture';
    postureStepRef.current = 'f';
    cursorRef.current = 0;
    deadKeyStageRef.current = 0;
    setPhase('posture');
    setPostureStep('f');
    setPostureHintError(null);
    setCursorIndex(0);
    setValidChars(0);
    setErrorChars(0);
    setDeadKeyStage(0);
    setErrorFlash(null);
    isComposingRef.current = false;
    nativeDeadKeyActiveRef.current = false;
    softwareDeadKeyRef.current = null;
    lastKeyDownProcessedRef.current = { char: '', at: 0 };
    finishedRef.current = false;
    if (inputRef.current) {
      inputRef.current.value = '';
      inputRef.current.focus();
    }
  }, [attemptUuid, text]);

  const expectedChar = cursorIndex < text.length ? text[cursorIndex] : '';

  const instruction: CharacterInstruction | null = useMemo(() => {
    if (phase === 'posture') {
      return getCharacterInstruction(layoutId, postureStep);
    }
    if (!expectedChar) return null;
    return getCharacterInstruction(layoutId, expectedChar);
  }, [phase, postureStep, expectedChar, layoutId]);

  const activeStep = useMemo(() => {
    if (!instruction) return null;
    if (instruction.steps.length === 2 && deadKeyStage === 1) {
      return instruction.steps[1];
    }
    return instruction.steps[0];
  }, [instruction, deadKeyStage]);

  const triggerFinish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    timer.stopTimer();
    setPhase('completed');
    const snap = timer.getSnapshot();
    if (onFinishRef.current) {
      onFinishRef.current({
        attempt_uuid: attemptUuid,
        ...snap,
      });
    }
  }, [attemptUuid, timer]);

  // Complete targeted drill once activeMs hits maxActiveMs (e.g. 2 min)
  useEffect(() => {
    if (phase === 'typing' && maxActiveMs && timer.activeMs >= maxActiveMs) {
      triggerFinish();
    }
  }, [phase, maxActiveMs, timer.activeMs, triggerFinish]);

  const triggerError = useCallback(
    (expected: string, typed: string, keyCodeHint: string | null) => {
      timer.recordErrorKeystroke(expected, typed);
      setErrorChars((c) => c + 1);
      errorFlashCounterRef.current += 1;
      const wrongCode = keyCodeHint ?? findKeyCodeForChar(layoutRef.current, typed);
      setErrorFlash({
        expectedChar: expected,
        typedChar: typed,
        wrongKeyCode: wrongCode,
        id: errorFlashCounterRef.current,
      });
    },
    [timer]
  );

  // Auto-clear error flash highlight after 450ms
  useEffect(() => {
    if (!errorFlash) return;
    const t = window.setTimeout(() => setErrorFlash(null), 450);
    return () => window.clearTimeout(t);
  }, [errorFlash]);

  const processCharacter = useCallback(
    (rawChar: string, keyCodeHint: string | null = null) => {
      if (!rawChar || finishedRef.current) return;

      // Phase 1: F then J posture check (update refs synchronously to avoid fast-typing races)
      if (phaseRef.current === 'posture') {
        const lower = rawChar.toLowerCase();
        if (postureStepRef.current === 'f') {
          if (lower === 'f') {
            postureStepRef.current = 'j';
            setPostureStep('j');
            setPostureHintError(null);
          } else {
            setPostureHintError('Commence par appuyer sur F avec ton index gauche.');
          }
        } else {
          if (lower === 'j') {
            phaseRef.current = 'typing';
            setPostureHintError(null);
            setPhase('typing');
          } else {
            setPostureHintError('Maintenant appuie sur J avec ton index droit.');
          }
        }
        return;
      }

      if (phaseRef.current !== 'typing') return;

      const curText = textRef.current;
      const idx = cursorRef.current;
      if (idx >= curText.length) return;

      const expected = curText[idx];
      const instr = getCharacterInstruction(layoutRef.current, expected);

      // Software dead-key fallback (for keyboards/tests sending literal '^', '¨', '`')
      if (softwareDeadKeyRef.current) {
        const deadSym = softwareDeadKeyRef.current;
        softwareDeadKeyRef.current = null;
        deadKeyStageRef.current = 0;
        setDeadKeyStage(0);
        const composed = SOFTWARE_DEAD_MAP[deadSym]?.[rawChar];
        if (composed) {
          rawChar = composed;
        }
      } else if (
        instr &&
        instr.steps.length === 2 &&
        deadKeyStageRef.current === 0 &&
        instr.steps[0].deadKeySymbol === rawChar
      ) {
        softwareDeadKeyRef.current = rawChar as '^' | '¨' | '`';
        deadKeyStageRef.current = 1;
        setDeadKeyStage(1);
        return;
      }

      // Reset native dead key state once a resolved character arrives
      nativeDeadKeyActiveRef.current = false;
      deadKeyStageRef.current = 0;
      setDeadKeyStage(0);

      if (rawChar === expected) {
        timer.recordValidKeystroke();
        setValidChars((c) => c + 1);
        setErrorFlash(null);
        const nextIdx = idx + 1;
        cursorRef.current = nextIdx;
        setCursorIndex(nextIdx);
        if (nextIdx >= curText.length) {
          triggerFinish();
        }
      } else {
        triggerError(expected, rawChar, keyCodeHint);
      }
    },
    [timer, triggerError, triggerFinish]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.getModifierState) {
        setCapsLockOn(e.getModifierState('CapsLock'));
      }

      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      const ignored = new Set([
        'Shift',
        'Control',
        'Alt',
        'Meta',
        'CapsLock',
        'Tab',
        'Escape',
        'Backspace',
        'Delete',
        'Enter',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
        'PageUp',
        'PageDown',
      ]);

      if (ignored.has(e.key)) {
        if (e.key === 'Backspace' || e.key === 'Tab') {
          e.preventDefault();
        }
        return;
      }

      lastKeyDownCodeRef.current = e.code || null;

      // Handle native OS Dead Key (e.g. ^ or ¨ on Swiss/French layouts)
      if (e.key === 'Dead') {
        if (phaseRef.current === 'typing') {
          const expected = textRef.current[cursorRef.current];
          const instr = expected ? getCharacterInstruction(layoutRef.current, expected) : null;
          if (instr && instr.steps.length === 2 && deadKeyStageRef.current === 0) {
            nativeDeadKeyActiveRef.current = true;
            deadKeyStageRef.current = 1;
            setDeadKeyStage(1);
          }
        }
        // Let the browser natively compose the next vowel into compositionend / input
        return;
      }

      // Prevent page scroll on Space
      if (e.key === ' ') {
        e.preventDefault();
        lastKeyDownProcessedRef.current = { char: ' ', at: Date.now() };
        processCharacter(' ', 'Space');
        return;
      }

      // If currently composing or waiting on native OS dead-key, let browser emit compositionend/input
      if (isComposingRef.current || nativeDeadKeyActiveRef.current || e.key === 'Process') {
        return;
      }

      // Single printable character via keydown: handle directly and preventDefault to keep input clean
      if (e.key.length === 1) {
        e.preventDefault();
        lastKeyDownProcessedRef.current = { char: e.key, at: Date.now() };
        processCharacter(e.key, e.code || null);
      }
    },
    [processCharacter]
  );

  const handleCompositionStart = useCallback(() => {
    isComposingRef.current = true;
    if (phaseRef.current === 'typing') {
      const expected = textRef.current[cursorRef.current];
      const instr = expected ? getCharacterInstruction(layoutRef.current, expected) : null;
      if (instr && instr.steps.length === 2) {
        setDeadKeyStage(1);
      }
    }
  }, []);

  const handleCompositionUpdate = useCallback((e: React.CompositionEvent<HTMLInputElement>) => {
    if (e.data && (e.data === '^' || e.data === '¨' || e.data === '`')) {
      setDeadKeyStage(1);
    }
  }, []);

  const handleCompositionEnd = useCallback(
    (e: React.CompositionEvent<HTMLInputElement>) => {
      isComposingRef.current = false;
      nativeDeadKeyActiveRef.current = false;
      const data = e.data || '';
      if (inputRef.current) {
        inputRef.current.value = '';
      }
      if (data.length > 0) {
        lastCompositionEndAtRef.current = Date.now();
        lastCompositionDataRef.current = data;
        for (const ch of Array.from(data)) {
          processCharacter(ch, lastKeyDownCodeRef.current);
        }
      }
    },
    [processCharacter]
  );

  const handleInput = useCallback(
    (e: React.FormEvent<HTMLInputElement>) => {
      if (isComposingRef.current) return;
      const el = e.currentTarget;
      const val = el.value;
      if (!val) return;
      el.value = '';

      // Deduplicate when browsers fire both compositionend and input for the same composed char
      if (
        val === lastCompositionDataRef.current &&
        Date.now() - lastCompositionEndAtRef.current < 80
      ) {
        lastCompositionDataRef.current = '';
        return;
      }

      // Deduplicate if keydown already processed the exact same character moments ago
      if (
        val === lastKeyDownProcessedRef.current.char &&
        Date.now() - lastKeyDownProcessedRef.current.at < 80
      ) {
        lastKeyDownProcessedRef.current = { char: '', at: 0 };
        return;
      }

      for (const ch of Array.from(val)) {
        processCharacter(ch, lastKeyDownCodeRef.current);
      }
    },
    [processCharacter]
  );

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  // Keep keyboard capture responsive even if user clicks outside the text box
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'completed') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        target !== inputRef.current &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (document.activeElement !== inputRef.current && inputRef.current) {
        inputRef.current.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown, true);
  }, []);

  const netWpm = calculateNetWpm(validChars, timer.activeMs);
  const accuracy = calculateAccuracy(validChars, errorChars);

  return {
    inputRef,
    phase,
    postureStep,
    postureHintError,
    cursorIndex,
    expectedChar,
    instruction,
    activeStep,
    deadKeyStage,
    validChars,
    errorChars,
    netWpm,
    accuracy,
    activeMs: timer.activeMs,
    timerStatus: timer.status,
    errorFlash,
    capsLockOn,
    focusInput,
    flushHeartbeat: timer.flushHeartbeat,
    inputHandlers: {
      onKeyDown: handleKeyDown,
      onCompositionStart: handleCompositionStart,
      onCompositionUpdate: handleCompositionUpdate,
      onCompositionEnd: handleCompositionEnd,
      onInput: handleInput,
    },
  };
}
