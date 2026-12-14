# Direction and later phases

## Art direction target

Not a cartoon farm. A **seriously advanced farming management simulator**: the reference points are ASCII graphics, a MUD, and Dwarf Fortress.

| Surface | Direction |
|---|---|
| Farm map | The one illustrated surface: acre-proportional SVG, ASCII frame, furrow texture for fallow ground, crop colour by species, stage glyphs. |
| Everything else | A terminal with better typography: tight mono for numbers and ids, humanist sans for prose, box-drawing frames only where they carry structure. |
| Palette | Warm earth tones for the farm stage; the existing phase gradients (amber morning, orange evening, indigo night) for time. |
| Iconography | Text glyphs and short badges (`HEN`, `COW`, `BEE`, `B`) before any icon library, in the spirit of a roguelike. |

Why this is the right call: the engine's depth is the product, the player's fantasy is *running a farm well*, and an ASCII/tactile-terminal style is honest about what the software is while still being charming. It also costs orders of magnitude less than illustrated 2D assets and scales to hundreds of entities.

## Phase 0 - stop the bleeding (not implemented here)

Cheap, pure-subtraction wins:

1. Cap "Today at the farm" to 3 unique suggestions (partially addressed in phase 2 via tool dedupe).
2. Crew buttons use action labels, not `tool.name`.
3. Move benchmark metadata into run details (done in phase 1).
4. Hide the Plan tray until needed (done in phase 1 via tray tab).
5. Collapse the four time controls (done in phase 1).
6. Delete duplicated badges (done in phase 1).
7. Copy fixes: "Devorm a herd" -> "Deworm a herd", lowercase `in_progress` status.

## Phase 3 - first ten minutes

- Replace the four-wall onboarding dialog with one card plus in-context coach marks.
- First goal: plant -> harvest -> sell in under five minutes, each step ending in a real success.
- Unlock systems over week 1: Market after first harvest, Plan at day 3, Crew on first hire, futures after a season.
- Why: progressive disclosure is the highest-leverage fix for overwhelm; it turns the same complexity into "the game opening up".

## Phase 4 - feel

Within the existing juice policy (`juice.ts`: Guided = level 2, milestones = 3):

- Cash count-up with delta colour on settlement.
- Harvest burst on the field tile with a yield number.
- Day-transition wipe (sunrise gradient sweep).
- Milestone fanfare at level 3, rare and player-caused.
- Round-pip drain, button press squash, growth-stage ticks.
- Opt-in sound, motion setting, reduced-motion fallbacks (CSS already supports them).

## Phase 5 - identity

- Procedural SVG farm scene improvements: trees, barn silhouette, tractor glyph, animal pen glyphs.
- Humanist sans for play, monospace reserved for evidence/replay.
- Day-cycle and season theming on the HUD and map.
- Optional single-line journal voice from a farmhand or neighbour.

## Phase 6 - progression that matters (cosmetic only)

- Objectives become a quest chain with cosmetic unlocks: barn colours, field signs, a farmhand avatar, titles.
- Season report card with a letter grade at the end.
- Milestones grant titles and cosmetic upgrades.
- **No mechanical unlocks that change information or capability**, so benchmark comparability is untouched. State this once in run details, not on every panel.

## Phase 7 - polish and accessibility

- 12-14px minimum body text in play.
- Contrast fixes on muted metadata.
- Full focus order, keyboard shortcut map, colour-blind-safe palette.
- ARIA labels on the farm scene, reduced-motion parity.

## Phase 8 - validation without playtesters

Per `theories/game-ux-theory.md` section 12:

- Heuristic pass against the ten questions in `UX_LENS.md`.
- Cognitive walkthrough of the first five minutes.
- Cold-start self-test: new farm, no docs.
- Error injection: blocked action, zero cash, full elevator.
- Instrumentation events: `action_chosen`, `action_blocked`, `suggestion_clicked`, `panel_opened`, `time_to_first_harvest`.
- Write results into `gameplay_ux_reports/`.
