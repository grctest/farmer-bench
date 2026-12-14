# Implementation log - phases 3-7

## Scope

Learnability, feel, identity, cosmetic progression and the accessibility polish pass for Guided Farm. No engine change and no benchmark comparability change: every reward is cosmetic (titles, barn paint, reward text), and every unlock gates a *convenience panel*, never information or capability.

## Phase 3 - first ten minutes

| Change | File |
|---|---|
| One welcome card (title, body, four bullets) replaces the four-step tour. | `game/onboarding.ts`, `components/game/onboarding-dialog.tsx` |
| Quest ladder: next unfinished quest highlighted with an Open button, two upcoming, the rest folded. | `game/learnability.ts`, `components/game/farm-summary.tsx` |
| Objectives reordered to the core loop first: plant, tend, harvest, sell, then the specialist quests, then day 7. | `game/tutorial.ts` |
| Objectives carry the guided action that completes them. | `game/tutorial.ts` |
| First-day coach mark pointing at the recommended chore, dismissible and remembered per session. | `components/game/action-dock.tsx`, `islands/GameScreen.tsx` |
| Plan tray locks until day 3 or three chores, with the reason shown in place of the panel. | `game/learnability.ts`, `components/game/game-tray.tsx` |

Why: the project's own lens says learnability gates usability, and a new player can hold about three goals. The unlock is deliberately limited to the Plan tray: gating action categories or the Office would hide capability rather than teach it.

## Phase 4 - feel

| Change | File |
|---|---|
| Cash reads out with a count-up and the turn's delta. | `hooks/use-count-up.ts`, `components/game/cash-readout.tsx` |
| Reduced motion is honoured by JS animation, not only CSS. | `hooks/use-reduced-motion.ts` |
| Field burst on a successful chore against the selected field. | `components/game/farm-board.tsx`, `islands/GameScreen.tsx` |
| Milestone toasts use a fanfare animation. | `components/common/toaster.tsx`, `styles/global.css` |
| Round pips animate as they drain. | `components/game/farm-summary.tsx` |
| Chips and tabs press-squash. | `components/game/action-dock.tsx` |
| Opt-in synthesized cues for success, failure and milestones (WebAudio, no assets, default off). | `lib/sfx.ts`, `state/ui-state.ts`, `islands/GameScreen.tsx` |
| Sound and reduce-motion preferences in Settings. | `islands/SettingsScreen.tsx`, `islands/PreferencesApplier.tsx` |

Why: `game/ux-theory` and `theories/juice-theory.md` cap Guided Farm at level 2 with level 3 at milestones. All cues are redundant (the journal text still says what happened), sound is opt-in, and the numbers always end on the settled value.

## Phase 5 - identity

| Change | File |
|---|---|
| Farmstead scene: season-tinted ground, sun or moon by phase, trees, fence, barn and silo, tractor, herd pens, hives. | `components/game/farm-scene.tsx` |
| Barn paint is earned (see phase 6). | `game/cosmetics.ts` |
| Crop legend names every colour used on the map. | `components/game/farm-board.tsx` |
| Farmhand voice line in the day recap, with the phase gradient and a stamp. | `game/voice.ts`, `components/game/day-recap-dialog.tsx` |
| Species glyphs shared between the map scene and the herd tiles. | `game/species-glyph.ts` |

Why: the target is an advanced simulator in an ASCII/MUD tradition, not a cartoon farm. The scene is deliberately schematic terminal iconography; the only illustrated surface stays the SVG farmstead.

## Phase 6 - cosmetic progression

| Change | File |
|---|---|
| Milestone -> cosmetic reward and title ladder; highest earned title shown in the HUD and season recap. | `game/cosmetics.ts`, `components/game/farm-summary.tsx`, `components/game/season-recap.tsx` |
| Milestones panel lists each reward and marks earned ones. | `components/game/achievements-panel.tsx` |
| Barn paint warms as deeds accumulate. | `game/cosmetics.ts`, `components/game/farm-scene.tsx` |

Why: progression needs a reward, but the benchmark forbids rewards that change capability or information. Cosmetics are the only kind of reward that is completely safe for comparability.

## Phase 7 - polish and accessibility

| Change | File |
|---|---|
| Play-surface text raised to 12px and up (chips, tabs, map tiles, legends, pips). | several |
| Keyboard shortcuts `?`, `n`, `r`, `h/j/q/c/p`, ignored while typing or while a modal is open; `?` opens a help dialog. | `hooks/use-hotkeys.ts`, `game/tray-tabs.ts`, `components/game/keyboard-help.tsx`, `islands/GameScreen.tsx` |
| Tray is controlled by the island so shortcuts can switch tabs. | `components/game/game-tray.tsx` |
| ARIA: map description, pressed state and names for herd and building tiles, progressbar on the quest ladder, labelled tablist/tabpanel. | `components/game/farm-board.tsx`, `components/game/farm-summary.tsx`, `components/game/game-tray.tsx` |
| Focus rings on chips, map nodes, nav links and tray tabs. | several |
| Manual reduce-motion setting in addition to the OS query. | `state/ui-state.ts`, `islands/PreferencesApplier.tsx`, `styles/global.css` |
| Colour is never the only carrier: crop legend names each colour, health bands keep words, pips keep a count. | `components/game/farm-board.tsx`, `components/game/farm-summary.tsx` |

## Verification

Environment: Bun 1.4.5 at `/workspace/.bun/bin/bun`.

| Check | Command | Result |
|---|---|---|
| Astro typecheck | `astro check` (in `src/_astro`) | 0 errors, 0 warnings, 2 pre-existing hints |
| Full web test suite | `bun test` (in `src/_astro`) | 1307 pass, 0 fail across 103 files |
| Lint and format | `bunx biome check src/_astro` | exit 0 |
| Production build | `bun run build` (in `src/_astro`) | 7 pages built |

New tests: `learnability.test.ts` (quest ladder, plan unlock, coach), `cosmetics.test.ts` (reward lookup, earned set, title ladder, barn tint), `voice.test.ts` (determinism, fallbacks, delta and mail lines).

Not verified here: a browser screenshot pass, and real audio playback. The scene, the count-up and the sound are covered structurally by component tests and typecheck only.

## Incidental fix

The re-run checker surfaced three pre-existing type errors in uncommitted work in `game/action-catalog.ts`: the entity-option cache was annotated with a narrower type than `buildEntityOptions` returns, so `detail`, `group` and `disabled` were unreadable. The cache value type now uses `ReturnType<typeof buildEntityOptions>`. No behaviour change.

## Remaining gaps

- No 3D or photographic farm art by design; the scene is schematic ASCII/MUD-style.
- Sound is synthesized tones, not a soundtrack; there is no music.
- Unlocks are limited to the Plan tray; a fuller week-one unlock schedule would need engine-side guidance about when each domain becomes relevant.
- Real-player validation is still out of reach for a solo developer; phase 8 (heuristic pass, cognitive walkthrough, instrumentation) remains.
