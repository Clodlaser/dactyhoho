import type {
  CharacterInstruction,
  FingerId,
  HandSide,
  KeyboardLayoutId,
  KeyDefinition,
  KeystrokeStep,
} from './types.js';

export interface FingerMeta {
  id: FingerId;
  label: string;
  shortLabel: string;
  hand: HandSide;
  /** Tailwind classes for key fill / border / badge */
  bgClass: string;
  borderClass: string;
  textClass: string;
  activeBgClass: string;
  hex: string;
  hexSoft: string;
}

export const FINGER_META: Record<FingerId, FingerMeta> = {
  left_pinky: {
    id: 'left_pinky',
    label: 'Auriculaire gauche',
    shortLabel: 'Auric. G',
    hand: 'left',
    bgClass: 'bg-rose-100',
    borderClass: 'border-rose-300',
    textClass: 'text-rose-900',
    activeBgClass: 'bg-rose-500 text-white border-rose-700',
    hex: '#e11d48',
    hexSoft: '#ffe4e6',
  },
  left_ring: {
    id: 'left_ring',
    label: 'Annulaire gauche',
    shortLabel: 'Annul. G',
    hand: 'left',
    bgClass: 'bg-amber-100',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-950',
    activeBgClass: 'bg-amber-500 text-white border-amber-700',
    hex: '#d97706',
    hexSoft: '#fef3c7',
  },
  left_middle: {
    id: 'left_middle',
    label: 'Majeur gauche',
    shortLabel: 'Majeur G',
    hand: 'left',
    bgClass: 'bg-emerald-100',
    borderClass: 'border-emerald-300',
    textClass: 'text-emerald-950',
    activeBgClass: 'bg-emerald-600 text-white border-emerald-800',
    hex: '#059669',
    hexSoft: '#d1fae5',
  },
  left_index: {
    id: 'left_index',
    label: 'Index gauche',
    shortLabel: 'Index G',
    hand: 'left',
    bgClass: 'bg-sky-100',
    borderClass: 'border-sky-300',
    textClass: 'text-sky-950',
    activeBgClass: 'bg-sky-600 text-white border-sky-800',
    hex: '#0284c7',
    hexSoft: '#e0f2fe',
  },
  right_index: {
    id: 'right_index',
    label: 'Index droit',
    shortLabel: 'Index D',
    hand: 'right',
    bgClass: 'bg-indigo-100',
    borderClass: 'border-indigo-300',
    textClass: 'text-indigo-950',
    activeBgClass: 'bg-indigo-600 text-white border-indigo-800',
    hex: '#4f46e5',
    hexSoft: '#e0e7ff',
  },
  right_middle: {
    id: 'right_middle',
    label: 'Majeur droit',
    shortLabel: 'Majeur D',
    hand: 'right',
    bgClass: 'bg-teal-100',
    borderClass: 'border-teal-300',
    textClass: 'text-teal-950',
    activeBgClass: 'bg-teal-600 text-white border-teal-800',
    hex: '#0d9488',
    hexSoft: '#ccfbf1',
  },
  right_ring: {
    id: 'right_ring',
    label: 'Annulaire droit',
    shortLabel: 'Annul. D',
    hand: 'right',
    bgClass: 'bg-orange-100',
    borderClass: 'border-orange-300',
    textClass: 'text-orange-950',
    activeBgClass: 'bg-orange-500 text-white border-orange-700',
    hex: '#ea580c',
    hexSoft: '#ffedd5',
  },
  right_pinky: {
    id: 'right_pinky',
    label: 'Auriculaire droit',
    shortLabel: 'Auric. D',
    hand: 'right',
    bgClass: 'bg-fuchsia-100',
    borderClass: 'border-fuchsia-300',
    textClass: 'text-fuchsia-950',
    activeBgClass: 'bg-fuchsia-600 text-white border-fuchsia-800',
    hex: '#c026d3',
    hexSoft: '#fae8ff',
  },
  thumb: {
    id: 'thumb',
    label: 'Pouces (Espace)',
    shortLabel: 'Pouces',
    hand: 'both',
    bgClass: 'bg-slate-200',
    borderClass: 'border-slate-400',
    textClass: 'text-slate-900',
    activeBgClass: 'bg-slate-800 text-white border-slate-950',
    hex: '#334155',
    hexSoft: '#e2e8f0',
  },
};

