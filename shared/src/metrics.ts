export const LESSON_MIN_ACCURACY = 90;
export const LESSON_MIN_WPM = 12;

/**
 * Net WPM based on standard 1 word = 5 valid characters.
 * Returns 0 if activeMs is too small (< 500ms) or validChars is 0.
 */
export function calculateNetWpm(validChars: number, activeMs: number): number {
  if (validChars <= 0 || activeMs < 500) {
    return 0;
  }
  const minutes = activeMs / 60_000;
  const raw = validChars / 5 / minutes;
  return Math.round(raw * 10) / 10;
}

/**
 * Accuracy percentage: validChars / (validChars + errorChars) * 100.
 * Returns 100 if no keystrokes have been made yet.
 */
export function calculateAccuracy(validChars: number, errorChars: number): number {
  const total = validChars + errorChars;
  if (total <= 0) {
    return 100;
  }
  return Math.round((validChars / total) * 1000) / 10;
}

export function isLessonValidated(netWpm: number, accuracy: number): boolean {
  return accuracy >= LESSON_MIN_ACCURACY && netWpm >= LESSON_MIN_WPM;
}

export function formatDurationMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatDurationVerbose(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) {
    return `${seconds} s`;
  }
  if (seconds === 0) {
    return `${minutes} min`;
  }
  return `${minutes} min ${seconds} s`;
}
