import type { KeyboardLayout } from '../types/game';

export const KEYBOARD_ROWS: Record<KeyboardLayout, string[][]> = {
  azerty: [
    ['A', 'Z', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['Q', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M'],
    ['W', 'X', 'C', 'V', 'B', 'N'],
  ],
  qwerty: [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
  ],
};

// Stagger offsets (in key-slot units) for balanced 3-row letter-only layouts
export const KEYBOARD_ROW_OFFSETS: Record<KeyboardLayout, number[]> = {
  azerty: [0, 0.25, 1.35],
  qwerty: [0, 0.35, 0.95],
};
