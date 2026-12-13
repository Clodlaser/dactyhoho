import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  KeyRound,
  Lock,
  LogOut,
  Play,
  RotateCcw,
  Save,
  Send,
  Settings,
  Shield,
  SkipForward,
  Sliders,
  Target,
  Trash2,
  Umbrella,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  formatDurationMs,
  formatDurationVerbose,
  getLessonById,
  MODULES,
  type AvatarColor,
  type KeyboardLayoutId,
  type LessonStatus,
  type ParentCurriculumAction,
  type ParentDashboardResponse,
} from '@shared';
import { api } from '../api/client';
import { Heatmap90Days } from '../components/Heatmap90Days';
import { ProgressCharts } from '../components/ProgressCharts';
import { AVATAR_COLOR_LIST, getAvatarStyle } from '../components/avatarColors';

const WEEKDAYS = [
  { id: 1, short: 'Lun' },
  { id: 2, short: 'Mar' },
  { id: 3, short: 'Mer' },
  { id: 4, short: 'Jeu' },
  { id: 5, short: 'Ven' },
  { id: 6, short: 'Sam' },
  { id: 7, short: 'Dim' },
];

type ParentSection = 'overview' | 'curriculum' | 'stats' | 'settings';

interface ParentPageProps {
  onNavigateChild: () => void;
}

