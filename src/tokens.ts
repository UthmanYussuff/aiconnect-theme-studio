// The AI Connect design tokens the studio edits, their defaults as @tensorpass/aiconnect-design 0.1.23 ships them,
// the presets, the palette made from one brand colour, and the CSS the studio writes.

import { contrast, inkOn, mix, reach } from './color.ts';

export const COLOR_KEYS = [
  'accent', 'accent-ink', 'ink', 'muted', 'surface', 'ground', 'border', 'field-edge',
  'focus', 'danger', 'cyan', 'cyan-soft', 'cyan-faint', 'halo',
] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];
export type Palette = Record<ColorKey, string>;
export type Mode = 'light' | 'dark';

export interface Theme {
  light: Palette;
  dark: Palette;
  radius: number;
  font: string;
}

// Plain names for each token, grouped as a designer thinks of them, with the CSS name beside.
export const GROUPS: { title: string; keys: { key: ColorKey; label: string }[] }[] = [
  {
    title: 'Brand',
    keys: [
      { key: 'accent', label: 'Primary button' },
      { key: 'accent-ink', label: 'Text on primary' },
    ],
  },
  {
    title: 'Text and surfaces',
    keys: [
      { key: 'ink', label: 'Text' },
      { key: 'muted', label: 'Secondary text' },
      { key: 'surface', label: 'Chat card' },
      { key: 'ground', label: 'Bubbles and page' },
      { key: 'border', label: 'Hairlines' },
      { key: 'field-edge', label: 'Field outline' },
    ],
  },
  {
    title: 'States',
    keys: [
      { key: 'focus', label: 'Focus ring' },
      { key: 'danger', label: 'Errors' },
      { key: 'cyan', label: 'Live signal' },
      { key: 'cyan-soft', label: 'Live signal, soft' },
      { key: 'cyan-faint', label: 'Live tint' },
      { key: 'halo', label: 'Halo' },
    ],
  },
];

export const DEFAULT_LIGHT: Palette = {
  accent: '#0b0d12',
  'accent-ink': '#ffffff',
  ink: '#0b0d12',
  muted: '#5e636d',
  surface: '#ffffff',
  ground: '#f6f7f9',
  border: '#e6e8ec',
  'field-edge': '#7c818b',
  focus: '#046b92',
  danger: '#c4321f',
  cyan: '#0ab9f7',
  'cyan-soft': '#7fddfb',
  'cyan-faint': '#cff4fc',
  halo: '#e3f8fd',
};

// The dark theme leaves cyan and cyan-soft as the light theme has them.
export const DEFAULT_DARK: Palette = {
  accent: '#f3f4f6',
  'accent-ink': '#0e0f13',
  ink: '#f3f4f6',
  muted: '#9aa0aa',
  surface: '#17181d',
  ground: '#0e0f13',
  border: '#2a2c33',
  'field-edge': '#747986',
  focus: '#0ab9f7',
  danger: '#ff8a7a',
  cyan: '#0ab9f7',
  'cyan-soft': '#7fddfb',
  'cyan-faint': '#0f3a49',
  halo: '#0c2a35',
};

export const DEFAULT_RADIUS = 24;
export const INHERIT_FONT = 'inherit';

export const DEFAULT_THEME: Theme = { light: DEFAULT_LIGHT, dark: DEFAULT_DARK, radius: DEFAULT_RADIUS, font: INHERIT_FONT };

// Fonts from Google Fonts the preview can load. "inherit" keeps the site's own font, the SDK's default.
export const FONTS = [
  { family: INHERIT_FONT, label: 'Site font' },
  { family: 'Inter', label: 'Inter' },
  { family: 'DM Sans', label: 'DM Sans' },
  { family: 'Manrope', label: 'Manrope' },
  { family: 'IBM Plex Sans', label: 'IBM Plex Sans' },
  { family: 'Figtree', label: 'Figtree' },
  { family: 'Source Serif 4', label: 'Source Serif 4' },
  { family: 'Fraunces', label: 'Fraunces' },
];

export function fontStack(family: string): string {
  if (family === INHERIT_FONT) {
    return INHERIT_FONT;
  }
  const serif = /Serif|Fraunces/.test(family);
  return `'${family}', ${serif ? 'Georgia, serif' : 'system-ui, sans-serif'}`;
}

// A whole palette in both modes from one brand colour: the brand fills the primary button and tints the live
// signal, and every pair that carries text or a state is pushed until it meets WCAG.
export function themeFromBrand(brand: string, base: Theme = DEFAULT_THEME): Theme {
  const L = { ...base.light };
  L.accent = brand;
  L['accent-ink'] = inkOn(brand);
  L.focus = reach(brand, L.surface, 3);
  L.cyan = reach(brand, L.surface, 3);
  L['cyan-soft'] = mix(brand, '#ffffff', 0.5);
  L['cyan-faint'] = mix(brand, '#ffffff', 0.82);
  L.halo = mix(brand, '#ffffff', 0.9);
  L.ground = mix(brand, '#ffffff', 0.96);
  L.border = mix(brand, '#e6e8ec', 0.85);

  const D = { ...base.dark };
  D.accent = reach(brand, D.surface, 3);
  D['accent-ink'] = inkOn(D.accent, '#0e0f13');
  D.focus = reach(brand, D.surface, 3);
  D.cyan = reach(brand, D.surface, 3);
  D['cyan-soft'] = mix(D.cyan, D.surface, 0.35);
  D['cyan-faint'] = mix(brand, D.surface, 0.75);
  D.halo = mix(brand, D.ground, 0.82);
  return { ...base, light: L, dark: D };
}

