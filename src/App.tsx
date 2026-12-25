// The studio: an app shell in TensorPass's own design language. A top bar, the theme's starting points on the
// left, the live modules on a canvas with a floating toolbar, and an inspector on the right with the tokens, the
// contrast checks and the CSS. The theme is remembered in this browser, with undo and redo.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { contrast, grade, isHex, reach } from './color.ts';
import {
  CHECKS, DEFAULT_THEME, exportCss, FONTS, fontStack, GROUPS, INHERIT_FONT, PRESETS, previewCss, themeFromBrand,
} from './tokens.ts';
import type { ColorKey, Mode, Theme } from './tokens.ts';
import { Previews } from './Preview.tsx';
import type { Lang, SceneId } from './Preview.tsx';
import { Icon } from './icons.tsx';
import type { IconName } from './icons.tsx';
import { forgetConversations } from './wallet.ts';

const STORE = 'aic-theme-studio:v1';
const SDK_VERSION = '0.1.27';

function loadTheme(): Theme {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Theme | null;
    if (saved?.light && saved.dark) {
      return {
        ...DEFAULT_THEME,
        ...saved,
        light: { ...DEFAULT_THEME.light, ...saved.light },
        dark: { ...DEFAULT_THEME.dark, ...saved.dark },
      };
    }
  } catch {
    // No storage in this frame: start from the SDK's theme.
  }
  return DEFAULT_THEME;
}

// The theme with undo and redo. A drag across a colour picker or the radius slider is one step: those changes
// pass `gesture`, and the ones within half a second of the last join it. A preset, a palette or a fix is its own.
function useHistory() {
  const [state, setState] = useState(() => ({ stack: [loadTheme()], at: 0 }));
  const last = useRef(0);
  const theme = state.stack[state.at];
  const set = useCallback((next: Theme, gesture = false) => {
    const now = Date.now();
    const merge = gesture && now - last.current < 500;
    last.current = gesture ? now : 0;
    setState(({ stack, at }) => {
      const kept = stack.slice(0, merge && at > 0 ? at : at + 1);
      const grown = [...kept, next].slice(-60);
      return { stack: grown, at: grown.length - 1 };
    });
  }, []);
  const undo = useCallback(() => {
    last.current = 0;
    setState((s) => ({ ...s, at: Math.max(0, s.at - 1) }));
  }, []);
  const redo = useCallback(() => {
    last.current = 0;
    setState((s) => ({ ...s, at: Math.min(s.stack.length - 1, s.at + 1) }));
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(theme));
    } catch {
      // Not remembered in this frame.
    }
  }, [theme]);
  return { theme, set, undo, redo, canUndo: state.at > 0, canRedo: state.at < state.stack.length - 1 };
}