export interface KeyboardLayout {
  id: KeyboardLayoutId;
  name: string;
  shortName: string;
  rows: KeyDefinition[][];
}

const QWERTZ_CH_ROWS: KeyDefinition[][] = [
  // Row 0: Numbers
  [
    { code: 'Backquote', label: '§', shiftLabel: '°', char: '§', shiftChar: '°', finger: 'left_pinky', hand: 'left' },
    { code: 'Digit1', label: '1', shiftLabel: '+', char: '1', shiftChar: '+', finger: 'left_pinky', hand: 'left' },
    { code: 'Digit2', label: '2', shiftLabel: '"', char: '2', shiftChar: '"', finger: 'left_ring', hand: 'left' },
    { code: 'Digit3', label: '3', shiftLabel: '*', char: '3', shiftChar: '*', finger: 'left_middle', hand: 'left' },
    { code: 'Digit4', label: '4', shiftLabel: 'ç', char: '4', shiftChar: 'ç', finger: 'left_index', hand: 'left' },
    { code: 'Digit5', label: '5', shiftLabel: '%', char: '5', shiftChar: '%', finger: 'left_index', hand: 'left' },
    { code: 'Digit6', label: '6', shiftLabel: '&', char: '6', shiftChar: '&', finger: 'right_index', hand: 'right' },
    { code: 'Digit7', label: '7', shiftLabel: '/', char: '7', shiftChar: '/', finger: 'right_index', hand: 'right' },
    { code: 'Digit8', label: '8', shiftLabel: '(', char: '8', shiftChar: '(', finger: 'right_middle', hand: 'right' },
    { code: 'Digit9', label: '9', shiftLabel: ')', char: '9', shiftChar: ')', finger: 'right_ring', hand: 'right' },
    { code: 'Digit0', label: '0', shiftLabel: '=', char: '0', shiftChar: '=', finger: 'right_pinky', hand: 'right' },
    { code: 'Minus', label: "'", shiftLabel: '?', char: "'", shiftChar: '?', finger: 'right_pinky', hand: 'right' },
    { code: 'Equal', label: '^', shiftLabel: '`', deadKey: '^', shiftDeadKey: '`', finger: 'right_pinky', hand: 'right' },
    { code: 'Backspace', label: '⌫', finger: 'right_pinky', hand: 'right', width: 1.75, isModifier: true },
  ],
  // Row 1: Top row (QWERTZ + è/ü + ¨/!)
  [
    { code: 'Tab', label: 'Tab', finger: 'left_pinky', hand: 'left', width: 1.4, isModifier: true },
    { code: 'KeyQ', label: 'Q', char: 'q', shiftChar: 'Q', finger: 'left_pinky', hand: 'left' },
    { code: 'KeyW', label: 'W', char: 'w', shiftChar: 'W', finger: 'left_ring', hand: 'left' },
    { code: 'KeyE', label: 'E', char: 'e', shiftChar: 'E', finger: 'left_middle', hand: 'left' },
    { code: 'KeyR', label: 'R', char: 'r', shiftChar: 'R', finger: 'left_index', hand: 'left' },
    { code: 'KeyT', label: 'T', char: 't', shiftChar: 'T', finger: 'left_index', hand: 'left' },
    { code: 'KeyY', label: 'Z', char: 'z', shiftChar: 'Z', finger: 'right_index', hand: 'right' },
    { code: 'KeyU', label: 'U', char: 'u', shiftChar: 'U', finger: 'right_index', hand: 'right' },
    { code: 'KeyI', label: 'I', char: 'i', shiftChar: 'I', finger: 'right_middle', hand: 'right' },
    { code: 'KeyO', label: 'O', char: 'o', shiftChar: 'O', finger: 'right_ring', hand: 'right' },
    { code: 'KeyP', label: 'P', char: 'p', shiftChar: 'P', finger: 'right_pinky', hand: 'right' },
    { code: 'BracketLeft', label: 'è', shiftLabel: 'ü', char: 'è', shiftChar: 'ü', finger: 'right_pinky', hand: 'right' },
    { code: 'BracketRight', label: '¨', shiftLabel: '!', deadKey: '¨', shiftChar: '!', finger: 'right_pinky', hand: 'right' },
    { code: 'Enter', label: '↵', finger: 'right_pinky', hand: 'right', width: 1.35, isModifier: true },
  ],
  // Row 2: Home row (ASDF G H JKL é à $)
  [
    { code: 'CapsLock', label: 'Verr', finger: 'left_pinky', hand: 'left', width: 1.75, isModifier: true },
    { code: 'KeyA', label: 'A', char: 'a', shiftChar: 'A', finger: 'left_pinky', hand: 'left' },
    { code: 'KeyS', label: 'S', char: 's', shiftChar: 'S', finger: 'left_ring', hand: 'left' },
    { code: 'KeyD', label: 'D', char: 'd', shiftChar: 'D', finger: 'left_middle', hand: 'left' },
    { code: 'KeyF', label: 'F', char: 'f', shiftChar: 'F', finger: 'left_index', hand: 'left', isHomeKey: true },
    { code: 'KeyG', label: 'G', char: 'g', shiftChar: 'G', finger: 'left_index', hand: 'left' },
    { code: 'KeyH', label: 'H', char: 'h', shiftChar: 'H', finger: 'right_index', hand: 'right' },
    { code: 'KeyJ', label: 'J', char: 'j', shiftChar: 'J', finger: 'right_index', hand: 'right', isHomeKey: true },
    { code: 'KeyK', label: 'K', char: 'k', shiftChar: 'K', finger: 'right_middle', hand: 'right' },
    { code: 'KeyL', label: 'L', char: 'l', shiftChar: 'L', finger: 'right_ring', hand: 'right' },
    { code: 'Semicolon', label: 'é', shiftLabel: 'ö', char: 'é', shiftChar: 'ö', finger: 'right_pinky', hand: 'right' },
    { code: 'Quote', label: 'à', shiftLabel: 'ä', char: 'à', shiftChar: 'ä', finger: 'right_pinky', hand: 'right' },
    { code: 'Backslash', label: '$', shiftLabel: '£', char: '$', shiftChar: '£', finger: 'right_pinky', hand: 'right' },
  ],
  // Row 3: Bottom row (Shift < Y X C V B N M , . - Shift)
  [
    { code: 'ShiftLeft', label: 'Shift ⇧', finger: 'left_pinky', hand: 'left', width: 1.35, isModifier: true },
    { code: 'IntlBackslash', label: '<', shiftLabel: '>', char: '<', shiftChar: '>', finger: 'left_pinky', hand: 'left' },
    { code: 'KeyZ', label: 'Y', char: 'y', shiftChar: 'Y', finger: 'left_pinky', hand: 'left' },
    { code: 'KeyX', label: 'X', char: 'x', shiftChar: 'X', finger: 'left_ring', hand: 'left' },
    { code: 'KeyC', label: 'C', char: 'c', shiftChar: 'C', finger: 'left_middle', hand: 'left' },
    { code: 'KeyV', label: 'V', char: 'v', shiftChar: 'V', finger: 'left_index', hand: 'left' },
    { code: 'KeyB', label: 'B', char: 'b', shiftChar: 'B', finger: 'left_index', hand: 'left' },
    { code: 'KeyN', label: 'N', char: 'n', shiftChar: 'N', finger: 'right_index', hand: 'right' },
    { code: 'KeyM', label: 'M', char: 'm', shiftChar: 'M', finger: 'right_index', hand: 'right' },
    { code: 'Comma', label: ',', shiftLabel: ';', char: ',', shiftChar: ';', finger: 'right_middle', hand: 'right' },
    { code: 'Period', label: '.', shiftLabel: ':', char: '.', shiftChar: ':', finger: 'right_ring', hand: 'right' },
    { code: 'Slash', label: '-', shiftLabel: '_', char: '-', shiftChar: '_', finger: 'right_pinky', hand: 'right' },
    { code: 'ShiftRight', label: '⇧ Shift', finger: 'right_pinky', hand: 'right', width: 2.4, isModifier: true },
  ],
  // Row 4: Space
  [
    { code: 'Space', label: 'Espace', char: ' ', finger: 'thumb', hand: 'both', width: 6.8 },
  ],
];

