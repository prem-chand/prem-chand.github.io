---
name: Prem Chand
description: Monospace terminal-panel personal site over an animated optimization-landscape background
---

# Design system

## Feel
Quiet, technical, a little playful. Everything is set in one monospace face on a black
background. Content sits in bordered panels in a narrow centred column. Behind the panels,
a dot field draws an optimization surface, and visitors can drop balls that roll downhill
by gradient descent with momentum.

## Themes
Two palettes, switched by the `[mono]`/`[amber]` toggle in the nav and saved in
`localStorage` (`theme`). Both are dark.

| Token | mono | amber |
| --- | --- | --- |
| background | `#000` | near-black brown |
| panel | translucent black | translucent brown-black |
| border | `#2b2b2b` | `#3f2a0c` |
| heading | `#fff` | `#ffab3d` |
| text | `#d0d0d0` | `#e8962f` |
| dim (labels, meta) | `#8f8f8f` | `#b0772f` |

All text colours pass WCAG AA (4.5:1) on their background. Print styles switch to black on white.

## Type
- JetBrains Mono, 15px base, line height 1.65. No second family.
- Headings use weight, not size jumps. `h2` sections carry a thin rule under them.
- Links and actions are lowercase.

## Layout
- `.shell`: max width 680px, centred.
- `.panel`: 1px border on the translucent panel colour. The nav, the page body and the
  footer controls are each a panel.
- Below the footer, `.playground` leaves empty space so the landscape can be played with.

## Patterns
- **Entry**: a dim label line in brackets (`[2022] Journal · RA-L`), a bold title,
  then authors or a summary, then bracketed links (`[pdf] [abstract] [bibtex]`).
- **Bracket links**: `.bracket` adds `[` `]` with CSS.
- **Tags**: joined with ` · `.
- **Buttons**: `.btn`, a bordered box with no fill.
- **Back to top**: bordered button at the bottom right.

## Landscape (`assets/js/landscape.js`)
- Surfaces: six-hump camel (default), Himmelblau, Rosenbrock, Rastrigin. Choice saved in
  `localStorage` (`surface`).
- Click empty background to add a ball (up to 3). Press `c` to clear.
- Pauses when the tab is hidden. With `prefers-reduced-motion`, draws a still field.

## Content sources
- Publications: `data/publications.yaml` (shown on home where `selected: true` and on `/research/`).
- Research directions: `data/directions.yaml`.
- Site handle, headline and topics: `hugo.toml` `[params]`.
