export type KeyboardLayoutId = 'qwertz_ch' | 'azerty_fr';

export type LessonStatus = 'locked' | 'in_progress' | 'completed' | 'skipped';

export type SessionMode = 'lesson' | 'targeted';

export type FingerId =
  | 'left_pinky'
  | 'left_ring'
  | 'left_middle'
  | 'left_index'
  | 'right_index'
  | 'right_middle'
  | 'right_ring'
  | 'right_pinky'
  | 'thumb';

export type HandSide = 'left' | 'right' | 'both';

export interface KeyDefinition {
  code: string;
  label: string;
  shiftLabel?: string;
  char?: string;
  shiftChar?: string;
  deadKey?: '^' | '¨' | '`' | '~';
  shiftDeadKey?: '^' | '¨' | '`' | '~';
  finger: FingerId;
  hand: HandSide;
  width?: number; // in key units (default 1)
  isHomeKey?: boolean; // F or J tactile bump
  isModifier?: boolean;
}

export interface KeystrokeStep {
  code: string;
  label: string;
  finger: FingerId;
  hand: HandSide;
  shiftCode: 'ShiftLeft' | 'ShiftRight' | null;
  shiftFinger: 'left_pinky' | 'right_pinky' | null;
  isDeadKey?: boolean;
  deadKeySymbol?: string;
}

export interface CharacterInstruction {
  char: string;
  steps: KeystrokeStep[];
  /** Human hint for multi-step characters like '^ + e' */
  hint?: string;
}

export interface LessonDefinition {
  id: string;
  moduleId: number;
  orderInModule: number;
  globalOrder: number;
  title: string;
  subtitle: string;
  focusKeys: string[];
  text: string;
  /** Optional AZERTY-specific adaptation if keys differ significantly */
  azertyText?: string;
  azertySubtitle?: string;
  azertyFocusKeys?: string[];
}

export interface ModuleDefinition {
  id: number;
  title: string;
  description: string;
  lessons: LessonDefinition[];
}

export interface LessonProgressRecord {
  lesson_id: string;
  status: LessonStatus;
  best_wpm: number;
  best_accuracy: number;
  attempts: number;
  completed_at: string | null;
  updated_at: string;
}

export interface DailyProgressSummary {
  date: string;
  active_ms: number;
  valid_chars: number;
  error_chars: number;
  avg_wpm: number;
  avg_accuracy: number;
  goal_met: boolean;
  notified_at: string | null;
  daily_goal_minutes: number;
  min_daily_accuracy: number;
}

export interface StreakInfo {
  current_streak: number;
  longest_streak: number;
  vacation_mode: boolean;
  required_days: number[]; // ISO 1 (Mon) .. 7 (Sun)
  today_is_required: boolean;
}

export type AvatarColor = 'sky' | 'emerald' | 'violet' | 'amber' | 'rose' | 'indigo';

export interface UserProfile {
  id: number;
  name: string;
  avatar_color: AvatarColor;
  keyboard_layout: KeyboardLayoutId;
  active_lesson_id: string;
}

export interface ChildProfileCard extends UserProfile {
  today_active_ms: number;
  today_goal_met: boolean;
  daily_goal_minutes: number;
  current_streak: number;
  completed_lessons_count: number;
}

export interface ChildOverviewItem extends ChildProfileCard {
  today_avg_wpm: number;
  today_avg_accuracy: number;
}

export interface ChildStateResponse {
  user: UserProfile;
  users: ChildProfileCard[];
  today: DailyProgressSummary;
  streak: StreakInfo;
  progress: Record<string, LessonProgressRecord>;
  top_errors_7d: Array<{ char: string; count: number }>;
}

export interface TargetedDrillResponse {
  target_chars: string[];
  text: string;
  duration_seconds: number;
  source: 'errors_7d' | 'fallback';
}

export interface HeartbeatPayload {
  user_id?: number;
  attempt_uuid: string;
  lesson_id: string | null;
  mode: SessionMode;
  cumulative_active_ms: number;
  cumulative_valid_chars: number;
  cumulative_error_chars: number;
  new_key_errors: Array<{ expected_char: string; typed_char: string }>;
}

export interface CompleteSessionPayload extends HeartbeatPayload {
  completed: boolean;
}

export interface CompleteSessionResponse {
  session_id: number;
  net_wpm: number;
  accuracy: number;
  lesson_validated: boolean;
  next_lesson_id: string | null;
  today: DailyProgressSummary;
  streak: StreakInfo;
  ntfy_sent: boolean;
}

export interface ParentSettingsDTO {
  daily_goal_minutes: number;
  min_daily_accuracy: number;
  ntfy_server_url: string;
  ntfy_topic: string;
  ntfy_token_set: boolean;
  required_days: number[];
  vacation_mode: boolean;
}

export interface ParentDashboardResponse {
  user: UserProfile;
  children_overview: ChildOverviewItem[];
  today: DailyProgressSummary;
  streak: StreakInfo;
  progress: Record<string, LessonProgressRecord>;
  heatmap_90d: Array<{
    date: string;
    active_ms: number;
    goal_met: boolean;
    is_vacation: boolean;
    is_required: boolean;
  }>;
  chart_30d: Array<{
    date: string;
    avg_wpm: number;
    avg_accuracy: number;
    active_minutes: number;
  }>;
  top_errors_7d: Array<{ char: string; count: number }>;
  top_errors_30d: Array<{ char: string; count: number }>;
  recent_sessions: Array<{
    id: number;
    lesson_id: string | null;
    mode: SessionMode;
    started_at: string;
    ended_at: string | null;
    active_ms: number;
    valid_chars: number;
    error_chars: number;
    net_wpm: number;
    accuracy: number;
    completed: boolean;
  }>;
  settings: ParentSettingsDTO;
}

export type ParentCurriculumAction =
  | 'unlock'
  | 'complete'
  | 'skip'
  | 'reset'
  | 'set_active'
  | 'unlock_module';
