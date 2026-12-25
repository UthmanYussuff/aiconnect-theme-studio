// Colour maths for the studio: parsing hex, WCAG contrast, mixing, and nudging a colour's lightness
// until it reaches a contrast target against a background.

export type Rgb = [number, number, number];

export function hexToRgb(hex: string): Rgb {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) {
    h = h.split('').map((c) => c + c).join('');
  }
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  const part = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

export function isHex(value: string): boolean {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Mixes `a` toward `b`: amount 0 is `a`, 1 is `b`.
export function mix(a: string, b: string, amount: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * amount) as Rgb);
}

// The text colour that reads best on a fill: near black or white.
export function inkOn(fill: string, dark = '#0b0d12', light = '#ffffff'): string {
  return contrast(fill, dark) >= contrast(fill, light) ? dark : light;
}

// Moves a colour toward black or white, whichever direction gains contrast against `ground`, in small steps until
// it reaches `target`. Keeps the hue, so a brand colour stays recognisable.
export function reach(color: string, ground: string, target: number): string {
  if (contrast(color, ground) >= target) {
    return color;
  }
  const toward = luminance(ground) > 0.4 ? '#000000' : '#ffffff';
  for (let step = 1; step <= 40; step += 1) {
    const next = mix(color, toward, step / 40);
    if (contrast(next, ground) >= target) {
      return next;
    }
  }
  return toward;
}

export function grade(ratio: number, target: number): 'AAA' | 'AA' | 'Fail' {
  if (ratio < target) {
    return 'Fail';
  }
  return target === 4.5 && ratio >= 7 ? 'AAA' : 'AA';
}
