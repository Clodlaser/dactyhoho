import type { AvatarColor } from '@shared';

export const AVATAR_STYLES: Record<
  AvatarColor,
  { label: string; bg: string; softBg: string; border: string; text: string; ring: string }
> = {
  sky: {
    label: 'Bleu ciel',
    bg: 'bg-sky-600',
    softBg: 'bg-sky-50',
    border: 'border-sky-300',
    text: 'text-sky-800',
    ring: 'ring-sky-300',
  },
  emerald: {
    label: 'Vert émeraude',
    bg: 'bg-emerald-600',
    softBg: 'bg-emerald-50',
    border: 'border-emerald-300',
    text: 'text-emerald-800',
    ring: 'ring-emerald-300',
  },
  violet: {
    label: 'Violet',
    bg: 'bg-violet-600',
    softBg: 'bg-violet-50',
    border: 'border-violet-300',
    text: 'text-violet-800',
    ring: 'ring-violet-300',
  },
  amber: {
    label: 'Soleil',
    bg: 'bg-amber-500',
    softBg: 'bg-amber-50',
    border: 'border-amber-300',
    text: 'text-amber-900',
    ring: 'ring-amber-300',
  },
  rose: {
    label: 'Corail',
    bg: 'bg-rose-600',
    softBg: 'bg-rose-50',
    border: 'border-rose-300',
    text: 'text-rose-800',
    ring: 'ring-rose-300',
  },
  indigo: {
    label: 'Indigo',
    bg: 'bg-indigo-600',
    softBg: 'bg-indigo-50',
    border: 'border-indigo-300',
    text: 'text-indigo-800',
    ring: 'ring-indigo-300',
  },
};

export const AVATAR_COLOR_LIST: AvatarColor[] = [
  'sky',
  'emerald',
  'violet',
  'amber',
  'rose',
  'indigo',
];

export function getAvatarStyle(color?: AvatarColor | string) {
  if (color && color in AVATAR_STYLES) {
    return AVATAR_STYLES[color as AvatarColor];
  }
  return AVATAR_STYLES.sky;
}