function useFont(family: string) {
  useEffect(() => {
    if (family === INHERIT_FONT) {
      return;
    }
    const id = `font-${family.replace(/\W/g, '')}`;
    if (document.getElementById(id)) {
      return;
    }
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@400;500;600;700&display=swap`;
    document.head.append(link);
  }, [family]);
}

// A short note at the top of the canvas after an action.
function useToast() {
  const [text, setText] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((next: string) => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setText(''), 2400);
  }, []);
  return { text, show };
}

function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: { id: T; label: string; icon?: IconName }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}>
          {o.icon ? <Icon name={o.icon} size={16} /> : null}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// A small chat drawn in a preset's own colours, so a preset reads at a glance.
function PresetThumb({ theme }: { theme: Theme }) {
  const p = theme.light;
  const r = Math.min(theme.radius, 14);
  return (
    <span className="thumb" aria-hidden="true" style={{ background: p.ground, borderRadius: r }}>
      <span className="thumb-card" style={{ background: p.surface, borderColor: p.border, borderRadius: r * 0.7 }}>
        <i style={{ background: p.ink, width: '42%' }} />
        <i style={{ background: p.ground, width: '64%', height: 9, marginInlineStart: 'auto' }} />
        <i style={{ background: p.muted, width: '78%' }} />
        <span className="thumb-field" style={{ borderColor: p.focus, borderRadius: r * 0.5 }}>
          <b style={{ background: p.accent }} />
        </span>
      </span>
    </span>
  );
}

function ColorRow({ id, label, value, onChange }: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <div className="color-row">
      <label className="swatch" style={{ background: value }}>
        <input type="color" value={value} aria-label={`${label} colour`} onChange={(e) => onChange(e.target.value)} />
      </label>
      <label className="color-name" htmlFor={`${id}-hex`}>
        <span>{label}</span>
        <code>--aic-{id}</code>
      </label>
      <input id={`${id}-hex`} className="hex" value={draft} spellCheck={false} maxLength={7}
        onChange={(e) => {
          setDraft(e.target.value);
          if (isHex(e.target.value)) {
            onChange(e.target.value.toLowerCase());
          }
        }}
        onBlur={() => setDraft(value)} />
    </div>
  );
}

interface PanelProps {
  theme: Theme;
  mode: Mode;
  set: (t: Theme, gesture?: boolean) => void;
  toast: (text: string) => void;
}

function StartPanel({ theme, set, toast }: PanelProps) {
  const [brand, setBrand] = useState(theme.light.accent);
  useEffect(() => setBrand(theme.light.accent), [theme.light.accent]);
  return (
    <aside className="panel start" aria-label="Starting points">
      <section>
        <h2><Icon name="grid" size={16} />Presets</h2>
        <div className="presets">
          {PRESETS.map((p) => (
            <button key={p.name} type="button" className="preset" onClick={() => {
              set(p.theme);
              toast(`${p.name} preset applied`);
            }}>
              <PresetThumb theme={p.theme} />
              <b>{p.name}</b>
              <small>{p.note}</small>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2><Icon name="wand" size={16} />From your brand colour</h2>
        <form className="brand" onSubmit={(e) => {
          e.preventDefault();
          set({ ...themeFromBrand(brand, theme), radius: theme.radius, font: theme.font });
          toast(`Palette built from ${brand}`);
        }}>
          <div className="field">
            <label className="swatch" style={{ background: isHex(brand) ? brand : 'transparent' }}>
              <input type="color" value={isHex(brand) ? brand : '#000000'} aria-label="Brand colour"
                onChange={(e) => setBrand(e.target.value)} />
            </label>
            <input className="hex" value={brand} aria-label="Brand colour as hex" spellCheck={false} maxLength={7}
              onChange={(e) => setBrand(e.target.value)} />
          </div>
          <button type="submit" className="primary wide" disabled={!isHex(brand)}>
            <Icon name="wand" size={16} />Build palette
          </button>
        </form>
        <p className="hint">Fills the button and tints the live signal, then pushes every pair to WCAG AA in light and dark.</p>
      </section>

      <section>
        <h2><Icon name="shape" size={16} />Shape and type</h2>
        <div className="range">
          <label htmlFor="radius">Corner radius</label>
          <output htmlFor="radius">{theme.radius}px</output>
          <input id="radius" type="range" min={0} max={32} value={theme.radius}
            style={{ '--fill': `${(theme.radius / 32) * 100}%` } as React.CSSProperties}
            onChange={(e) => set({ ...theme, radius: Number(e.target.value) }, true)} />
        </div>
        <label className="select" htmlFor="font">
          <span>Font</span>
          <span className="select-box">
            <select id="font" value={theme.font} onChange={(e) => set({ ...theme, font: e.target.value })}>
              {FONTS.map((f) => <option key={f.family} value={f.family}>{f.label}</option>)}
            </select>
            <Icon name="chevron" size={16} />
          </span>
        </label>
        <p className="font-sample" style={{
          fontFamily: theme.font === INHERIT_FONT ? 'inherit' : fontStack(theme.font),
          borderRadius: theme.radius,
        }}>
          Something calm to read tonight?
        </p>
      </section>
    </aside>
  );
}

function TokensTab({ theme, mode, set }: PanelProps) {
  const setColor = (key: ColorKey, v: string) => set({ ...theme, [mode]: { ...theme[mode], [key]: v } }, true);
  return (
    <div className="tab-body">
      <p className="hint top">Editing the <b>{mode}</b> palette. Switch Light or Dark in the top bar.</p>
      {GROUPS.map((g) => (
        <details key={g.title} open>
          <summary><span>{g.title}</span><Icon name="chevron" size={16} /></summary>
          {g.keys.map(({ key, label }) => (
            <ColorRow key={key} id={key} label={label} value={theme[mode][key]} onChange={(v) => setColor(key, v)} />
          ))}
        </details>
      ))}
    </div>
  );
}

function ContrastTab({ theme, mode, set, toast }: PanelProps) {
  const p = theme[mode];
  const rows = CHECKS.map((c) => ({ ...c, ratio: contrast(p[c.fg], p[c.bg]) }));
  const failing = rows.filter((r) => r.ratio < r.target);
  const fix = (fg: ColorKey, bg: ColorKey, target: number) => set({ ...theme, [mode]: { ...p, [fg]: reach(p[fg], p[bg], target) } });
  const fixAll = () => {
    const next = { ...p };
    for (const r of failing) {
      next[r.fg] = reach(next[r.fg], next[r.bg], r.target);
    }
    set({ ...theme, [mode]: next });
    toast(`${failing.length} ${failing.length === 1 ? 'pair' : 'pairs'} fixed`);
  };
  return (
    <div className="tab-body">
      <div className="score" data-fail={failing.length > 0 || undefined}>
        <b>{rows.length - failing.length}<small>/{rows.length}</small></b>
        <span>{failing.length ? `pairs pass in ${mode} mode` : `All pairs pass WCAG 2.2 in ${mode} mode`}</span>
        {failing.length ? <button type="button" className="primary" onClick={fixAll}>Fix all</button> : null}
      </div>
      <ul className="checks">
        {rows.map((r) => {
          const g = grade(r.ratio, r.target);
          return (
            <li key={r.label} data-fail={g === 'Fail' || undefined}>
              <span className="pair" aria-hidden="true" style={{ background: p[r.bg], color: p[r.fg] }}>Aa</span>
              <span className="what">{r.label}<small>{r.ratio.toFixed(2)}:1, needs {r.target}:1</small></span>
              {g === 'Fail' ? (
                <button type="button" className="ghost" onClick={() => fix(r.fg, r.bg, r.target)}>Fix</button>
              ) : <span className="grade">{g}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CssTab({ css, all, setAll, copy }: { css: string; all: boolean; setAll: (v: boolean) => void; copy: () => void }) {
  return (
    <div className="tab-body">
      <div className="css-head">
        <label className="switch">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />
          <span aria-hidden="true" />
          Every token
        </label>
        <button type="button" className="ghost" onClick={copy}><Icon name="copy" size={15} />Copy</button>
      </div>
      <pre id="css" tabIndex={0}><code>{css}</code></pre>
      <p className="hint">Paste it after the SDK&apos;s stylesheet. It styles the React modules and the
        {' '}<code>&lt;aiconnect-chat&gt;</code> Web Components alike.</p>
    </div>
  );
}

type Tab = 'tokens' | 'contrast' | 'css';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'tokens', label: 'Tokens', icon: 'sliders' },
  { id: 'contrast', label: 'Contrast', icon: 'contrast' },
  { id: 'css', label: 'CSS', icon: 'code' },
];

const SCENES: { id: SceneId; label: string; icon: IconName }[] = [
  { id: 'all', label: 'All', icon: 'grid' },
  { id: 'chat', label: 'Chat', icon: 'chat' },
  { id: 'popup', label: 'Popup', icon: 'phone' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'error', label: 'Error', icon: 'alert' },
];

export function App() {
  const { theme, set, undo, redo, canUndo, canRedo } = useHistory();
  const [mode, setMode] = useState<Mode>('light');
  const [lang, setLang] = useState<Lang>('en');
  const [run, setRun] = useState(0);
  const [scene, setScene] = useState<SceneId>('all');
  const [tab, setTab] = useState<Tab>('tokens');
  const [all, setAll] = useState(false);
  const toast = useToast();
  useFont(theme.font);

  const css = useMemo(() => exportCss(theme, all), [theme, all]);
  const p = theme[mode];
  const failing = CHECKS.filter((c) => contrast(p[c.fg], p[c.bg]) < c.target).length;

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(css);
      toast.show('CSS copied');
    } catch {
      setTab('css');
      toast.show('Select the CSS and copy it');
    }
  }, [css, toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || e.target instanceof HTMLInputElement) {
        return;
      }
      e.preventDefault();
      if (e.shiftKey) {
        redo();
      } else {
        undo();
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const replay = (next: Lang = lang) => {
    forgetConversations();
    setLang(next);
    setRun((r) => r + 1);
  };

  const panel: PanelProps = { theme, mode, set, toast: toast.show };

  return (
    <div className="app" data-ui={mode}>
      <style>{previewCss(theme)}</style>

      <header className="bar">
        <div className="lockup">
          <span className="logo" aria-hidden="true"><Icon name="palette" size={18} /></span>
          <span>
            <b>Theme Studio</b>
            <small>for AI Connect {SDK_VERSION}</small>
          </span>
        </div>
        <div className="bar-mid">
          <Segmented label="Theme" value={mode} onChange={setMode}
            options={[{ id: 'light', label: 'Light', icon: 'sun' }, { id: 'dark', label: 'Dark', icon: 'moon' }]} />
          <Segmented label="Language" value={lang} onChange={(l) => replay(l)}
            options={[{ id: 'en', label: 'English', icon: 'globe' }, { id: 'ar', label: 'العربية' }]} />
        </div>
        <div className="bar-end">
          <button type="button" className="status" data-fail={failing > 0 || undefined} onClick={() => setTab('contrast')}>
            <i aria-hidden="true" />
            {failing ? `${failing} ${failing === 1 ? 'pair fails' : 'pairs fail'}` : 'Contrast passes'}
          </button>
          <button type="button" className="primary" onClick={copy}><Icon name="copy" size={16} />Copy CSS</button>
        </div>
      </header>

      <StartPanel {...panel} />

      <main className="canvas">
        <div className="toast" role="status" aria-live="polite" data-show={toast.text ? '' : undefined}>
          {toast.text ? <><Icon name="check" size={15} />{toast.text}</> : null}
        </div>
        <Previews mode={mode} lang={lang} run={run} scene={scene} />
        <p className="sample">Sample shop and answers. A stand-in wallet answers, so no AI account is needed.</p>
        <nav className="dock" aria-label="Canvas tools">
          <div className="dock-group" role="radiogroup" aria-label="Scenes">
            {SCENES.map((s) => (
              <button key={s.id} type="button" role="radio" aria-checked={scene === s.id} title={s.label}
                onClick={() => setScene(s.id)}>
                <Icon name={s.icon} /><span>{s.label}</span>
              </button>
            ))}
          </div>
          <span className="dock-rule" aria-hidden="true" />
          <button type="button" onClick={undo} disabled={!canUndo} title="Undo" aria-label="Undo"><Icon name="undo" /></button>
          <button type="button" onClick={redo} disabled={!canRedo} title="Redo" aria-label="Redo"><Icon name="redo" /></button>
          <span className="dock-rule" aria-hidden="true" />
          <button type="button" onClick={() => replay()} title="Replay the conversations" aria-label="Replay">
            <Icon name="replay" />
          </button>
          <button type="button" onClick={() => {
            set(DEFAULT_THEME);
            toast.show('Back to the SDK theme');
          }} title="Reset to the SDK theme" aria-label="Reset"><Icon name="reset" /></button>
        </nav>
      </main>

      <aside className="panel inspect" aria-label="Inspector">
        <div className="tabs" role="tablist" aria-label="Inspector">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
              <Icon name={t.icon} size={16} />{t.label}
              {t.id === 'contrast' && failing ? <em>{failing}</em> : null}
            </button>
          ))}
        </div>
        {tab === 'tokens' ? <TokensTab {...panel} /> : null}
        {tab === 'contrast' ? <ContrastTab {...panel} /> : null}
        {tab === 'css' ? <CssTab css={css} all={all} setAll={setAll} copy={copy} /> : null}
      </aside>
    </div>
  );
}