const AZERTY_FR_ROWS: KeyDefinition[][] = [
  // Row 0: Numbers
  [
    { code: 'Backquote', label: '²', char: '²', finger: 'left_pinky', hand: 'left' },
    { code: 'Digit1', label: '&', shiftLabel: '1', char: '&', shiftChar: '1', finger: 'left_pinky', hand: 'left' },
    { code: 'Digit2', label: 'é', shiftLabel: '2', char: 'é', shiftChar: '2', finger: 'left_ring', hand: 'left' },
    { code: 'Digit3', label: '"', shiftLabel: '3', char: '"', shiftChar: '3', finger: 'left_middle', hand: 'left' },
    { code: 'Digit4', label: "'", shiftLabel: '4', char: "'", shiftChar: '4', finger: 'left_index', hand: 'left' },
    { code: 'Digit5', label: '(', shiftLabel: '5', char: '(', shiftChar: '5', finger: 'left_index', hand: 'left' },
    { code: 'Digit6', label: '-', shiftLabel: '6', char: '-', shiftChar: '6', finger: 'right_index', hand: 'right' },
    { code: 'Digit7', label: 'è', shiftLabel: '7', char: 'è', shiftChar: '7', finger: 'right_index', hand: 'right' },
    { code: 'Digit8', label: '_', shiftLabel: '8', char: '_', shiftChar: '8', finger: 'right_middle', hand: 'right' },
    { code: 'Digit9', label: 'ç', shiftLabel: '9', char: 'ç', shiftChar: '9', finger: 'right_ring', hand: 'right' },
    { code: 'Digit0', label: 'à', shiftLabel: '0', char: 'à', shiftChar: '0', finger: 'right_pinky', hand: 'right' },
    { code: 'Minus', label: ')', shiftLabel: '°', char: ')', shiftChar: '°', finger: 'right_pinky', hand: 'right' },
    { code: 'Equal', label: '=', shiftLabel: '+', char: '=', shiftChar: '+', finger: 'right_pinky', hand: 'right' },
    { code: 'Backspace', label: '⌫', finger: 'right_pinky', hand: 'right', width: 1.75, isModifier: true },
  ],
  // Row 1: AZERTYUIOP ^ $
  [
    { code: 'Tab', label: 'Tab', finger: 'left_pinky', hand: 'left', width: 1.4, isModifier: true },
    { code: 'KeyQ', label: 'A', char: 'a', shiftChar: 'A', finger: 'left_pinky', hand: 'left' },
    { code: 'KeyW', label: 'Z', char: 'z', shiftChar: 'Z', finger: 'left_ring', hand: 'left' },
    { code: 'KeyE', label: 'E', char: 'e', shiftChar: 'E', finger: 'left_middle', hand: 'left' },
    { code: 'KeyR', label: 'R', char: 'r', shiftChar: 'R', finger: 'left_index', hand: 'left' },
    { code: 'KeyT', label: 'T', char: 't', shiftChar: 'T', finger: 'left_index', hand: 'left' },
    { code: 'KeyY', label: 'Y', char: 'y', shiftChar: 'Y', finger: 'right_index', hand: 'right' },
    { code: 'KeyU', label: 'U', char: 'u', shiftChar: 'U', finger: 'right_index', hand: 'right' },
    { code: 'KeyI', label: 'I', char: 'i', shiftChar: 'I', finger: 'right_middle', hand: 'right' },
    { code: 'KeyO', label: 'O', char: 'o', shiftChar: 'O', finger: 'right_ring', hand: 'right' },
    { code: 'KeyP', label: 'P', char: 'p', shiftChar: 'P', finger: 'right_pinky', hand: 'right' },
    { code: 'BracketLeft', label: '^', shiftLabel: '¨', deadKey: '^', shiftDeadKey: '¨', finger: 'right_pinky', hand: 'right' },
    { code: 'BracketRight', label: '$', shiftLabel: '£', char: '$', shiftChar: '£', finger: 'right_pinky', hand: 'right' },
    { code: 'Enter', label: '↵', finger: 'right_pinky', hand: 'right', width: 1.35, isModifier: true },
  ],
  // Row 2: QSDFGHJKLM ù *
  [
    { code: 'CapsLock', label: 'Verr', finger: 'left_pinky', hand: 'left', width: 1.75, isModifier: true },
    { code: 'KeyA', label: 'Q', char: 'q', shiftChar: 'Q', finger: 'left_pinky', hand: 'left' },
    { code: 'KeyS', label: 'S', char: 's', shiftChar: 'S', finger: 'left_ring', hand: 'left' },
    { code: 'KeyD', label: 'D', char: 'd', shiftChar: 'D', finger: 'left_middle', hand: 'left' },
    { code: 'KeyF', label: 'F', char: 'f', shiftChar: 'F', finger: 'left_index', hand: 'left', isHomeKey: true },
    { code: 'KeyG', label: 'G', char: 'g', shiftChar: 'G', finger: 'left_index', hand: 'left' },
    { code: 'KeyH', label: 'H', char: 'h', shiftChar: 'H', finger: 'right_index', hand: 'right' },
    { code: 'KeyJ', label: 'J', char: 'j', shiftChar: 'J', finger: 'right_index', hand: 'right', isHomeKey: true },
    { code: 'KeyK', label: 'K', char: 'k', shiftChar: 'K', finger: 'right_middle', hand: 'right' },
    { code: 'KeyL', label: 'L', char: 'l', shiftChar: 'L', finger: 'right_ring', hand: 'right' },
    { code: 'Semicolon', label: 'M', char: 'm', shiftChar: 'M', finger: 'right_pinky', hand: 'right' },
    { code: 'Quote', label: 'ù', shiftLabel: '%', char: 'ù', shiftChar: '%', finger: 'right_pinky', hand: 'right' },
    { code: 'Backslash', label: '*', shiftLabel: 'µ', char: '*', shiftChar: 'µ', finger: 'right_pinky', hand: 'right' },
  ],
  // Row 3: Shift < WXCVBN , ; : ! Shift
  [
    { code: 'ShiftLeft', label: 'Shift ⇧', finger: 'left_pinky', hand: 'left', width: 1.35, isModifier: true },
    { code: 'IntlBackslash', label: '<', shiftLabel: '>', char: '<', shiftChar: '>', finger: 'left_pinky', hand: 'left' },
    { code: 'KeyZ', label: 'W', char: 'w', shiftChar: 'W', finger: 'left_pinky', hand: 'left' },
    { code: 'KeyX', label: 'X', char: 'x', shiftChar: 'X', finger: 'left_ring', hand: 'left' },
    { code: 'KeyC', label: 'C', char: 'c', shiftChar: 'C', finger: 'left_middle', hand: 'left' },
    { code: 'KeyV', label: 'V', char: 'v', shiftChar: 'V', finger: 'left_index', hand: 'left' },
    { code: 'KeyB', label: 'B', char: 'b', shiftChar: 'B', finger: 'left_index', hand: 'left' },
    { code: 'KeyN', label: 'N', char: 'n', shiftChar: 'N', finger: 'right_index', hand: 'right' },
    { code: 'KeyM', label: ',', shiftLabel: '?', char: ',', shiftChar: '?', finger: 'right_index', hand: 'right' },
    { code: 'Comma', label: ';', shiftLabel: '.', char: ';', shiftChar: '.', finger: 'right_middle', hand: 'right' },
    { code: 'Period', label: ':', shiftLabel: '/', char: ':', shiftChar: '/', finger: 'right_ring', hand: 'right' },
    { code: 'Slash', label: '!', shiftLabel: '§', char: '!', shiftChar: '§', finger: 'right_pinky', hand: 'right' },
    { code: 'ShiftRight', label: '⇧ Shift', finger: 'right_pinky', hand: 'right', width: 2.4, isModifier: true },
  ],
  // Row 4: Space
  [
    { code: 'Space', label: 'Espace', char: ' ', finger: 'thumb', hand: 'both', width: 6.8 },
  ],
];

