import type {
  AvatarColor,
  ChildOverviewItem,
  ChildProfileCard,
  ChildStateResponse,
  CompleteSessionPayload,
  CompleteSessionResponse,
  DailyProgressSummary,
  HeartbeatPayload,
  KeyboardLayoutId,
  LessonProgressRecord,
  ParentCurriculumAction,
  ParentDashboardResponse,
  ParentSettingsDTO,
  StreakInfo,
  TargetedDrillResponse,
  UserProfile,
} from '@shared';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { error?: string }).error || `Erreur HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export const api = {
  getChildUsers(): Promise<{ users: ChildProfileCard[] }> {
    return requestJson('/api/child/users');
  },

  getChildState(userId?: number): Promise<ChildStateResponse> {
    const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return requestJson(`/api/child/state${q}`);
  },

  setKeyboardLayout(
    keyboard_layout: KeyboardLayoutId,
    user_id?: number
  ): Promise<{ user_id: number; keyboard_layout: KeyboardLayoutId }> {
    return requestJson('/api/child/layout', {
      method: 'PATCH',
      body: JSON.stringify({ user_id, keyboard_layout }),
    });
  },

  getTargetedDrill(userId?: number): Promise<TargetedDrillResponse> {
    const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return requestJson(`/api/child/targeted-drill${q}`);
  },

  sendHeartbeat(
    payload: HeartbeatPayload,
    keepalive = false
  ): Promise<{ today: DailyProgressSummary; streak: StreakInfo; ntfy_sent: boolean }> {
    return requestJson('/api/progress/heartbeat', {
      method: 'POST',
      body: JSON.stringify(payload),
      keepalive,
    });
  },

  completeSession(payload: CompleteSessionPayload): Promise<CompleteSessionResponse> {
    return requestJson('/api/sessions/complete', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Parent auth
  getParentAuthStatus(): Promise<{ authenticated: boolean }> {
    return requestJson('/api/parent/auth/status');
  },

  parentLogin(pin: string): Promise<{ authenticated: boolean }> {
    return requestJson('/api/parent/auth/login', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    });
  },

  parentLogout(): Promise<{ authenticated: boolean }> {
    return requestJson('/api/parent/auth/logout', {
      method: 'POST',
    });
  },

  // Parent dashboard
  getParentDashboard(userId?: number): Promise<ParentDashboardResponse> {
    const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return requestJson(`/api/parent/dashboard${q}`);
  },

  createChildProfile(payload: {
    name: string;
    avatar_color?: AvatarColor;
    keyboard_layout?: KeyboardLayoutId;
  }): Promise<{ user: UserProfile; children_overview: ChildOverviewItem[] }> {
    return requestJson('/api/parent/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateChildProfile(
    userId: number,
    payload: Partial<{
      name: string;
      avatar_color: AvatarColor;
      keyboard_layout: KeyboardLayoutId;
    }>
  ): Promise<{ user: UserProfile; children_overview: ChildOverviewItem[] }> {
    return requestJson(`/api/parent/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteChildProfile(
    userId: number
  ): Promise<{ deleted_id: number; children_overview: ChildOverviewItem[] }> {
    return requestJson(`/api/parent/users/${userId}`, {
      method: 'DELETE',
    });
  },

  updateParentSettings(
    payload: Partial<{
      user_id: number;
      parent_pin: string;
      daily_goal_minutes: number;
      min_daily_accuracy: number;
      ntfy_server_url: string;
      ntfy_topic: string;
      ntfy_token: string;
      clear_ntfy_token: boolean;
      required_days: number[];
      vacation_mode: boolean;
      child_name: string;
    }>
  ): Promise<{
    settings: ParentSettingsDTO;
    streak: StreakInfo;
    today: DailyProgressSummary;
  }> {
    return requestJson('/api/parent/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  curriculumAction(payload: {
    user_id?: number;
    action: ParentCurriculumAction;
    lesson_id?: string;
    module_id?: number;
  }): Promise<{
    user: UserProfile;
    progress: Record<string, LessonProgressRecord>;
  }> {
    return requestJson('/api/parent/curriculum/action', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  sendNtfyTest(payload?: {
    ntfy_server_url?: string;
    ntfy_topic?: string;
    ntfy_token?: string;
  }): Promise<{ ok: boolean; status?: number; url?: string; error?: string }> {
    return requestJson('/api/parent/ntfy/test', {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    });
  },
};
