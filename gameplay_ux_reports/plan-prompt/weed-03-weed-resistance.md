# Weed-tool ladder and resistance - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/weed-03-weed-resistance.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a persisted same-mode resistance factor is shown on the field card, in a resistance card and in the protection comparison, and the engine refuses a spray at the resistance limit, but the spray dialog shows none of the three warnings, the dose is not bounded by the product label, no mode is chosen as a control, and the lock banner and advisory projection are absent.

## What the prompt asks for

- Resistance as a visible consequence of repeated same-mode spraying, under-dosing and bad tank mixes.
- The ladder as a real choice with cost, hours and fit: weeder, hoe, herbicide.
- A warning before a spray that will push resistance, with the rotation that avoids it.
- A mode locked at its limit, with a path back through other tools.
- Resistance persisted across seasons so the long-term cost is visible.
- A resistance card with one row per mode, a ladder table, three warning chips, history, an advisory projection and a lock banner.
- A deal line on the confirm button that includes the resistance rise.
- Accessibility: keyboard path, bands as words/icons/numbers, chart table toggle, units, reduced motion.
- An AI cockpit view of each spray, the mode, the resistance before/after and any warning the model ignored.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Resistance chip on the field card | partial | partial | no | `Resistance` chip `x% same-mode` from `sprayResistance`, shown only when the factor is above zero (`crop-plan.ts:243-266`). A missing reading renders as no chip, which reads as zero |
| Resistance card: one row per mode with band, trend and last used | partial | partial | no | Persisted-field table with field, same-mode % and last spray (`pest-desk.tsx:1868-1940`), plus a per-target history table with uses and last day (`1749-1820`). There is no per-mode band row, no trend arrow and no projection |
| Ladder table with cost, hours and resistance effect | partial | partial | no | Weeder and row-hoe buttons (`field-pass-planner.tsx:150-168`); the protection drawer compares spray, release and wait with a resistance sentence (`pest-plan.ts:1378-1442`; rendered `pest-desk.tsx:1565-1595`). No labour-hours estimate for a pass is projected, and the ladder is not one table |
| Spray warnings: same-mode streak, under-dose, tank-mix conflict | no | no | no | The engine computes all three (`agronomy.ts:506-528`; `application-constraints.ts:1791-1812`) but the dashboard renders none of them; only the tool description says "Under-rate trains resistance" (`field-work.ts:374-389`) |
| Dose bounded by the label with a unit and a default | partial | partial | no | `rate_l_ac` is a number with `min: 0` and unit `L/ac`, no maximum and no label default (`action-fields.ts:553-555`); the engine refuses over-rate with `LABEL_RATE_EXCEEDED` (`field-work.ts:437-446`) |
| Mode chosen as a control | no | no | no | Mode is derived from the product at booking (`field-work-resistance.ts:44-62`); there is no mode select, so the resistance of a mode cannot be read before choosing
| Tank-mix multi-select with compatibility | partial | partial | no | `tankMixIds` is a documented optional input (`field-work.ts:374-389`); `firstTankMixConflict` exists engine-side (`application-constraints.ts:1352`) but the form does not mark incompatible pairs |
| Lock banner with alternatives | no | no | no | The engine refuses at 0.9 with `RESISTANCE_LIMIT` (`field-work-resistance.ts:26-30`, `260-271`); the card openly says the gate is not published (`pest-desk.tsx:1936-1939`) and no banner or alternative list exists |
| Resistance persisted across seasons | partial | partial | no | The factor is computed across prior-year sprays (`agronomy.ts:623-660`) and shown as a current number (`pest-desk.tsx:1868-1940`); no season-over-season trend is drawn |
| Advisory projection panel | no | no | no | `projectResistanceTrajectory` repeats the spray update per season (`pests.ts:1282-1320`) but nothing projects or renders it |
| History with a stacked bar and table | partial | partial | no | Per-target table and mode meter (`pest-desk.tsx:1749-1820`); no season stacked bar |
| Deal line includes the resistance rise | no | no | no | The generic deal summary has no spray branch (`action-summary.ts:461-483`); the protection card prints a resistance sentence, not a before -> after |
| AI view of mode, resistance before/after, ignored warning | no | no | partial | Spray calls group under the pest domain with counts and errors only (`decision-trace.ts:173-248`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The three pre-spray warnings do not exist in the UI, although the engine has the exact inputs: `underDosed`, `tankMixConflict` and the same-mode streak (`agronomy.ts:506-528`). The player only learns after settlement.
- The resistance limit is a refusal, not a lock state: no banner, no "choose another mode", and no list of what is still legal (`field-work-resistance.ts:260-271`).
- There is no mode picker. The product determines the mode (`field-work-resistance.ts:44-62`), so "mode B is at 46%" cannot be planned against.
- The dose has no label maximum and no default, so under-dosing is easy and invisible until the penalty lands (`action-fields.ts:553-555`; `application-constraints.ts:1093-1130`).
- Tank-mix compatibility is not surfaced; a conflicting mix can be selected and only the engine's resistance increment notices (`application-constraints.ts:1352`, `1791-1812`).
- Resistance is a single current number per field. The season history, trend and `Advisory projection` panel are absent, even though the projection function exists (`pests.ts:1282-1320`).
- The field-card chip disappears at zero (`crop-plan.ts:245-266`), so an unmeasured mode looks identical to a low one; the prompt asks for `not measured` and a non-zero drawing.
- The ladder is not one table: mechanical options are buttons in the Crop desk (`field-pass-planner.tsx:150-168`) while spray is a separate drawer (`pest-desk.tsx:1565-1595`), so cost and hours cannot be compared side by side.
- No cost or hours appear on either ladder row; the work-order form binds machine and operator only (`action-catalog.ts:199-221`).
- The persisted factor is shown but the spray gate is not (`pest-desk.tsx:1936-1939`), so a player at 0.89 has no warning that the next same-mode pass will be refused.
- The AI trace cannot show the mode, the before/after or an ignored warning; it counts decisions and errors by domain (`decision-trace.ts:173-248`).

## Proposed UX

- **Resistance card (Pest desk):** one row per mode - name, level bar, band (`low` / `watch` / `high` / `locked`), trend arrow and last used day. A `not measured` row is drawn as an empty bar with the words, never at zero.
- **Ladder table:** weeder, hoe, spray in one table with cost/acre, hours, resistance effect (`none` / `low` / `mode-dependent`) and stage legality. Each row keeps its numbers when disabled and states the reason beneath.
- **Spray dialog:**
  - Product picker (labelled), then a mode select showing each registered mode with its current resistance.
  - Dose number input bounded by the product label with the unit beside it and the label dose as default.
  - Tank-mix multi-select with incompatible pairs marked and explained.
  - Three stacked warning chips with one-sentence reasons and `Fix` links: `Same mode 3 times in a row` -> `Choose another mode`, `Under-dose` -> `Set the label dose`, `Tank-mix conflict` -> `Remove one product`.
  - A deal line on the confirm button: `Spray Field 2 - mode B - 2,800¢ - resistance B 34% -> 46%`.
- **Lock banner:** `This mode is at its resistance limit - it will not be registered for this field this season.` with `Choose another mode` and the mechanical tools still legal.
- **Projection panel:** `Advisory projection`, a small per-mode line chart with a table toggle and the assumptions in one sentence.
- **Receipt:** product, mode, dose, cost and resistance before -> after per mode, with `Do another pass` or `Done`.
- **Primary flow:** field chip -> resistance card -> ladder row -> spray dialog -> warnings with fixes -> confirm with the deal line -> receipt.

## Data and server needs

- Publish the pre-spray resistance decision per mode (current factor, streak, projected after) from `fieldMoaResistance` and `resistanceFactorAfterSpray` (`agronomy.ts:623-660`; `application-constraints.ts:1791-1812`) in the action preview.
- Publish the label maximum and default dose per product (`CROP_PROTECTION_LABELS`, already rendered in the label panel, `pest-desk.tsx:1948-2066`) into the spray input bounds.
- Publish tank-mix compatibility from `firstTankMixConflict` (`application-constraints.ts:1352`) as per-pair data for the multi-select.
- Project the resistance trajectory (`pests.ts:1282-1320`) into the field observation or `DeskViews` (`protocol.ts:2385`) with a labelled advisory basis.
- Publish the gate value (0.9) and the blocked state so the lock banner is engine truth, not a UI threshold (`field-work-resistance.ts:26-30`).
- Publish hours per pass from work-order planning (`registry-work-orders.ts:970-1005`).
- Return mode, dose, cost and resistance delta in completion details so the receipt is settled (`action-dialog.tsx:883-981`).

## Accessibility

- Keyboard path: ladder rows -> mode list -> dose input -> tank-mix chips (removable with Backspace) -> confirm; the generic wizard has no Escape handler or focus return (`game-flows.tsx:252-330`).
- Bands use words, icons and numbers, never colour alone.
- Charts have a data-table toggle.
- Cost and hours carry units and tabular figures.
- Reduced motion: bars update instantly.
- At 360 px the card rows and dialog stack into one column with no horizontal overflow; warning chips and confirm keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a herbicide has a mode of action and that repeated use can stop working.
- **Likely misconception:** the cheap fast spray is always best. Resistance rises from repeated modes, under-dosing and bad mixes, and a locked mode cannot be registered.
- **First success:** spray once, watch the mode row move, then choose mechanical control and watch the trend stay flat.
- **Teaching order:** the ladder, the mode list, the three warnings with fixes, the lock banner, then the season history.
- **Safe practice:** the first spray is guided and the card explains each warning before a mode can lock.

## Usability risks

- **Repeating one mode until it locks** - prevention: the third same-mode warning with a rotation suggestion; recovery: `Choose another mode` or `Use mechanical control`.
- **Under-dosing to save money** - prevention: the warning explains faster resistance and offers `Set the label dose`; recovery: the dose resets to the label value.
- **Ignoring a tank-mix conflict** - prevention: the conflict chip names the pair; recovery: `Remove one product` keeps the rest of the plan.
- **Reading the projection as certainty** - prevention: the `Advisory projection` heading; recovery: the history table shows what happened.
- **A mode locked with no exit** - prevention: the banner says the limit was reached and lists other modes and mechanical tools; recovery: `Choose another mode` stays one press away.
- **A missing reading read as low** - prevention: `not measured` rows and an empty bar; recovery: the first spray of that mode records a reading.

## Emotional experience and pacing

- **Before:** confidence, maybe overconfidence, with the sprayer ready.
- **During:** the tension of a warning chip appearing before confirm.
- **After:** pride when resistance stays flat; a clear lesson when a mode locks.
- **Peak and ending:** spotting the same-mode streak before spraying is the peak; the season review is the ending. Remove any feeling that resistance is a random penalty.

## Juice and feedback moments

- **Spray applied** (level 2): the mode row rises and the trend arrow flips; reduced motion: the bar jumps; sound: spray hiss, opt-in.
- **Warning chip appears** (level 1): the chip slides in with a one-line reason and a Fix link; reduced motion: same; sound: none.
- **Mode locks** (level 2): the banner states the limit and offers alternatives; reduced motion: static banner; sound: none.

## Open questions

- Is "mode of action" a term a first-year student knows after the first tutorial?
- Does the lock feel like a fair consequence or a dead end when mechanical tools are not upgraded?
- Should resistance be per field or shared across the farm's weed population?

## Acceptance criteria

- [ ] A student can control weeds and see resistance change without reading JSON or a tool name.
- [ ] Each ladder tool shows cost, hours and resistance effect before use.
- [ ] A same-mode streak is warned about before the spray.
- [ ] Under-dosing and tank-mix conflicts are warned about with a fix.
- [ ] A mode at the limit is locked out with alternatives shown.
- [ ] Resistance persists visibly into the next season.
- [ ] The projection is labelled advisory.
- [ ] The result appears in the journal/inbox and a rejected spray changes nothing.
- [ ] No raw mode code is the only player label; products and modes are named picks.
- [ ] The dose is bounded by the label, unit-labelled and defaulted; a test names that an under-dose keeps its warning until fixed.
- [ ] The spray ends on a receipt with resistance before -> after per mode; the rise is in the deal line.
- [ ] A locked mode states the limit and keeps alternatives one press away; a test names the banner.
- [ ] At 360 px the spray dialog has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Resistance increments, trip thresholds and conflict penalties are engine calibration (`application-constraints.ts:1782-1828`).
- Mode families and product labels are catalog data (`pest-desk.tsx:1948-2066`).
- Tool economics and stage legality are engine rules (`application-constraints.ts:895-960`).
- The cross-season projection is engine advice (`pests.ts:1282-1320`).
