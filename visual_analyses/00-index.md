# Guided Farm visual analysis - index

This directory holds the design critique, the report card and the restructuring plans for the Guided Farm ("videogame") surface of the FarmBench dashboard.

| File | Contents |
|---|---|
| [01-critique-and-grades.md](01-critique-and-grades.md) | The full constructive critique and the graded report card (45 aspects), grounded in source. |
| [02-phase-1-game-frame.md](02-phase-1-game-frame.md) | Plan for the layout restructure: HUD strip, farm centre stage, action dock, on-demand tray. |
| [03-phase-2-action-economy.md](03-phase-2-action-economy.md) | Plan for the action economy: intent grouping, chip consequence lines, round pips, one recommendation. |
| [04-later-phases-and-direction.md](04-later-phases-and-direction.md) | Art direction target (ASCII/MUD farm terminal), and the remaining phases 0 and 3-8 with justifications. |
| [05-implementation-log.md](05-implementation-log.md) | What was actually implemented for phases 1-2, files touched, and verification evidence. |
| [06-phases-3-7-implementation.md](06-phases-3-7-implementation.md) | Phases 3-7: learnability, feel, identity, cosmetic progression and the accessibility pass, with verification. |

## Context

- The surface analysed is `src/_astro/src/islands/GameScreen.tsx` and the components it renders under `src/_astro/src/components/game/`.
- The standard applied is the project's own: [`gameplay_ux_prompts/UX_LENS.md`](../../gameplay_ux_prompts/UX_LENS.md) and [`theories/game-ux-theory.md`](../../theories/game-ux-theory.md). Guided Farm must reach *Usable -> Convenient -> Pleasurable -> Meaningful*; "a boring Guided Farm is a failure".
- The aesthetic target is explicitly **not** a cartoon 2D/3D farm. It is a seriously advanced farming management simulator: ASCII graphics, a MUD, or a Dwarf-Fortress-style terminal farm is the closest comparison. The SVG farm map is the one illustrated surface; everything else should be a coherent, legible terminal-with-better-typography.
- Gamification stays **cosmetic only** so benchmark comparability is untouched.

## Grade key

**A+** exceptional, **A** excellent, **B** good, **C** adequate, **D** deficient, **F** failing, **Inc** not enough evidence.
