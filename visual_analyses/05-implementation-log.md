# Implementation log - phases 1-2

## Scope

Implemented the full phase 1 (game frame) and phase 2 (action economy) restructure of the Guided Farm surface, with cosmetic-only gamification and no benchmark comparability change.

## Files created

| File | Purpose |
|---|---|
| `src/_astro/src/game/action-intents.ts` | Intent taxonomy, verb -> intent map, regrouping, chip consequence/cost text. |
| `src/_astro/src/components/game/action-dock.tsx` | Recommended chore hero, intent tabs, search, two-line chore chips. |
| `src/_astro/src/components/game/game-tray.tsx` | Tabbed on-demand tray with accessible tablist/tabpanel wiring. |
| `src/_astro/tests/action-intents.test.ts` | Unit tests for intent mapping, regrouping and chip text (8 tests). |
| `src/_astro/tests/action-dock.test.tsx` | Render tests for recommendation, tabs, blocked reasons and time actions (4 tests). |

## Files changed

| File | Change |
|---|---|
| `src/_astro/src/components/game/farm-summary.tsx` | `Hud` rewritten as the single HUD strip: phase chip, cash/debt/net worth, weather, `RoundPips`, Next phase, Rest, and a Run details disclosure holding ruleset/difficulty, fidelity, mode/autonomy/status, catalog pin, world scope, horizon, season journey, phase strip, header lines, power seam, strike meter and weather strip. Fidelity warning stays visible when fidelity is not full. `Objectives` unchanged. |
| `src/_astro/src/components/game/farm-board.tsx` | Fallow fields render a furrow pattern; labels scale with tile size; stage text when room; deliberate farmstead header; empty-map hint. |
| `src/_astro/src/components/game/workforce-panel.tsx` | Crew shortcuts use player labels ("Hire a worker"), with the raw tool name kept in the title. |
| `src/_astro/src/components/game/farm-desk.tsx` | Header no longer repeats day/phase/actions left (now owned by the HUD). |
| `src/_astro/src/game/suggestions.ts` | Alert-derived suggestions dedupe per enabling tool and are titled "Check <plain name>". |
| `src/_astro/src/islands/GameScreen.tsx` | Recomposed: HUD strip, quiet utility row (Office/Shop/Records/More tools/Handbook, deadline chip, End run), farm map centre stage, selected-entity card, `ActionDock`, `GameTray`. Added a recommendation memo derived from `buildSuggestions`. Removed the flat action wall, the always-on right rail and the duplicated header badges. |
| `CHANGELOG.md` | Entry under Unreleased; comparability unchanged. |

## Design decisions made during implementation

- **Native `<details>` for Run details** instead of a popover or menu: keyboard and screen-reader accessible for free, no extra open/close state, cannot get stuck open across re-renders.
- **Intent tabs instead of five stacked intent sections:** at most one intent's chips render at a time, which bounds the wall to roughly a fifth of its former size. Search deliberately spans every intent.
- **Blocked chips stay visible but muted inside their intent**, collapsed behind a "N locked chores - what unlocks later" disclosure with the reason on each chip's face: hiding them entirely removes the discovery that teaches the farm's depth, but showing 22 of them flat is noise.
- **Search results render flat**, including locked chores, because a player who searched for a name wants to see it even when it is blocked.
- **Selection-aware default tab:** selecting a field or herd opens the matching intent until the player explicitly picks a tab.
- **No invented prices:** the engine publishes no flat cash price per action, so chips show the round cost and say "priced in preview" only when an input is actually priced.
- **Tray as tabs, not a modal sheet:** the farm stays visible while the player reads, which matters when cross-referencing a journal line with a field.

## Verification

Environment: Bun 1.4.5 at `/workspace/.bun/bin/bun`.

| Check | Command | Result |
|---|---|---|
| Astro typecheck | `astro check` (in `src/_astro`) | 0 errors, 0 warnings, 2 pre-existing hints in `processing-batch-wizard.tsx` |
| Full web test suite | `bun test` (in `src/_astro`) | 1287 pass, 0 fail across 99 files |
| Lint and format | `bunx biome check src/_astro ...` | exit 0, no diagnostics |

Not verified here: a browser screenshot pass. The layout is asserted structurally by the component tests only; narrow-screen stacking below `xl` is an open item.

## Known gaps left for later phases

- Phase 0 copy fixes: "Devorm" was not found in source (source already says "Deworm a herd"); lowercase `in_progress` status still renders raw in places.
- Phase 3 learnability: onboarding is still a four-step text dialog; unlock gating not implemented.
- Phase 4 feel: no new juice beyond existing classes; no sound.
- Phase 5 identity: map is still the only illustrated surface.
- Phase 6 progression: milestones still grant no cosmetic rewards.