export const KEYBOARD_LAYOUTS: Record<KeyboardLayoutId, KeyboardLayout> = {
  qwertz_ch: {
    id: 'qwertz_ch',
    name: 'QWERTZ Suisse Romand',
    shortName: 'QWERTZ CH',
    rows: QWERTZ_CH_ROWS,
  },
  azerty_fr: {
    id: 'azerty_fr',
    name: 'AZERTY Français',
    shortName: 'AZERTY FR',
    rows: AZERTY_FR_ROWS,
  },
};

/** Decompositions using standard dead keys */
const DEAD_KEY_COMPOSITIONS: Record<string, { deadKey: '^' | '¨' | '`'; baseChar: string }> = {
  â: { deadKey: '^', baseChar: 'a' },
  ê: { deadKey: '^', baseChar: 'e' },
  î: { deadKey: '^', baseChar: 'i' },
  ô: { deadKey: '^', baseChar: 'o' },
  û: { deadKey: '^', baseChar: 'u' },
  Â: { deadKey: '^', baseChar: 'A' },
  Ê: { deadKey: '^', baseChar: 'E' },
  Î: { deadKey: '^', baseChar: 'I' },
  Ô: { deadKey: '^', baseChar: 'O' },
  Û: { deadKey: '^', baseChar: 'U' },
  ä: { deadKey: '¨', baseChar: 'a' },
  ë: { deadKey: '¨', baseChar: 'e' },
  ï: { deadKey: '¨', baseChar: 'i' },
  ö: { deadKey: '¨', baseChar: 'o' },
  ü: { deadKey: '¨', baseChar: 'u' },
  Ä: { deadKey: '¨', baseChar: 'A' },
  Ë: { deadKey: '¨', baseChar: 'E' },
  Ï: { deadKey: '¨', baseChar: 'I' },
  Ö: { deadKey: '¨', baseChar: 'O' },
  Ü: { deadKey: '¨', baseChar: 'U' },
  à: { deadKey: '`', baseChar: 'a' },
  è: { deadKey: '`', baseChar: 'e' },
  ù: { deadKey: '`', baseChar: 'u' },
  À: { deadKey: '`', baseChar: 'A' },
  È: { deadKey: '`', baseChar: 'E' },
  Ù: { deadKey: '`', baseChar: 'U' },
};

