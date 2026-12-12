// Drawkid – shared settings. Tweak values here, not inside the modules.

export const PAPER_COLOR = '#FFFFFF';

export const PALETTE = [
  { name: 'Red', hex: '#FF6B6B' },
  { name: 'Orange', hex: '#FF9F43' },
  { name: 'Yellow', hex: '#FFD43B' },
  { name: 'Green', hex: '#3DD598' },
  { name: 'Teal', hex: '#2EC4C6' },
  { name: 'Blue', hex: '#4DA3FF' },
  { name: 'Purple', hex: '#8C6BFF' },
  { name: 'Pink', hex: '#FF7AC6' },
  { name: 'Brown', hex: '#A9746E' },
  { name: 'Ink', hex: '#2B2840' }
];

export const SIZES = [
  { id: 's', label: 'Small brush', px: 8, dot: 10 },
  { id: 'm', label: 'Medium brush', px: 16, dot: 18 },
  { id: 'l', label: 'Big brush', px: 30, dot: 28 }
];

// Soft background colours behind the paper; they slowly cycle.
export const GROUNDS = ['#EAF6FF', '#F3F0FF', '#EFFAF3', '#FFF4EC', '#FFEFF5'];
export const GROUND_CYCLE_MS = 45000;

export const DEFAULT_TOOL = 'rainbow';
export const DEFAULT_COLOR = 0;
export const DEFAULT_SIZE = 1;

export const TOOL_SWITCH_DEBOUNCE_MS = 300; // key-mashing guard
export const HOLD_TO_EXIT_MS = 3000;
export const GATE_TIMEOUT_MS = 20000; // gate closes itself if nobody answers
export const TOAST_HIDE_MS = 6000;

export const STORAGE_KEY = 'drawkid.settings';