export const ParentPage: React.FC<ParentPageProps> = ({ onNavigateChild }) => {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  const [dashboard, setDashboard] = useState<ParentDashboardResponse | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<number | undefined>(undefined);
  const [activeSection, setActiveSection] = useState<ParentSection>('overview');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add child modal/form state
  const [showAddChild, setShowAddChild] = useState(false);
  const [newChildName, setNewChildName] = useState('');
  const [newChildColor, setNewChildColor] = useState<AvatarColor>('emerald');
  const [newChildLayout, setNewChildLayout] = useState<KeyboardLayoutId>('qwertz_ch');

  // Settings form state
  const [childName, setChildName] = useState('');
  const [childColor, setChildColor] = useState<AvatarColor>('sky');
  const [newPin, setNewPin] = useState('');
  const [goalMinutes, setGoalMinutes] = useState(10);
  const [minAccuracy, setMinAccuracy] = useState(85);
  const [ntfyUrl, setNtfyUrl] = useState('');
  const [ntfyTopic, setNtfyTopic] = useState('');
  const [ntfyToken, setNtfyToken] = useState('');
  const [clearNtfyToken, setClearNtfyToken] = useState(false);
  const [ntfyTestResult, setNtfyTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const loadDashboard = useCallback(async (targetUserId?: number) => {
    try {
      const data = await api.getParentDashboard(targetUserId);
      setDashboard(data);
      setSelectedUserId(data.user.id);
      setChildName(data.user.name);
      setChildColor(data.user.avatar_color);
      setGoalMinutes(data.settings.daily_goal_minutes);
      setMinAccuracy(data.settings.min_daily_accuracy);
      setNtfyUrl(data.settings.ntfy_server_url);
      setNtfyTopic(data.settings.ntfy_topic);
      setNtfyToken('');
      setClearNtfyToken(false);
    } catch (err) {
      if (err instanceof Error && err.message.includes('Authentification')) {
        setAuthenticated(false);
      }
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const res = await api.getParentAuthStatus();
        setAuthenticated(res.authenticated);
        if (res.authenticated) {
          await loadDashboard();
        }
      } finally {
        setAuthChecked(true);
      }
    })();
  }, [loadDashboard]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginBusy(true);
    try {
      await api.parentLogin(pinInput);
      setAuthenticated(true);
      setPinInput('');
      await loadDashboard();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Code PIN incorrect');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await api.parentLogout();
    setAuthenticated(false);
    setDashboard(null);
  };

  const handleSelectChild = async (userId: number) => {
    setSelectedUserId(userId);
    await loadDashboard(userId);
  };

  const handleCreateChild = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newChildName.trim();
    if (!trimmed) return;
    setBusyAction('create-child');
    try {
      const res = await api.createChildProfile({
        name: trimmed,
        avatar_color: newChildColor,
        keyboard_layout: newChildLayout,
      });
      setNewChildName('');
      setShowAddChild(false);
      await loadDashboard(res.user.id);
      showToast('ok', `Profil « ${res.user.name} » créé avec succès !`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erreur création profil');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteChild = async (userId: number, name: string) => {
    if (!window.confirm(`Supprimer définitivement le profil de ${name} et toute sa progression ?`)) {
      return;
    }
    setBusyAction(`delete-${userId}`);
    try {
      await api.deleteChildProfile(userId);
      const nextId = dashboard?.children_overview.find((c) => c.id !== userId)?.id;
      await loadDashboard(nextId);
      showToast('ok', `Profil « ${name} » supprimé.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erreur suppression');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleVacation = async () => {
    if (!dashboard) return;
    const nextVal = !dashboard.settings.vacation_mode;
    setBusyAction('vacation');
    try {
      await api.updateParentSettings({ user_id: selectedUserId, vacation_mode: nextVal });
      await loadDashboard(selectedUserId);
      showToast(
        'ok',
        nextVal ? 'Mode Vacances activé : la série est gelée.' : 'Mode Vacances désactivé.'
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erreur');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleRequiredDay = async (dayId: number) => {
    if (!dashboard) return;
    const current = new Set(dashboard.settings.required_days);
    if (current.has(dayId)) {
      current.delete(dayId);
    } else {
      current.add(dayId);
    }
    const nextDays = Array.from(current).sort((a, b) => a - b);
    setBusyAction(`day-${dayId}`);
    try {
      await api.updateParentSettings({ user_id: selectedUserId, required_days: nextDays });
      await loadDashboard(selectedUserId);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erreur');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCurriculumAction = async (
    action: ParentCurriculumAction,
    lessonId?: string,
    moduleId?: number
  ) => {
    const key = `${action}-${lessonId ?? moduleId}`;
    setBusyAction(key);
    try {
      const res = await api.curriculumAction({
        user_id: selectedUserId,
        action,
        lesson_id: lessonId,
        module_id: moduleId,
      });
      setDashboard((prev) =>
        prev
          ? {
              ...prev,
              user: res.user,
              progress: res.progress,
            }
          : prev
      );
      showToast('ok', 'Progression mise à jour.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erreur');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save-settings');
    try {
      if (selectedUserId) {
        await api.updateChildProfile(selectedUserId, {
          name: childName,
          avatar_color: childColor,
        });
      }
      await api.updateParentSettings({
        user_id: selectedUserId,
        parent_pin: newPin.trim() || undefined,
        daily_goal_minutes: goalMinutes,
        min_daily_accuracy: minAccuracy,
        ntfy_server_url: ntfyUrl,
        ntfy_topic: ntfyTopic,
        ntfy_token: ntfyToken.trim() || undefined,
        clear_ntfy_token: clearNtfyToken,
      });
      setNewPin('');
      await loadDashboard(selectedUserId);
      showToast('ok', 'Configuration enregistrée et appliquée à chaud.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Erreur de sauvegarde');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendNtfyTest = async () => {
    setBusyAction('ntfy-test');
    setNtfyTestResult(null);
    try {
      const res = await api.sendNtfyTest({
        ntfy_server_url: ntfyUrl,
        ntfy_topic: ntfyTopic,
        ntfy_token: ntfyToken.trim() || undefined,
      });
      setNtfyTestResult({
        ok: true,
        message: `Notification envoyée avec succès (HTTP ${res.status ?? 200}) vers ${res.url}`,
      });
    } catch (err) {
      setNtfyTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Échec de l’envoi ntfy',
      });
    } finally {
      setBusyAction(null);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 font-semibold">
        Vérification de session...
      </div>
    );
  }

  // PIN Login Gate
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <button
              type="button"
              onClick={onNavigateChild}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Retour enfant
            </button>
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
          </div>

          <h1 className="text-xl font-bold text-slate-900 mb-1">Espace Parent</h1>
          <p className="text-sm text-slate-500 mb-5">
            Saisissez le code PIN parental pour accéder au suivi et aux réglages.
          </p>

          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <label className="text-xs font-semibold text-slate-700" htmlFor="parent-pin-input">
              Code PIN
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="parent-pin-input"
                data-testid="parent-pin-input"
                type="password"
                inputMode="numeric"
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-mono text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
              />
            </div>

            {loginError && (
              <div
                data-testid="parent-login-error"
                className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2"
              >
                {loginError}
              </div>
            )}

            <button
              type="submit"
              data-testid="parent-login-submit"
              disabled={loginBusy || pinInput.length === 0}
              className="mt-1 w-full py-2.5 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              {loginBusy ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 font-semibold">
        Chargement du tableau de bord parent...
      </div>
    );
  }

  const renderLessonBadge = (status: LessonStatus) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3 h-3" /> Validée
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-sky-100 text-sky-800">
            <Play className="w-3 h-3" /> En cours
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
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">
                Espace Parent — Suivi de {dashboard.user.name}
              </h1>
              <p className="text-xs text-slate-500">
                Pilotage de la progression, suivi quotidien et notifications ntfy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNavigateChild}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Vue Enfant
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" />
              Déconnexion
            </button>
          </div>
        </div>

        {/* Navigation tabs */}
        <div className="max-w-6xl mx-auto px-4 pb-2.5 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'overview', label: 'Synthèse & Série', icon: Flame },
              { id: 'curriculum', label: 'Pilotage Curriculum', icon: Sliders },
              { id: 'stats', label: 'Graphiques & Journal', icon: Gauge },
              { id: 'settings', label: 'Réglages & ntfy', icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`parent-tab-${item.id}`}
                onClick={() => setActiveSection(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-colors ${
                  activeSection === item.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Toast feedback */}
      {toast && (
        <div className="max-w-6xl w-full mx-auto px-4 pt-3">
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold border ${
              toast.type === 'ok'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-900'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5 flex flex-col gap-5">
        {/* Multi-child selector & daily overview bar */}
        <section
          data-testid="parent-children-bar"
          className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Profils enfants ({dashboard.children_overview.length})
              </h2>
            </div>
            <button
              type="button"
              data-testid="btn-open-add-child"
              onClick={() => setShowAddChild((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Ajouter un enfant
            </button>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {dashboard.children_overview.map((child) => {
              const av = getAvatarStyle(child.avatar_color);
              const isSelected = child.id === dashboard.user.id;
              return (
                <button
                  key={child.id}
                  type="button"
                  data-testid={`parent-child-pill-${child.id}`}
                  data-selected={isSelected ? 'true' : 'false'}
                  onClick={() => void handleSelectChild(child.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border-2 text-left transition-all ${
                    isSelected
                      ? `${av.softBg} ${av.border} ring-2 ${av.ring} shadow-sm`
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg ${av.bg} text-white font-bold text-sm flex items-center justify-center shrink-0`}
                  >
                    {(child.name.trim()[0] || '?').toUpperCase()}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-slate-900 leading-tight">
                      {child.name}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                      <span
                        className={child.today_goal_met ? 'text-emerald-700' : 'text-slate-600'}
                      >
                        {child.today_goal_met
                          ? 'Validé ✓'
                          : `${formatDurationMs(child.today_active_ms)} / ${child.daily_goal_minutes}:00`}
                      </span>
                      <span>·</span>
                      <span className="text-orange-600">{child.current_streak} j</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {showAddChild && (
            <form
              onSubmit={handleCreateChild}
              data-testid="add-child-form"
              className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Prénom</label>
                <input
                  type="text"
                  data-testid="input-new-child-name"
                  required
                  maxLength={40}
                  value={newChildName}
                  onChange={(e) => setNewChildName(e.target.value)}
                  placeholder="Ex. Emma"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Couleur</label>
                <div className="flex items-center gap-1.5 py-1.5">
                  {AVATAR_COLOR_LIST.map((col) => {
                    const st = getAvatarStyle(col);
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setNewChildColor(col)}
                        title={st.label}
                        className={`w-6 h-6 rounded-full ${st.bg} transition-transform ${
                          newChildColor === col ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clavier</label>
                <select
                  value={newChildLayout}
                  onChange={(e) => setNewChildLayout(e.target.value as KeyboardLayoutId)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-sky-500"
                >
                  <option value="qwertz_ch">QWERTZ Suisse Romand</option>
                  <option value="azerty_fr">AZERTY Français</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  data-testid="btn-submit-add-child"
                  disabled={busyAction === 'create-child' || !newChildName.trim()}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                >
                  Créer
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddChild(false)}
                  className="py-2 px-3 rounded-xl border border-slate-300 text-slate-600 text-sm font-semibold hover:bg-slate-100"
                >
                  Annuler
                </button>
              </div>
            </form>
          )}
        </section>

        {/* SECTION 1: Overview & Streak */}
        {activeSection === 'overview' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-500 mb-1">État du jour ({dashboard.today.date})</div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold ${
                      dashboard.today.goal_met
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {dashboard.today.goal_met ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Validé
                      </>
                    ) : (
                      <>
                        <Clock className="w-4 h-4" /> En cours
                      </>
                    )}
                  </span>
                </div>
                {dashboard.today.notified_at && (
                  <p className="text-[11px] text-emerald-700 mt-2">
                    Notification ntfy envoyée à{' '}
                    {new Date(dashboard.today.notified_at).toLocaleTimeString('fr-CH', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-500 mb-1">Temps actif exact</div>
                <div className="text-2xl font-bold text-slate-900 font-mono">
                  {formatDurationMs(dashboard.today.active_ms)}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Objectif : {dashboard.today.daily_goal_minutes} min
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-500 mb-1">Vitesse moyenne du jour</div>
                <div className="text-2xl font-bold text-sky-700">
                  {Math.round(dashboard.today.avg_wpm)} MPM
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {dashboard.today.valid_chars} caractères valides
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                <div className="text-xs font-semibold text-slate-500 mb-1">Précision du jour</div>
                <div
                  className={`text-2xl font-bold ${
                    dashboard.today.avg_accuracy >= dashboard.today.min_daily_accuracy
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {Math.round(dashboard.today.avg_accuracy)} %
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Minimum requis : {dashboard.today.min_daily_accuracy} %
                </div>
              </div>
            </div>

            {/* Streak & Vacation & Required Days */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Flame className="w-5 h-5 text-orange-500" />
                  <h2 className="text-base font-bold text-slate-900">Série (Streak) & Vacances</h2>
                </div>
                <div className="flex items-baseline gap-4 mb-4">
                  <div>
                    <span className="text-3xl font-bold text-orange-600">
                      {dashboard.streak.current_streak}
                    </span>{' '}
                    <span className="text-sm font-semibold text-slate-600">jours en cours</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    Record : <strong>{dashboard.streak.longest_streak} jours</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Umbrella className="w-5 h-5 text-sky-600" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">Mode Vacances / Pause</div>
                      <div className="text-xs text-slate-500">
                        Gèle la série sans la casser pendant les congés
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-vacation-mode"
                    disabled={busyAction === 'vacation'}
                    onClick={() => void handleToggleVacation()}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                      dashboard.settings.vacation_mode ? 'bg-sky-600' : 'bg-slate-300'
                    }`}
                    role="switch"
                    aria-checked={dashboard.settings.vacation_mode}
                  >
                    <span
                      className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                        dashboard.settings.vacation_mode ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-900 mb-1">Jours obligatoires</h2>
                <p className="text-xs text-slate-500 mb-4">
                  Sélectionnez les jours attendus (Lun–Ven par défaut). Les jours décochés sont
                  optionnels et ne cassent jamais la série.
                </p>
                <div className="grid grid-cols-7 gap-2">
                  {WEEKDAYS.map((day) => {
                    const active = dashboard.settings.required_days.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => void handleToggleRequiredDay(day.id)}
                        className={`py-2.5 rounded-xl text-xs font-bold border-2 transition-colors ${
                          active
                            ? 'bg-sky-600 border-sky-700 text-white shadow-sm'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <Heatmap90Days
              days={dashboard.heatmap_90d}
              dailyGoalMinutes={dashboard.settings.daily_goal_minutes}
            />
          </>
        )}

        {/* SECTION 2: Curriculum Manager */}
        {activeSection === 'curriculum' && (
          <div data-testid="parent-curriculum-manager" className="flex flex-col gap-4">
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-sm text-sky-950">
              <strong>Pilotage en un clic :</strong> débloquez n’importe quelle leçon ou module,
              faites sauter des étapes, marquez comme validée, réinitialisez ou choisissez la
              prochaine leçon active de {dashboard.user.name}.
            </div>

            {MODULES.map((mod) => (
              <section
                key={mod.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{mod.title}</h3>
                    <p className="text-xs text-slate-500">{mod.description}</p>
                  </div>
                  <button
                    type="button"
                    data-testid={`unlock-module-${mod.id}`}
                    disabled={busyAction !== null}
                    onClick={() => void handleCurriculumAction('unlock_module', undefined, mod.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    Débloquer tout le module
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {mod.lessons.map((lesson) => {
                    const prog = dashboard.progress[lesson.id];
                    const status: LessonStatus = prog?.status ?? 'locked';
                    const isActive = dashboard.user.active_lesson_id === lesson.id;

                    return (
                      <div
                        key={lesson.id}
                        data-testid={`parent-lesson-row-${lesson.id}`}
                        data-lesson-status={status}
                        className={`px-5 py-3 flex flex-wrap items-center justify-between gap-3 ${
                          isActive ? 'bg-sky-50/50' : ''
                        }`}
                      >
                        <div className="min-w-[220px] flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-slate-400">
                              {lesson.moduleId}.{lesson.orderInModule}
                            </span>
                            <span className="font-semibold text-sm text-slate-900">
                              {lesson.title}
                            </span>
                            {renderLessonBadge(status)}
                            {isActive && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800">
                                ★ Leçon active
                              </span>
                            )}
                          </div>
                          {prog && prog.attempts > 0 && (
                            <div className="text-xs text-slate-500 mt-0.5">
                              {prog.attempts} essai(s) · Meilleur : {Math.round(prog.best_wpm)} MPM ·{' '}
                              {Math.round(prog.best_accuracy)} %
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            data-testid={`action-unlock-${lesson.id}`}
                            disabled={busyAction !== null}
                            onClick={() => void handleCurriculumAction('unlock', lesson.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 text-xs font-semibold"
                            title="Débloquer cette leçon"
                          >
                            <Unlock className="w-3 h-3" /> Débloquer
                          </button>
                          <button
                            type="button"
                            data-testid={`action-complete-${lesson.id}`}
                            disabled={busyAction !== null}
                            onClick={() => void handleCurriculumAction('complete', lesson.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold"
                            title="Marquer comme validée"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Valider
                          </button>
                          <button
                            type="button"
                            data-testid={`action-skip-${lesson.id}`}
                            disabled={busyAction !== null}
                            onClick={() => void handleCurriculumAction('skip', lesson.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-semibold"
                            title="Marquer comme sautée"
                          >
                            <SkipForward className="w-3 h-3" /> Sauter
                          </button>
                          <button
                            type="button"
                            data-testid={`action-active-${lesson.id}`}
                            disabled={busyAction !== null}
                            onClick={() => void handleCurriculumAction('set_active', lesson.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 text-xs font-semibold"
                            title="Définir comme prochaine leçon active"
                          >
                            <Play className="w-3 h-3" /> Active
                          </button>
                          <button
                            type="button"
                            data-testid={`action-reset-${lesson.id}`}
                            disabled={busyAction !== null}
                            onClick={() => void handleCurriculumAction('reset', lesson.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                            title="Réinitialiser cette leçon"
                          >
                            <RotateCcw className="w-3 h-3" /> Reset
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* SECTION 3: Charts, Top 5 errors & Session Log */}
        {activeSection === 'stats' && (
          <>
            <ProgressCharts data={dashboard.chart_30d} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Top 5 errors (7 days) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Target className="w-4 h-4 text-rose-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Top 5 des touches ratées (7 jours)
                  </h3>
                </div>
                {dashboard.top_errors_7d.length === 0 ? (
                  <p className="text-sm text-slate-400">Aucune erreur enregistrée ces 7 derniers jours.</p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {dashboard.top_errors_7d.map((item) => {
                      const maxCount = dashboard.top_errors_7d[0].count;
                      const pct = Math.max(8, Math.round((item.count / maxCount) * 100));
                      return (
                        <div key={item.char} className="flex items-center gap-3">
                          <span className="w-10 h-8 rounded-lg bg-rose-50 border border-rose-200 font-mono font-bold text-rose-900 flex items-center justify-center text-sm shrink-0">
                            {item.char === ' ' ? '␣' : item.char}
                          </span>
                          <div className="flex-1 bg-slate-100 h-5 rounded-md overflow-hidden">
                            <div
                              className="h-full bg-rose-500 rounded-md"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700 w-16 text-right">
                            {item.count} err.
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Top 5 errors (30 days) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Target className="w-4 h-4 text-amber-600" />
                  <h3 className="text-base font-bold text-slate-900">
                    Top 5 des touches ratées (30 jours)
                  </h3>
                </div>
                {dashboard.top_errors_30d.length === 0 ? (
                  <p className="text-sm text-slate-400">Aucune erreur enregistrée ces 30 derniers jours.</p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {dashboard.top_errors_30d.map((item) => {
                      const maxCount = dashboard.top_errors_30d[0].count;
                      const pct = Math.max(8, Math.round((item.count / maxCount) * 100));
                      return (
                        <div key={item.char} className="flex items-center gap-3">
                          <span className="w-10 h-8 rounded-lg bg-amber-50 border border-amber-200 font-mono font-bold text-amber-900 flex items-center justify-center text-sm shrink-0">
                            {item.char === ' ' ? '␣' : item.char}
                          </span>
                          <div className="flex-1 bg-slate-100 h-5 rounded-md overflow-hidden">
                            <div
                              className="h-full bg-amber-500 rounded-md"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-700 w-16 text-right">
                            {item.count} err.
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Session Log */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900 mb-3">Journal des séances</h3>
              {dashboard.recent_sessions.length === 0 ? (
                <p className="text-sm text-slate-400">Aucune séance enregistrée pour le moment.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2 pr-4">Date</th>
                        <th className="py-2 pr-4">Exercice</th>
                        <th className="py-2 pr-4">Temps actif</th>
                        <th className="py-2 pr-4">MPM nets</th>
                        <th className="py-2 pr-4">Précision</th>
                        <th className="py-2">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dashboard.recent_sessions.map((s) => {
                        const lesson = s.lesson_id ? getLessonById(s.lesson_id) : null;
                        return (
                          <tr key={s.id} className="text-slate-700">
                            <td className="py-2.5 pr-4 whitespace-nowrap text-xs text-slate-500">
                              {new Date(s.started_at).toLocaleString('fr-CH', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="py-2.5 pr-4 font-medium">
                              {s.mode === 'targeted'
                                ? 'Entraînement ciblé (2 min)'
                                : lesson
                                ? `M${lesson.moduleId}.${lesson.orderInModule} — ${lesson.title}`
                                : s.lesson_id || 'Exercice'}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-xs">
                              {formatDurationVerbose(s.active_ms)}
                            </td>
                            <td className="py-2.5 pr-4 font-semibold text-sky-700">
                              {Math.round(s.net_wpm)} MPM
                            </td>
                            <td className="py-2.5 pr-4 font-semibold">
                              {Math.round(s.accuracy)} %
                            </td>
                            <td className="py-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                  s.completed
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {s.completed ? 'Terminée' : 'Partielle'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* SECTION 4: Hot Settings & ntfy */}
        {activeSection === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col gap-6"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold text-slate-900">
                  Profil sélectionné ({dashboard.user.name}) & Objectifs familiaux
                </h2>
                {dashboard.children_overview.length > 1 && (
                  <button
                    type="button"
                    data-testid="btn-delete-selected-child"
                    disabled={busyAction !== null}
                    onClick={() => void handleDeleteChild(dashboard.user.id, dashboard.user.name)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Supprimer ce profil
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prénom de l’enfant
                  </label>
                  <input
                    type="text"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Couleur d’avatar
                  </label>
                  <div className="flex items-center gap-1.5 py-2">
                    {AVATAR_COLOR_LIST.map((col) => {
                      const st = getAvatarStyle(col);
                      return (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setChildColor(col)}
                          title={st.label}
                          className={`w-6 h-6 rounded-full ${st.bg} transition-transform ${
                            childColor === col
                              ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Objectif quotidien (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={goalMinutes}
                    onChange={(e) => setGoalMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Précision minimale (%)
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={minAccuracy}
                    onChange={(e) => setMinAccuracy(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nouveau code PIN (optionnel)
                  </label>
                  <input
                    type="password"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="Min. 4 caractères"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
            </div>

            <hr className="border-slate-200" />

            <div>
              <div className="flex items-center gap-2 mb-3">
                <Bell className="w-4 h-4 text-sky-600" />
                <h2 className="text-base font-bold text-slate-900">Notifications natives ntfy</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Serveur ntfy (`NTFY_SERVER_URL`)
                  </label>
                  <input
                    type="url"
                    data-testid="input-ntfy-url"
                    value={ntfyUrl}
                    onChange={(e) => setNtfyUrl(e.target.value)}
                    placeholder="https://ntfy.sh"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Topic (`NTFY_TOPIC`)
                  </label>
                  <input
                    type="text"
                    data-testid="input-ntfy-topic"
                    value={ntfyTopic}
                    onChange={(e) => setNtfyTopic(e.target.value)}
                    placeholder="richon-infra-k7x2m9"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bearer Token (`NTFY_TOKEN`, optionnel)
                  </label>
                  <input
                    type="password"
                    value={ntfyToken}
                    onChange={(e) => {
                      setNtfyToken(e.target.value);
                      if (e.target.value) setClearNtfyToken(false);
                    }}
                    placeholder={
                      dashboard.settings.ntfy_token_set
                        ? '•••••••• (configuré)'
                        : 'Optionnel'
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-sky-500"
                  />
                  {dashboard.settings.ntfy_token_set && (
                    <label className="inline-flex items-center gap-1.5 mt-1.5 text-xs text-slate-500">
                      <input
                        type="checkbox"
                        checked={clearNtfyToken}
                        onChange={(e) => setClearNtfyToken(e.target.checked)}
                      />
                      Supprimer le token enregistré
                    </label>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-testid="btn-ntfy-test"
                  disabled={busyAction !== null}
                  onClick={() => void handleSendNtfyTest()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-sky-300 bg-sky-50 text-sky-900 font-semibold text-sm hover:bg-sky-100 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {busyAction === 'ntfy-test'
                    ? 'Envoi en cours...'
                    : 'Envoyer une notification de test ntfy'}
                </button>

                {ntfyTestResult && (
                  <div
                    data-testid="ntfy-test-result"
                    data-ok={ntfyTestResult.ok ? 'true' : 'false'}
                    className={`text-xs font-semibold px-3 py-2 rounded-xl border ${
                      ntfyTestResult.ok
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-red-50 border-red-300 text-red-800'
                    }`}
                  >
                    {ntfyTestResult.message}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                data-testid="btn-save-settings"
                disabled={busyAction !== null}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                Enregistrer les paramètres
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};
