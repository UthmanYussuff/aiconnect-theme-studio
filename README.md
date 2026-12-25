# Theme Studio for AI Connect

A visual editor for the `--aic-*` design tokens of [AI Connect](https://github.com/tensorpass/aiconnect), the SDK that puts an AI chat on a website and answers on each visitor's own AI account.

Pick a preset or one brand colour, tune colours, corner radius and font for light and dark mode, and watch the SDK's real modules restyle live: a chat card, the popup on a phone, the search bar and the error state, in English or Arabic (right to left). A contrast panel checks ten colour pairs against WCAG 2.2 and fixes a failing one in a click. Copy the CSS and paste it after the SDK's stylesheet.

## How it works

- The previews are `AiChatInline`, `AiChatPopup` and `AiSearch` from `@tensorpass/aiconnect-react` 0.1.27, not screenshots.
- A stand-in for AI Wallet (`src/wallet.ts`) answers every question with a sample reply, so nobody needs an AI account to try the studio.
- "Build palette" derives both modes from one colour: the brand fills the primary button and tints the live signal, and every pair that carries text or a state is pushed in lightness until it meets its target (4.5:1 for text, 3:1 for controls and state cues), keeping the hue.
- The export holds only the tokens that differ from the SDK's defaults, for `:root`, `[data-aic-theme='dark']` and the `auto` theme on a dark system. Tick "Every token" for the full set.
- The theme is remembered in the browser, with Undo (Ctrl or Cmd + Z).

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static files in dist/
```

Node.js 20 or later. `dist/` is a static site: any static host works (Vercel, Netlify, GitHub Pages).

## Files

| File | What it holds |
| --- | --- |
| `src/tokens.ts` | The tokens, their defaults, presets, the brand palette and the CSS export |
| `src/color.ts` | Contrast, mixing and the lightness search |
| `src/Preview.tsx` | The four live scenes |
| `src/App.tsx` | The app shell, controls, contrast checks, export, undo |
| `src/studio.css` | The studio's own look: side panels, dotted canvas, bottom dock |
| `src/icons.tsx` | The line icons |
| `src/wallet.ts` | The stand-in wallet |

## Made with

Designed and built by UthmanYussuff with Claude Opus 5.5, which helped write the code and this README.

This is an independent project, not an official TensorPass product.

Licence: Apache 2.0, like AI Connect.