function getOppositeShift(hand: HandSide): {
  shiftCode: 'ShiftLeft' | 'ShiftRight';
  shiftFinger: 'left_pinky' | 'right_pinky';
} {
  if (hand === 'left') {
    return { shiftCode: 'ShiftRight', shiftFinger: 'right_pinky' };
  }
  return { shiftCode: 'ShiftLeft', shiftFinger: 'left_pinky' };
}

function findDirectStep(layout: KeyboardLayout, char: string): KeystrokeStep | null {
  for (const row of layout.rows) {
    for (const key of row) {
      if (key.char === char) {
        return {
          code: key.code,
          label: key.label,
          finger: key.finger,
          hand: key.hand,
          shiftCode: null,
          shiftFinger: null,
        };
      }
      if (key.shiftChar === char) {
        const opp = getOppositeShift(key.hand);
        return {
          code: key.code,
          label: key.shiftLabel ?? key.label,
          finger: key.finger,
          hand: key.hand,
          shiftCode: opp.shiftCode,
          shiftFinger: opp.shiftFinger,
        };
      }
    }
  }
  return null;
}

function findDeadKeyStep(layout: KeyboardLayout, deadKey: '^' | '¨' | '`'): KeystrokeStep | null {
  for (const row of layout.rows) {
    for (const key of row) {
      if (key.deadKey === deadKey) {
        return {
          code: key.code,
          label: deadKey,
          finger: key.finger,
          hand: key.hand,
          shiftCode: null,
          shiftFinger: null,
          isDeadKey: true,
          deadKeySymbol: deadKey,
        };
      }
      if (key.shiftDeadKey === deadKey) {
        const opp = getOppositeShift(key.hand);
        return {
          code: key.code,
          label: deadKey,
          finger: key.finger,
          hand: key.hand,
          shiftCode: opp.shiftCode,
          shiftFinger: opp.shiftFinger,
          isDeadKey: true,
          deadKeySymbol: deadKey,
        };
      }
    }
  }
  return null;
}

