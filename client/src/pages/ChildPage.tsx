import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  Keyboard,
  Lock,
  PauseCircle,
  Play,
  RotateCcw,
  Shield,
  SkipForward,
  Sparkles,
  Target,
  Trophy,
  Umbrella,
  Users,
} from 'lucide-react';
import {
  ALL_LESSONS,
  formatDurationMs,
  getLessonById,
  getLessonTextForLayout,
  LESSON_MIN_ACCURACY,
  LESSON_MIN_WPM,
  MODULES,
  type ChildProfileCard,
  type ChildStateResponse,
  type CompleteSessionResponse,
  type KeyboardLayoutId,
  type LessonDefinition,
  type LessonStatus,
  type SessionMode,
  type TargetedDrillResponse,
} from '@shared';
import { api } from '../api/client';
import { useTypingEngine } from '../engine/useTypingEngine';
import { VirtualKeyboard } from '../components/VirtualKeyboard';
import { HandGuide } from '../components/HandGuide';
import { PostureOverlay } from '../components/PostureOverlay';
import { TypingArena } from '../components/TypingArena';
import { getAvatarStyle } from '../components/avatarColors';

type ChildTab = 'practice' | 'curriculum';

const STORAGE_USER_KEY = 'dactylo_selected_user_id';

function generateAttemptUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `att-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface ChildPageProps {
  onNavigateParent: () => void;
}

export const ChildPage: React.FC<ChildPageProps> = ({ onNavigateParent }) => {
  const [profiles, setProfiles] = useState<ChildProfileCard[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_USER_KEY);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isInteger(parsed) && parsed > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });
  const [showProfilePicker, setShowProfilePicker] = useState(false);

  const [state, setState] = useState<ChildStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [tab, setTab] = useState<ChildTab>('practice');
  const [mode, setMode] = useState<SessionMode>('lesson');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('m1-l1');
  const [targetedDrill, setTargetedDrill] = useState<TargetedDrillResponse | null>(null);
  const [attemptUuid, setAttemptUuid] = useState<string>(() => generateAttemptUuid());
  const [completionResult, setCompletionResult] = useState<CompleteSessionResponse | null>(null);

  const loadState = useCallback(
    async (userIdToLoad?: number, syncSelectedLesson = false) => {
      try {
        const data = await api.getChildState(userIdToLoad);
        setState(data);
        setProfiles(data.users);
        setSelectedUserId(data.user.id);
        if (syncSelectedLesson) {
          setSelectedLessonId(data.user.active_lesson_id || ALL_LESSONS[0].id);
        }
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur de chargement');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Initial bootstrap: check available child profiles
  useEffect(() => {
    void (async () => {
      try {
        const { users } = await api.getChildUsers();
        setProfiles(users);
        if (users.length <= 1) {
          const singleId = users[0]?.id;
          setShowProfilePicker(false);
          await loadState(singleId, true);
        } else if (selectedUserId && users.some((u) => u.id === selectedUserId)) {
          setShowProfilePicker(false);
          await loadState(selectedUserId, true);
        } else {
          // Multiple children & no saved selection yet: show cheerful profile picker
          setShowProfilePicker(true);
          setLoading(false);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur de chargement');
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectProfile = async (userId: number) => {
    try {
      window.localStorage.setItem(STORAGE_USER_KEY, String(userId));
    } catch {
      // ignore
    }
    setLoading(true);
    setShowProfilePicker(false);
    setMode('lesson');
    setTab('practice');
    setCompletionResult(null);
    setAttemptUuid(generateAttemptUuid());
    await loadState(userId, true);
  };

  const handleOpenProfilePicker = async () => {
    try {
      const { users } = await api.getChildUsers();
      setProfiles(users);
    } catch {
      // keep existing profiles list
    }
    setShowProfilePicker(true);
  };

  const layoutId: KeyboardLayoutId = state?.user.keyboard_layout ?? 'qwertz_ch';
  const currentLesson: LessonDefinition = useMemo(
    () => getLessonById(selectedLessonId) ?? ALL_LESSONS[0],
    [selectedLessonId]
  );

  const exerciseText = useMemo(() => {
    if (mode === 'targeted' && targetedDrill) {
      return targetedDrill.text;
    }
    return getLessonTextForLayout(currentLesson, layoutId);
  }, [mode, targetedDrill, currentLesson, layoutId]);

  const handleSessionFinish = useCallback(
    async (snap: {
      attempt_uuid: string;
      active_ms: number;
      valid_chars: number;
      error_chars: number;
      new_key_errors: Array<{ expected_char: string; typed_char: string }>;
    }) => {
      try {
        const res = await api.completeSession({
          user_id: state?.user.id,
          attempt_uuid: snap.attempt_uuid,
          lesson_id: mode === 'lesson' ? currentLesson.id : null,
          mode,
          cumulative_active_ms: snap.active_ms,
          cumulative_valid_chars: snap.valid_chars,
          cumulative_error_chars: snap.error_chars,
          new_key_errors: snap.new_key_errors,
          completed: true,
        });
        setCompletionResult(res);
        await loadState(state?.user.id, false);
      } catch (err) {
        console.error('Erreur sauvegarde fin séance:', err);
      }
    },
    [state?.user.id, mode, currentLesson.id, loadState]
  );

  const engine = useTypingEngine({
    userId: state?.user.id,
    attemptUuid,
    text: exerciseText,
    layoutId,
    lessonId: mode === 'lesson' ? currentLesson.id : null,
    mode,
    maxActiveMs: mode === 'targeted' ? 120_000 : undefined,
    onSync: (syncData) => {
      setState((prev) =>
        prev
          ? {
              ...prev,
              today: syncData.today,
              streak: syncData.streak,
            }
          : prev
      );
    },
    onFinish: handleSessionFinish,
  });

  const startLesson = (lessonId: string) => {
    setActionError(null);
    setMode('lesson');
    setSelectedLessonId(lessonId);
    setCompletionResult(null);
    setAttemptUuid(generateAttemptUuid());
    setTab('practice');
  };

  const openCurrentLesson = () => {
    setActionError(null);
    if (mode !== 'lesson') {
      setMode('lesson');
      setCompletionResult(null);
      setAttemptUuid(generateAttemptUuid());
    }
    setTab('practice');
  };

  const restartCurrent = () => {
    setActionError(null);
    setCompletionResult(null);
    setAttemptUuid(generateAttemptUuid());
  };

  const startTargetedDrill = async () => {
    setActionError(null);
    try {
      const drill = await api.getTargetedDrill(state?.user.id);
      setTargetedDrill(drill);
      setMode('targeted');
      setCompletionResult(null);
      setAttemptUuid(generateAttemptUuid());
      setTab('practice');
    } catch (err) {
      setActionError(
        err instanceof Error
          ? `Impossible de lancer l’entraînement ciblé : ${err.message}`
          : 'Impossible de générer l’entraînement ciblé'
      );
    }
  };

  const handleLayoutChange = async (newLayout: KeyboardLayoutId) => {
    try {
      await api.setKeyboardLayout(newLayout, state?.user.id);
      setState((prev) =>
        prev ? { ...prev, user: { ...prev.user, keyboard_layout: newLayout } } : prev
      );
      engine.focusInput();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-600 font-semibold">Chargement de ton espace dactylo...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white border border-red-200 rounded-2xl p-6 max-w-md text-center shadow-sm">
          <p className="text-red-700 font-semibold mb-3">{error}</p>
          <button
            onClick={() => void loadState(selectedUserId ?? undefined, true)}
            className="px-4 py-2 rounded-xl bg-sky-600 text-white font-semibold hover:bg-sky-700"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  // Cheerful Profile Picker when multiple children exist
  if (showProfilePicker && profiles.length >= 2) {
    return (
      <div
        data-testid="profile-picker"
        className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6"
      >
        <div className="w-full max-w-3xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-sm">
                <Keyboard className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Qui s’entraîne aujourd’hui ?</h1>
                <p className="text-sm text-slate-500">Choisis ton prénom pour démarrer ta séance</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onNavigateParent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-semibold"
            >
              <Shield className="w-4 h-4" />
              Espace Parent
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {profiles.map((p) => {
              const av = getAvatarStyle(p.avatar_color);
              const initial = (p.name.trim()[0] || '?').toUpperCase();
              const goalMs = Math.max(1, p.daily_goal_minutes * 60_000);
              const pct = Math.min(100, Math.round((p.today_active_ms / goalMs) * 100));

              return (
                <button
                  key={p.id}
                  type="button"
                  data-testid={`profile-card-${p.id}`}
                  onClick={() => void handleSelectProfile(p.id)}
                  className={`text-left bg-white rounded-2xl border-2 ${av.border} hover:shadow-md hover:scale-[1.02] transition-all p-5 flex flex-col gap-3`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl ${av.bg} text-white font-bold text-xl flex items-center justify-center shadow-sm shrink-0`}
                    >
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <div className="text-lg font-bold text-slate-900 truncate">{p.name}</div>
                      <div className="text-xs text-slate-500">
                        {p.completed_lessons_count} leçon{p.completed_lessons_count > 1 ? 's' : ''} validée
                        {p.completed_lessons_count > 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>

                  <div className="w-full">
                    <div className="flex items-center justify-between text-xs font-semibold mb-1">
                      <span className={p.today_goal_met ? 'text-emerald-700' : 'text-slate-600'}>
                        {p.today_goal_met
                          ? 'Séance validée ✓'
                          : `${formatDurationMs(p.today_active_ms)} / ${p.daily_goal_minutes}:00`}
                      </span>
                      <span className="inline-flex items-center gap-1 text-orange-600">
                        <Flame className="w-3.5 h-3.5" /> {p.current_streak} j
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          p.today_goal_met ? 'bg-emerald-500' : av.bg
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (!state) {
    return null;
  }

  const userAvatar = getAvatarStyle(state.user.avatar_color);

  const goalMs = state.today.daily_goal_minutes * 60_000;
  // Combine persisted today active_ms + any unsynced active time from current attempt for live bar feel
  const displayedTodayMs = Math.max(state.today.active_ms, engine.activeMs);
  const dailyPct = Math.min(100, Math.round((displayedTodayMs / Math.max(1, goalMs)) * 100));

  const renderStatusBadge = (status: LessonStatus) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> Validée
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">
            <Play className="w-3 h-3" /> Disponible
          </span>
        );
      case 'skipped':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            <SkipForward className="w-3 h-3" /> Sautée
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500">
            <Lock className="w-3 h-3" /> Verrouillée
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top navigation & daily goal bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl ${userAvatar.bg} text-white flex items-center justify-center shadow-sm font-bold text-base`}
            >
              {profiles.length >= 2 ? (
                (state.user.name.trim()[0] || 'D').toUpperCase()
              ) : (
                <Keyboard className="w-5 h-5" />
              )}
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">Dactylo</h1>
              <p data-testid="child-greeting" className="text-xs text-slate-500">
                Bonjour {state.user.name} !
              </p>
            </div>
            {profiles.length >= 2 && (
              <button
                type="button"
                data-testid="btn-switch-profile"
                onClick={() => void handleOpenProfilePicker()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                title="Changer de profil enfant"
              >
                <Users className="w-3.5 h-3.5" />
                Changer
              </button>
            )}
          </div>

          {/* Daily Goal Progress */}
          <div
            data-testid="daily-progress-card"
            className="flex-1 max-w-sm min-w-[220px] bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2"
          >
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="text-slate-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-600" />
                Objectif du jour
              </span>
              <span
                data-testid="daily-active-time"
                className={state.today.goal_met ? 'text-emerald-700' : 'text-slate-800'}
              >
                {formatDurationMs(state.today.active_ms)} / {state.today.daily_goal_minutes}:00
                {state.today.goal_met && ' ✓'}
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  state.today.goal_met ? 'bg-emerald-500' : 'bg-sky-500'
                }`}
                style={{ width: `${dailyPct}%` }}
              />
            </div>
          </div>

          {/* Right badges + Layout selector + Parent button */}
          <div className="flex items-center gap-2 flex-wrap">
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-800 text-xs font-bold"
              title="Série de jours validés"
            >
              <Flame className="w-4 h-4 text-orange-500" />
              <span>
                {state.streak.current_streak} j
              </span>
              {state.streak.vacation_mode && (
                <span className="inline-flex items-center gap-0.5 ml-1 px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px]">
                  <Umbrella className="w-3 h-3" /> Pause
                </span>
              )}
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold">
              <button
                type="button"
                data-testid="layout-btn-qwertz"
                onClick={() => void handleLayoutChange('qwertz_ch')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  layoutId === 'qwertz_ch'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                QWERTZ CH
              </button>
              <button
                type="button"
                data-testid="layout-btn-azerty"
                onClick={() => void handleLayoutChange('azerty_fr')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  layoutId === 'azerty_fr'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                AZERTY FR
              </button>
            </div>

            <button
              type="button"
              onClick={onNavigateParent}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors"
            >
              <Shield className="w-3.5 h-3.5" />
              Espace Parent
            </button>
          </div>
        </div>

        {/* Sub-nav bar */}
        <div className="max-w-6xl mx-auto px-4 pb-2.5 flex items-center gap-2">
          <button
            type="button"
            data-testid="tab-practice"
            onClick={openCurrentLesson}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-colors ${
              tab === 'practice' && mode === 'lesson'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Play className="w-4 h-4" />
            Exercice en cours
          </button>

          <button
            type="button"
            data-testid="tab-curriculum"
            onClick={() => setTab('curriculum')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-colors ${
              tab === 'curriculum'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Parcours (6 modules)
          </button>

          <button
            type="button"
            data-testid="btn-targeted-drill"
            onClick={() => void startTargetedDrill()}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-colors ${
              tab === 'practice' && mode === 'targeted'
                ? 'bg-fuchsia-600 text-white shadow-sm'
                : 'bg-fuchsia-50 text-fuchsia-800 border border-fuchsia-200 hover:bg-fuchsia-100'
            }`}
          >
            <Target className="w-4 h-4" />
            Entraînement ciblé (2 min)
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5">
        {actionError && (
          <div
            role="alert"
            className="max-w-4xl mx-auto mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-semibold flex items-center justify-between gap-3"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-xs px-2.5 py-1 rounded-lg bg-white border border-red-200 hover:bg-red-100"
            >
              Fermer
            </button>
          </div>
        )}
        {tab === 'practice' ? (
          <div className="flex flex-col gap-4">
            {/* Hidden keyboard capture input */}
            <input
              ref={engine.inputRef}
              type="text"
              data-testid="typing-input"
              aria-label="Zone de saisie clavier"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className="sr-only"
              {...engine.inputHandlers}
            />

            {/* Lesson header & live metrics strip */}
            <div className="w-full max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm">
              <div>
                {mode === 'lesson' ? (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md">
                        Module {currentLesson.moduleId} · Leçon {currentLesson.orderInModule}
                      </span>
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        {currentLesson.title}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {layoutId === 'azerty_fr' && currentLesson.azertySubtitle
                        ? currentLesson.azertySubtitle
                        : currentLesson.subtitle}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-fuchsia-700 bg-fuchsia-50 px-2 py-0.5 rounded-md">
                        Entraînement ciblé · 2 min
                      </span>
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        Touches ciblées :{' '}
                        {targetedDrill?.target_chars.map((c, i) => (
                          <span
                            key={i}
                            className="inline-block font-mono mx-0.5 px-1.5 py-0.5 bg-fuchsia-100 text-fuchsia-900 rounded"
                          >
                            {c === ' ' ? '␣' : c}
                          </span>
                        ))}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {targetedDrill?.source === 'errors_7d'
                        ? 'Basé sur tes 3 touches les plus ratées des 7 derniers jours.'
                        : 'Séance spéciale sur les touches de ta leçon en cours.'}
                    </p>
                  </>
                )}
              </div>

              {/* Live Metrics */}
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                <div
                  data-testid="live-timer-box"
                  data-timer-status={engine.timerStatus}
                  data-active-ms={engine.activeMs}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                    engine.timerStatus === 'active'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : engine.timerStatus === 'paused_inactivity' ||
                        engine.timerStatus === 'paused_blur'
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  {engine.timerStatus === 'paused_inactivity' ||
                  engine.timerStatus === 'paused_blur' ? (
                    <PauseCircle className="w-4 h-4 text-amber-600" />
                  ) : (
                    <Clock className="w-4 h-4" />
                  )}
                  <span data-testid="live-timer-text" className="font-mono text-sm">
                    {mode === 'targeted'
                      ? formatDurationMs(Math.max(0, 120_000 - engine.activeMs))
                      : formatDurationMs(engine.activeMs)}
                  </span>
                  <span className="text-[10px] uppercase tracking-wide ml-0.5">
                    {engine.timerStatus === 'active'
                      ? 'Actif'
                      : engine.timerStatus === 'paused_inactivity'
                      ? 'Pause'
                      : engine.timerStatus === 'paused_blur'
                      ? 'Pause'
                      : 'Prêt'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800">
                  <Gauge className="w-4 h-4 text-sky-600" />
                  <span data-testid="live-wpm">{Math.round(engine.netWpm)}</span>
                  <span className="text-slate-500 font-medium">MPM</span>
                </div>

                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800">
                  <Award className="w-4 h-4 text-emerald-600" />
                  <span data-testid="live-accuracy">{Math.round(engine.accuracy)} %</span>
                </div>

                <div
                  data-testid="live-errors"
                  className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
                >
                  Erreurs : <span className={engine.errorChars > 0 ? 'text-red-600' : ''}>{engine.errorChars}</span>
                </div>

                <button
                  type="button"
                  onClick={restartCurrent}
                  title="Recommencer l'exercice"
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Center Panel: Posture Check OR Typing Arena OR Completion Summary */}
            {engine.phase === 'posture' && (
              <PostureOverlay
                postureStep={engine.postureStep}
                hintError={engine.postureHintError}
                onFocusClick={engine.focusInput}
              />
            )}

            {engine.phase === 'typing' && (
              <TypingArena
                text={exerciseText}
                cursorIndex={engine.cursorIndex}
                instruction={engine.instruction}
                deadKeyStage={engine.deadKeyStage}
                errorFlash={engine.errorFlash}
                capsLockOn={engine.capsLockOn}
                onFocusClick={engine.focusInput}
              />
            )}

            {engine.phase === 'completed' && (
              <div
                data-testid="completion-card"
                className="w-full max-w-4xl mx-auto bg-white rounded-2xl border-2 border-emerald-300 shadow-sm p-6 text-center"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 mb-3">
                  {completionResult?.lesson_validated || mode === 'targeted' ? (
                    <Trophy className="w-8 h-8" />
                  ) : (
                    <Sparkles className="w-8 h-8" />
                  )}
                </div>

                <h2 className="text-2xl font-bold text-slate-900 mb-1">
                  {mode === 'targeted'
                    ? 'Super entraînement ciblé terminé !'
                    : completionResult?.lesson_validated
                    ? 'Bravo ! Leçon validée !'
                    : 'Bien joué ! Continue de t’entraîner !'}
                </h2>

                {mode === 'lesson' && !completionResult?.lesson_validated && (
                  <p className="text-sm text-slate-600 mb-4">
                    Pour valider automatiquement la leçon, vise au moins{' '}
                    <strong>{LESSON_MIN_ACCURACY} %</strong> de précision et{' '}
                    <strong>{LESSON_MIN_WPM} MPM</strong>.
                  </p>
                )}

                <div className="grid grid-cols-3 gap-3 max-w-md mx-auto my-5">
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <div className="text-xs text-slate-500">Vitesse nette</div>
                    <div className="text-xl font-bold text-sky-700">
                      {Math.round(completionResult?.net_wpm ?? engine.netWpm)} MPM
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <div className="text-xs text-slate-500">Précision</div>
                    <div className="text-xl font-bold text-emerald-700">
                      {Math.round(completionResult?.accuracy ?? engine.accuracy)} %
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <div className="text-xs text-slate-500">Temps actif</div>
                    <div className="text-xl font-bold text-slate-800">
                      {formatDurationMs(engine.activeMs)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={restartCurrent}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold hover:bg-slate-100"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Recommencer
                  </button>

                  {mode === 'lesson' && completionResult?.next_lesson_id && (
                    <button
                      type="button"
                      onClick={() => startLesson(completionResult.next_lesson_id!)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-sm"
                    >
                      <Play className="w-4 h-4" />
                      Leçon suivante
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Virtual Keyboard & Hand Guide */}
            {engine.phase !== 'completed' && (
              <>
                <VirtualKeyboard
                  layoutId={layoutId}
                  activeStep={engine.activeStep}
                  wrongKeyCode={engine.errorFlash?.wrongKeyCode ?? null}
                  postureStep={engine.phase === 'posture' ? engine.postureStep : null}
                />
                <HandGuide activeStep={engine.activeStep} />
              </>
            )}
          </div>
        ) : (
          /* Curriculum Browser (6 Modules) */
          <div data-testid="curriculum-view" className="flex flex-col gap-5">
            {MODULES.map((mod) => (
              <section
                key={mod.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5"
              >
                <div className="mb-3">
                  <h2 className="text-lg font-bold text-slate-900">{mod.title}</h2>
                  <p className="text-sm text-slate-500">{mod.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {mod.lessons.map((lesson) => {
                    const prog = state.progress[lesson.id];
                    const status: LessonStatus = prog?.status ?? 'locked';
                    const isLocked = status === 'locked';
                    const isActive = state.user.active_lesson_id === lesson.id;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        data-testid={`lesson-card-${lesson.id}`}
                        data-lesson-status={status}
                        disabled={isLocked}
                        onClick={() => startLesson(lesson.id)}
                        className={`text-left rounded-xl border-2 p-3.5 transition-all ${
                          isLocked
                            ? 'bg-slate-50 border-slate-200 opacity-65 cursor-not-allowed'
                            : isActive
                            ? 'bg-sky-50/70 border-sky-400 hover:border-sky-600 shadow-sm'
                            : 'bg-white border-slate-200 hover:border-sky-400 hover:shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-bold text-slate-500">
                            Leçon {lesson.moduleId}.{lesson.orderInModule}
                          </span>
                          {renderStatusBadge(status)}
                        </div>
                        <div className="font-bold text-sm text-slate-900 mb-1">
                          {lesson.title}
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500 mt-2">
                          <span>
                            {prog && prog.attempts > 0
                              ? `Record : ${Math.round(prog.best_wpm)} MPM · ${Math.round(prog.best_accuracy)} %`
                              : isActive
                              ? 'Prochaine leçon recommandée'
                              : lesson.focusKeys.slice(0, 5).join(' ')}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