export interface Preset {
  name: string;
  note: string;
  theme: Theme;
}

export const PRESETS: Preset[] = [
  { name: 'TensorPass', note: 'The SDK as it ships', theme: DEFAULT_THEME },
  {
    name: 'Bookshop',
    note: 'Warm paper, ink green',
    theme: {
      ...themeFromBrand('#1f5c4a'),
      radius: 14,
      font: 'Source Serif 4',
    },
  },
  {
    name: 'Fintech',
    note: 'Cobalt, tight corners',
    theme: { ...themeFromBrand('#2448d8'), radius: 10, font: 'Inter' },
  },
  {
    name: 'Studio',
    note: 'Coral, soft and round',
    theme: { ...themeFromBrand('#e4572e'), radius: 28, font: 'Figtree' },
  },
];

// Bookshop is warmer than a plain brand palette: cream ground and brown hairlines.
PRESETS[1].theme.light = { ...PRESETS[1].theme.light, ground: '#f7f2e8', border: '#e6dccb', muted: '#5f5648' };

// The pairs the studio checks. Text needs 4.5:1, a control's edge or a state cue 3:1 (WCAG 1.4.3 and 1.4.11).
export const CHECKS: { label: string; fg: ColorKey; bg: ColorKey; target: number }[] = [
  { label: 'Text on the chat card', fg: 'ink', bg: 'surface', target: 4.5 },
  { label: 'Text in bubbles', fg: 'ink', bg: 'ground', target: 4.5 },
  { label: 'Secondary text on the card', fg: 'muted', bg: 'surface', target: 4.5 },
  { label: 'Secondary text in bubbles', fg: 'muted', bg: 'ground', target: 4.5 },
  { label: 'Text on the primary button', fg: 'accent-ink', bg: 'accent', target: 4.5 },
  { label: 'Error text', fg: 'danger', bg: 'surface', target: 4.5 },
  { label: 'Focus ring', fg: 'focus', bg: 'surface', target: 3 },
  { label: 'Field outline', fg: 'field-edge', bg: 'surface', target: 3 },
  { label: 'Live signal (dictation, drop zone)', fg: 'cyan', bg: 'surface', target: 3 },
  { label: 'Primary button against the card', fg: 'accent', bg: 'surface', target: 3 },
];

export function ratioOf(p: Palette, fg: ColorKey, bg: ColorKey): number {
  return contrast(p[fg], p[bg]);
}

function changed(p: Palette, base: Palette): ColorKey[] {
  return COLOR_KEYS.filter((k) => p[k].toLowerCase() !== base[k].toLowerCase());
}

function declarations(theme: Theme, mode: Mode, all: boolean, indent: string): string[] {
  const p = theme[mode];
  const keys = all ? [...COLOR_KEYS] : changed(p, mode === 'light' ? DEFAULT_LIGHT : DEFAULT_DARK);
  const lines = keys.map((k) => `${indent}--aic-${k}: ${p[k]};`);
  if (mode === 'light' && (all || theme.radius !== DEFAULT_RADIUS)) {
    lines.push(`${indent}--aic-radius: ${theme.radius}px;`);
  }
  if (mode === 'light' && (all || theme.font !== INHERIT_FONT)) {
    lines.push(`${indent}--aic-font: ${fontStack(theme.font)};`);
  }
  return lines;
}

// The CSS a site pastes: the light tokens on :root and the dark ones where the SDK reads them, for a forced dark
// theme and for "auto" on a dark system. By default only what differs from the SDK's own values.
export function exportCss(theme: Theme, all = false): string {
  const light = declarations(theme, 'light', all, '  ');
  const dark = declarations(theme, 'dark', all, '  ');
  const out: string[] = ['/* AI Connect theme, made with the Theme Studio. Load it after @tensorpass/aiconnect-react/styles.css. */'];
  out.push(':root {', ...(light.length ? light : ['  /* The SDK\'s light values. */']), '}');
  if (dark.length) {
    out.push('', "[data-aic-theme='dark'] {", ...dark, '}');
    out.push('', '@media (prefers-color-scheme: dark) {', "  [data-aic-theme='auto'] {", ...dark.map((l) => `  ${l}`), '  }', '}');
  }
  return out.join('\n');
}

// The CSS that styles the previews: every token, scoped to the preview frames, so the studio's own page keeps
// its look.
export function previewCss(theme: Theme): string {
  const block = (mode: Mode) => COLOR_KEYS.map((k) => `--aic-${k}:${theme[mode][k]};`).join('');
  const shape = `--aic-radius:${theme.radius}px;--aic-font:${fontStack(theme.font)};`;
  return `.pv{${block('light')}${shape}}.pv[data-aic-theme='dark']{${block('dark')}}`;
}