/**
 * Resolves the exact sequence of keystrokes (1 step for direct keys, 2 steps for dead-key accents)
 * along with finger assignment and opposite Shift key for the active keyboard layout.
 */
export function getCharacterInstruction(
  layoutId: KeyboardLayoutId,
  char: string
): CharacterInstruction | null {
  const layout = KEYBOARD_LAYOUTS[layoutId];
  const direct = findDirectStep(layout, char);
  if (direct) {
    return {
      char,
      steps: [direct],
    };
  }

  const decomp = DEAD_KEY_COMPOSITIONS[char];
  if (decomp) {
    const deadStep = findDeadKeyStep(layout, decomp.deadKey);
    const baseStep = findDirectStep(layout, decomp.baseChar);
    if (deadStep && baseStep) {
      return {
        char,
        steps: [deadStep, baseStep],
        hint: `${decomp.deadKey} puis ${decomp.baseChar}`,
      };
    }
  }

  return null;
}

/**
 * Maps a typed character (for error flash feedback) to its physical key code on the active layout.
 */
export function findKeyCodeForChar(layoutId: KeyboardLayoutId, char: string): string | null {
  const layout = KEYBOARD_LAYOUTS[layoutId];
  for (const row of layout.rows) {
    for (const key of row) {
      if (key.char === char || key.shiftChar === char || key.deadKey === char || key.shiftDeadKey === char) {
        return key.code;
      }
    }
  }
  return null;
}
