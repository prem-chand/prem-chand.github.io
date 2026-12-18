---
name: Prem Chand
description: "Phase portrait" personal site: rounded cards in Plex Mono over an animated vector-field background
---

# Design system

## Feel
Calm and technical, with a nod to dynamics and control. Text is set in a monospace face,
headings in a matching sans. Content sits in one rounded card in a narrow centred column.
Behind it, particles stream along the vector field of a 2D dynamical system, and visitors
can release tracers that follow the flow until they settle.

## Themes
Switched by the toggle in the top bar and saved in `localStorage` (`theme`).

| Token | night (default) | paper |
| --- | --- | --- |
| background | `#0b0f14` blue-black | `#f5f3ee` warm paper |
| card | translucent `#10161e` | translucent white |
| border | `#223040` | `#d8d2c4` |
| heading | `#eef3f7` | `#14191f` |
| text | `#c3ccd5` | `#2b323a` |
| dim (labels, meta) | `#8796a5` | `#5c6670` |
| accent | teal `#5eead4` | deep teal `#0f766e` |
| tracer | warm orange | burnt orange |

All text colours pass WCAG AA (4.5:1). Print styles switch to black on white.

## Type
- IBM Plex Mono for body text, labels and code, 15px, line height 1.7.
- IBM Plex Sans (500/600) for headings and the site name.
- Labels are small uppercase with letter spacing.

## Layout
- `.shell`: max width 720px, centred.
- Top bar: site name with a ringed accent dot, nav links with an accent underline for the
  current page, pill-shaped theme toggle. A single rule below it, no box.
- `.card`: the main content, 10px radius, soft shadow, light blur over the background.
- Footer: phase portrait controls, links, copyright and "top" link on one rule.

## Patterns
- **Numbered sections**: `h2` inside `.page` gets a counter (`01`, `02`) in the accent
  colour and a rule that runs to the right edge.
- **Entry**: thin accent bar on the left, uppercase label (`2022 · journal · RA-L`),
  title, then authors or a summary, then link chips.
- **Chips**: rounded outline pills for `pdf ↗`, `abstract ▾`, `bibtex ▾`.
- **Topics**: filled pills on the home page.
- **Buttons**: rounded pills; the first action is filled with the accent.
- **Work items and projects** show their equation in the accent colour above the title.

## Background (`assets/js/flowfield.js`)
- Systems: Van der Pol (default), damped pendulum, Duffing double well, Hopf normal form, Lorenz attractor (3D, drawn in the x-z plane).
  Choice saved in `localStorage` (`flow`).
- Click empty background to release a tracer (up to 3). Press `c` to clear.
- Pauses when the tab is hidden. With `prefers-reduced-motion`, draws one still set of streamlines.

## Content sources
- Publications: `data/publications.yaml` (all on `/work/`).
- Current work: `data/work.yaml` (home shows the first 4; all on `/work/`).
- Projects: `data/projects.yaml`.
- Headline and topics: `hugo.toml` `[params]`.
