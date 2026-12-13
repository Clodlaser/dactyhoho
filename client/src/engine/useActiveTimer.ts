import { useCallback, useEffect, useRef, useState } from 'react';
import type { DailyProgressSummary, SessionMode, StreakInfo } from '@shared';
import { api } from '../api/client';

export type TimerStatus = 'idle' | 'active' | 'paused_inactivity' | 'paused_blur';

const INACTIVITY_TIMEOUT_MS = 4_000;
const HEARTBEAT_INTERVAL_MS = 10_000;
const INITIAL_BURST_MS = 250;

export interface ActiveTimerOptions {
  userId?: number;
  attemptUuid: string;
  lessonId: string | null;
  mode: SessionMode;
  enabled: boolean;
  onSync?: (data: { today: DailyProgressSummary; streak: StreakInfo; ntfy_sent: boolean }) => void;
}

export function useActiveTimer({
  userId,
  attemptUuid,
  lessonId,
  mode,
  enabled,
  onSync,
}: ActiveTimerOptions) {
  const [activeMs, setActiveMs] = useState(0);
  const [status, setStatus] = useState<TimerStatus>('idle');

  const activeMsRef = useRef(0);
  const validCharsRef = useRef(0);
  const errorCharsRef = useRef(0);
  const pendingErrorsRef = useRef<Array<{ expected_char: string; typed_char: string }>>([]);

  const lastValidAtRef = useRef<number | null>(null);
  const inactivityTimerRef = useRef<number | null>(null);

  // Track last flushed values to avoid unnecessary heartbeats
  const lastFlushedRef = useRef({ activeMs: 0, validChars: 0, errorChars: 0 });
  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  const metaRef = useRef({ userId, attemptUuid, lessonId, mode, enabled });
  metaRef.current = { userId, attemptUuid, lessonId, mode, enabled };

  // Reset when attemptUuid changes (new exercise or restart)
  useEffect(() => {
    activeMsRef.current = 0;
    validCharsRef.current = 0;
    errorCharsRef.current = 0;
    pendingErrorsRef.current = [];
    lastValidAtRef.current = null;
    lastFlushedRef.current = { activeMs: 0, validChars: 0, errorChars: 0 };
    if (inactivityTimerRef.current !== null) {
      window.clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
    setActiveMs(0);
    setStatus('idle');
  }, [attemptUuid]);

  const flushHeartbeat = useCallback(async (keepalive = false) => {
    const { userId: uid, attemptUuid: uuid, lessonId: lid, mode: m } = metaRef.current;
    const curActive = activeMsRef.current;
    const curValid = validCharsRef.current;
    const curErrors = errorCharsRef.current;
    const queuedErrors = pendingErrorsRef.current;

    const hasDiff =
      curActive > lastFlushedRef.current.activeMs ||
      curValid > lastFlushedRef.current.validChars ||
      curErrors > lastFlushedRef.current.errorChars ||
      queuedErrors.length > 0;

    if (!hasDiff) return;

    const batchErrors = queuedErrors.splice(0, queuedErrors.length);
    lastFlushedRef.current = {
      activeMs: curActive,
      validChars: curValid,
      errorChars: curErrors,
    };

    try {
      const res = await api.sendHeartbeat(
        {
          user_id: uid,
          attempt_uuid: uuid,
          lesson_id: lid,
          mode: m,
          cumulative_active_ms: curActive,
          cumulative_valid_chars: curValid,
          cumulative_error_chars: curErrors,
          new_key_errors: batchErrors,
        },
        keepalive
      );
      if (!keepalive && onSyncRef.current) {
        onSyncRef.current(res);
      }
    } catch {
      // Re-queue errors if network hiccupped (non-keepalive)
      if (!keepalive && batchErrors.length > 0) {
        pendingErrorsRef.current.unshift(...batchErrors);
      }
    }
  }, []);

  const pauseTimer = useCallback(
    (reason: 'paused_inactivity' | 'paused_blur') => {
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
      lastValidAtRef.current = null;
      setStatus((prev) => (prev === 'idle' ? 'idle' : reason));
      void flushHeartbeat(reason === 'paused_blur');
    },
    [flushHeartbeat]
  );

  const recordValidKeystroke = useCallback(() => {
    if (!metaRef.current.enabled) return;

    const now = Date.now();
    let delta = INITIAL_BURST_MS;
    if (lastValidAtRef.current !== null) {
      const elapsed = now - lastValidAtRef.current;
      if (elapsed > 0 && elapsed <= INACTIVITY_TIMEOUT_MS) {
        delta = elapsed;
      }
    }

    activeMsRef.current += delta;
    validCharsRef.current += 1;
    lastValidAtRef.current = now;

    setActiveMs(activeMsRef.current);
    setStatus('active');

    if (inactivityTimerRef.current !== null) {
      window.clearTimeout(inactivityTimerRef.current);
    }
    inactivityTimerRef.current = window.setTimeout(() => {
      pauseTimer('paused_inactivity');
    }, INACTIVITY_TIMEOUT_MS);
  }, [pauseTimer]);

  const recordErrorKeystroke = useCallback((expectedChar: string, typedChar: string) => {
    if (!metaRef.current.enabled) return;
    // IMPORTANT: Never increment activeMs and never reset the inactivity timeout on errors!
    errorCharsRef.current += 1;
    pendingErrorsRef.current.push({ expected_char: expectedChar, typed_char: typedChar });
  }, []);

  const getSnapshot = useCallback(() => {
    const batchErrors = pendingErrorsRef.current.splice(0, pendingErrorsRef.current.length);
    return {
      active_ms: activeMsRef.current,
      valid_chars: validCharsRef.current,
      error_chars: errorCharsRef.current,
      new_key_errors: batchErrors,
    };
  }, []);

  const stopTimer = useCallback(() => {
    if (inactivityTimerRef.current !== null) {
      window.clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
    lastValidAtRef.current = null;
    setStatus('idle');
  }, []);

  // Periodic 10-second heartbeat to SQLite
  useEffect(() => {
    if (!enabled) return;
    const interval = window.setInterval(() => {
      void flushHeartbeat(false);
    }, HEARTBEAT_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [enabled, flushHeartbeat]);

  // Pause and persist immediately on tab switch, window blur, or page reload
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        pauseTimer('paused_blur');
      }
    };
    const handleBlur = () => {
      pauseTimer('paused_blur');
    };
    const handlePageHide = () => {
      void flushHeartbeat(true);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('pagehide', handlePageHide);
      if (inactivityTimerRef.current !== null) {
        window.clearTimeout(inactivityTimerRef.current);
      }
      void flushHeartbeat(true);
    };
  }, [pauseTimer, flushHeartbeat]);

  return {
    activeMs,
    status,
    recordValidKeystroke,
    recordErrorKeystroke,
    flushHeartbeat,
    getSnapshot,
    stopTimer,
  };
}
