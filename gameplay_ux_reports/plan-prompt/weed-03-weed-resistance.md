# Weed-tool ladder and resistance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/weed-03-weed-resistance.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a resistance history card with bands, mode meters, per-target tables and a same-mode spray gate exist, but there is no per-mode level bar with a locked band, no lock banner, no advisory projection, no season chart, and the spray dialog never warns before the refusal.

## What the prompt asks for

- Make resistance a visible consequence of repeated same-mode spraying, under-dosing and bad tank mixes.
- Show the ladder as a real choice with trade-offs: weeder, hoe, herbicide - cost, hours, fit.
- Warn before a spray that will push resistance, and explain the rotation that avoids it.
- Lock out a mode at the resistance limit, with a path back through other tools.
- Persist resistance across seasons so the long-term cost of shortcuts is visible.
- Provide a Resistance chip, a Resistance card (one row per mode with a level bar, band, trend and last use), spray-dialog warning chips with fixes, a season history and an advisory projection.
- Never hide the resistance cost of a quick herbicide pass versus mechanical control.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Resistance chip on the field card | no | no | no | Resistance appears only inside the Pest desk and alert text (`pest-desk.tsx:717-729`; `observe-alerts.ts:2312-2327`) |
| Resistance card: per-mode level bar, band, trend, last used | partial | partial | no | History entries are target-based with a `low/watch/high` band (`pest-plan.ts:269-413`), rendered as a four-segment mode meter and a mode/uses/last-day table (`pest-desk.tsx:826-930`); no trend arrow and no `locked` band |
| Ladder table with resistance effect per tool | partial | partial | no | `scout_field` returns a cost-ordered `weedLadder` with cost, hours and chemical flag (`farmbench/tools/registry/field-work.ts:995-1008`), but no component renders it and no row carries a resistance effect |
| Same-mode streak warning before spraying | partial | partial | no | Triage preview shows `Resistance risk N modes` and a rotation note (`pest-triage-wizard.tsx:157-159, 203-207, 260-266`); the spray form itself has no warning (`action-catalog.ts:106-114`; `action-dialog.tsx:84-198`) |
| Under-dose warning and `Set the label dose` | no | no | no | `subLabelRateOutcome` exists (`application-constraints.ts:1094-1119`) but nothing in `src/_astro` references it |
| Tank-mix conflict warning and `Remove one product` | no | partial | no | The changeover/residue gate is engine-side (`sprayer-hygiene.ts:255-290`); tank mix is only reachable through the expert JSON editor (`action-dialog.tsx:200-210`) |
| Preview of resistance before/after | no | no | no | The preview is the generic engine result (`action-dialog.tsx:249-382`); no resistance delta line |
| Lock banner with an alternative | partial | partial | no | `spray_field` refuses at resistance 0.9 with `RESISTANCE_LIMIT` and enabling tools (`field-work-resistance.ts:24, 259-271`); the refusal is a generic outcome banner (`outcome-banner.tsx:197-238`), and the band type has no `locked` state (`pest-plan.ts:269`) |
| Season history (stacked bar + table) | partial | partial | no | Only a per-target table of mode uses and last day (`pest-desk.tsx:885-921`); no season grouping or stacked bar |
| Projection panel labelled advisory | no | no | no | `projectResistanceTrajectory` exists (`pests.ts:1187-1223`) but is exposed by no tool or observation; nothing renders it |
| Cross-season persistence visible | partial | partial | no | The engine derives resistance from prior-year sprays (`agronomy.ts:614-730`) and the card shows `lastDay` (`pest-desk.tsx:910-916`), but there is no season-by-season view |
| Rejected spray changes nothing and is journaled | yes | yes | no | The gate runs before the work order is booked (`field-work.ts:421-436`); the general journal records the refusal (`journal-panel.tsx:281-343`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The card shows a proxy, not the engine's resistance.** `resistanceHistory` bands come from distinct-mode counts and repeats (`pest-plan.ts:383-388`), while the spray gate uses `fieldMoaResistance` (`field-work-resistance.ts:31-34`; `agronomy.ts:620-730`). The panel can read `low` while the gate is near its limit.
- **The persisted per-field resistance is projected but unused.** `sprayResistance` carries `sameModeResistance` and the last spray (`observe.ts:886-901`), and nothing in `src/_astro` reads it.
- **No lock is visible before it fires.** There is no `locked` band, no banner and no disabled spray action; the player learns the limit only from the refusal (`field-work-resistance.ts:259-271`).
- **Warnings live in the wrong place.** The triage wizard warns, but the player usually books from the spray action or the pest desk quick actions (`pest-desk.tsx:731-754`), where no warning appears.
- **Under-dosing is invisible.** The rate field has no label maximum or warning; the penalty exists only in the engine (`application-constraints.ts:1094-1119`; `resistanceFactorAfterSpray` at `:1805-1826`).
- **Tank mix is expert-only.** Optional spray inputs are collapsed (`action-dialog.tsx:189-198`) and `tankMixIds` is not in the catalog action's extras (`action-catalog.ts:106-114`), so the conflict chip has no place to appear.
- **No projection.** The multi-season trajectory is engine-only (`pests.ts:1187-1223`), with no advisory panel.
- **No glossary anchor.** `resistance`, `mode of action` and `under-dose` are absent from `glossary.ts`.

## Proposed UX

- **`Resistance` chip** on the field card and in each Pest group row: a small shield glyph, the band word and the worst mode (`watch · grass`), opening the Resistance card.
- **Resistance card** (Pest desk -> Weeds sub-tab):
  - One row per mode: mode name, a segmented level bar with the band word (`low`, `watch`, `high`, `locked`), a trend arrow (flat/up) and `last used day N`.
  - A header line `Worst: grass at 0.72 - one more same-mode pass may lock it`.
  - A `Projection` disclosure headed `Advisory projection`, with a three-season mini-chart, a table toggle and the assumption sentence (`same mode each season, label dose, no tank-mix conflict`).
  - A season history: stacked bars by mode per season plus the table.
- **Spray dialog warning stack:** three chips above the rate field - `Same mode 3 times in a row` (`Fix: rotate to broadleaf`), `Under-dose` (`Fix: set the label dose 2.5 L/ac`), `Tank-mix conflict` (`Fix: remove <product>`) - each one sentence and one button. The rate input shows `of 2.5 L/ac label max`, and the preview adds `Resistance: grass 0.72 -> 0.82` with a `high` tone.
- **Lock banner:** `This mode is at its resistance limit - it will not be registered for this field this season.` with `Choose another mode` and `Use mechanical control`.
- **Ladder:** the scout's `weedLadder` rows in a table with a resistance-effect column (`none`, `low`, `mode-dependent`) and a Weeder/Hoe/Spray button.
- **Primary flow:** scout -> read the resistance rows -> choose mechanical to hold the line -> next season the card shows a flat trend -> one repeated spray pushes a row to `locked` -> the banner offers the alternatives.

## Data and server needs

- Render the existing `sprayResistance` field observation instead of recomputing from records (`observe.ts:886-901`).
- Publish the engine's per-mode resistance factors, not only a max, so the card can show each mode bar (`agronomy.ts:620-730`).
- Project `projectResistanceTrajectory` as an advisory slice with its assumptions (`pests.ts:1187-1223`).
- Add the under-dose outcome, label max rate and tank-mix conflict to the spray dry-run response (`application-constraints.ts:1094-1119, 1805-1826`; `sprayer-hygiene.ts:255-290`).
- Expose the weed ladder as typed desk data (`field-work.ts:995-1008`).
- Group completed sprays by season for the history chart (work orders already carry the tick and year).
- Add a `locked` band or use the engine factor's thresholds in `pest-plan.ts:269-288`.

## Accessibility

- Bands use words, icons and numbers, never colour alone; the mode bar is also a table row with the factor to two decimals.
- The projection chart has a data-table toggle and a text summary; reduced motion shows it statically.
- Units: `$/acre`, `h/acre`, `L/ac`, `%`; the resistance factor is an index with two decimals.
- Warning chips are a list with each `Fix` button adjacent; the lock banner is `role="alert"` once, not repeatedly.
- Keyboard path: field card -> Resistance card -> mode row -> ladder tool -> spray dialog -> warning fix -> confirm.

## Player mental model and learnability

- **Prerequisites:** the student knows a herbicide has a mode of action and that the same spray repeated can stop working.
- **Likely misconception:** the cheap fast spray is always the best control. Resistance rises from repeated modes, under-dosing and bad tank mixes, and a locked mode cannot be registered on that field.
- **First success:** spray once, see the resistance row move, then choose mechanical control for the next pass and watch the trend arrow stay flat.
- **Teaching order:** the ladder, the mode list, the three warnings with fixes, the lock banner, then the season history.
- **Safe practice:** the first spray is guided and the card explains each warning before a mode can lock.

## Usability risks

- **Repeating one mode until it locks** - prevention: the dialog warns on the third consecutive same-mode use with a rotation suggestion; recovery: `Choose another mode` or `Use mechanical control`.
- **Under-dosing to save money** - prevention: the warning chip explains faster resistance and offers `Set the label dose`; recovery: the dose field resets to the label value.
- **Ignoring a tank-mix conflict** - prevention: the conflict chip names the pair; recovery: `Remove one product` keeps the rest of the plan.
- **Trusting the card's band over the engine** - prevention: the card reads the engine factor and labels the proxy history separately; recovery: the lock banner shows the engine's own refusal number.

## Emotional experience and pacing

- **Before:** confidence, maybe overconfidence, with the sprayer ready.
- **During:** the tension of a warning chip appearing before confirm.
- **After:** pride when resistance stays flat; a clear lesson when a mode locks.
- **Peak and ending:** spotting the same-mode streak before spraying is the peak; the season review is the ending. Remove any feeling that resistance is a random penalty.

## Juice and feedback moments

- **Spray applied** (level 2): the resistance row for the mode rises and the trend arrow flips, skippable; reduced motion: the bar jumps to its value; sound: spray hiss, opt-in.
- **Warning chip appears** (level 1): the chip slides in with a one-line reason and a Fix link; reduced motion: same; sound: none.
- **Mode locks** (level 2): the lock banner states the limit and offers the alternatives; reduced motion: static banner; sound: none.

## Open questions

- Is "mode of action" a term a first-year student knows after the first tutorial?
- Does the lock feel like a fair consequence or a dead end when mechanical tools are not upgraded?
- Should the resistance meter be per field or shared across the farm's weed population?

## Acceptance criteria

- [ ] A student can control weeds and see resistance change without reading JSON or a tool name.
- [ ] Each ladder tool shows cost, hours and resistance effect before use.
- [ ] A same-mode streak is warned about before the spray.
- [ ] Under-dosing and tank-mix conflicts are warned about with a fix.
- [ ] A mode at the limit is locked out with an alternative shown.
- [ ] Resistance persists visibly into the next season.
- [ ] The projection is labelled as advisory.
- [ ] The result appears in the journal/inbox and a rejected spray changes nothing.

## Core dependencies (out of scope)

- Resistance increments, trip thresholds and conflict penalties are engine calibration (`application-constraints.ts:1805-1850`).
- Mode families and product labels are catalog data (`sprayer-hygiene.ts:17-27`).
- Tool economics and stage legality are engine rules (`application-constraints.ts:897-966, 1683-1737`).
- The cross-season projection is engine advice (`pests.ts:1187-1223`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - **The card shows a proxy, not the engine's resistance.** `resistanceHistory` bands come from distinct-mode counts and repeats (`pest-plan.ts:383-388`), while the spray gate uses `fieldMoaResistance` (`field-work-resistance.ts:31-34`; `agronomy.ts:620-730`). The panel can read `low` while the gate is near its limit. - still open
  - **The persisted per-field resistance is projected but unused.** `sprayResistance` carries `sameModeResistance` and the last spray (`observe.ts:886-901`), and nothing in `src/_astro` reads it. - still open
  - **No lock is visible before it fires.** There is no `locked` band, no banner and no disabled spray action; the player learns the limit only from the refusal (`field-work-resistance.ts:259-271`). - still open
  - **Warnings live in the wrong place.** The triage wizard warns, but the player usually books from the spray action or the pest desk quick actions (`pest-desk.tsx:731-754`), where no warning appears. - still open
  - **Under-dosing is invisible.** The rate field has no label maximum or warning; the penalty exists only in the engine (`application-constraints.ts:1094-1119`; `resistanceFactorAfterSpray` at `:1805-1826`). - still open
  - **Tank mix is expert-only.** Optional spray inputs are collapsed (`action-dialog.tsx:189-198`) and `tankMixIds` is not in the catalog action's extras (`action-catalog.ts:106-114`), so the conflict chip has no place to appear. - still open
  - **No projection.** The multi-season trajectory is engine-only (`pests.ts:1187-1223`), with no advisory panel. - still open
  - **No glossary anchor.** `resistance`, `mode of action` and `under-dose` are absent from `glossary.ts`. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
