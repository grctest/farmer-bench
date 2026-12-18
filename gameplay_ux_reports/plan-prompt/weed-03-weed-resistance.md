# Weed-tool ladder and resistance - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/weed-03-weed-resistance.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - same-mode resistance is persisted per field, shown as a field-card chip, a persisted field table and a record-based mode history, and the protection Review draws a band with the last spray mode and day; the engine also refuses a spray at its 0.9 gate. What is still missing is the decision surface: no pre-spray warning for a same-mode streak, under-dose or tank-mix conflict, no mode picker, no label-bounded or defaulted dose, no lock banner with alternatives, no per-mode trend or `Advisory project`, no resistance rise in the deal line, and no AI view of the mode or the before/after. The engine tracks resistance per mode and publishes a ladder with cost and hours through scouting, but the UI projects only one peak factor and reads none of the ladder.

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
| Resistance chip on the field card | partial | partial | no | `Resistance` chip `x% same-mode` from `sprayResistance`, shown only above zero (`crop-plan.ts:263-284`); its detail prints the raw mode code and product id (`266-282`). A field with no reading shows no chip, which reads as zero |
| Resistance card: one row per mode with band, trend and last used | partial | partial | no | Persisted-field table with field, same-mode % and last spray (`pest-desk.tsx:1885-1962`); per-target record table with uses and last day (`1766-1837`); a Review-view band and four-segment bar for the single persisted factor (`1606-1637`). No per-mode rows, no trend arrow, no projection |
| Ladder table with cost, hours and resistance effect | partial | partial | no | Weed buttons (`field-pass-planner.tsx:118-173`) and the Compare view's spray/release/wait cards (`pest-desk.tsx:1574-1604`; `pest-plan.ts:1378-1442`). The engine publishes 800/1,400/2,800¢ per acre and 0.4/0.6/0.1 h (`application-constraints.ts:1600-1610`; `field-work.ts:996-1009`) but no UI reads it |
| Spray warnings: same-mode streak, under-dose, tank-mix conflict | no | no | no | The engine computes all three (`agronomy.ts:503-529`; `application-constraints.ts:1785-1806`) and a prior-year advisory exists (`agronomy.ts:582-613`), but the dashboard renders none of them |
| Dose bounded by the label with a unit and a default | partial | partial | no | `rate_l_ac` is a number with `min: 0`, unit `L/ac`, no maximum and no default (`action-fields.ts:566`); the engine refuses over-rate with `LABEL_RATE_EXCEEDED` (`field-work.ts:422-446`; `application-constraints.ts:1136`) |
| Mode chosen as a control | no | no | no | Mode is derived from the product when the order is booked (`field-work-resistance.ts:36-70`); the spray inputs are only rate, water volume and nozzle (`action-fields.ts:565-577`), so a mode's resistance cannot be read before choosing |
| Tank-mix multi-select with compatibility | partial | partial | no | `tankMixIds` is an optional "more argument"; `firstTankMixConflict` exists engine-side (`application-constraints.ts:1346-1357`) but the form does not mark incompatible pairs |
| Lock banner with alternatives | no | no | no | The engine gate is 0.9 (`field-work-resistance.ts:25`, `31-34`) and refuses with `RESISTANCE_LIMIT` (`256-268`); the card openly says the gate is not published (`pest-desk.tsx:1955-1959`) and there is no banner or alternative list |
| Resistance persisted across seasons | partial | partial | no | `fieldMoaResistance` reads prior-year sprays and resets streaks on rotation (`agronomy.ts:531-567`, `623-675`); the UI shows one current number per field (`pest-desk.tsx:1885-1962`), with no season-over-season trend |
| Advisory projection panel | no | no | no | `projectResistanceTrajectory` (`pests.ts:1294-1329`) exists but is called nowhere |
| History with a stacked bar and table | partial | partial | no | Per-target mode table plus a distinct-modes meter (`pest-desk.tsx:1733-1837`); no season stacked bar |
| Deal line includes the resistance rise | no | no | no | The action summary has no spray branch (`action-summary.ts:466-482`); the protection card prints a resistance sentence, not a before -> after |
| AI view of mode, resistance before/after, ignored warning | no | no | partial | Spray calls group under the pest domain with counts and errors only (`decision-trace.ts:175-246`; `decision-trace-panel.tsx:227-289`) |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- Still open: the three pre-spray warnings do not exist in the UI, although the engine has the exact inputs: `underDosed`, `tankMixConflict` and the same-mode streak (`agronomy.ts:503-529`). A prior-year per-mode advisory is likewise unread (`agronomy.ts:582-613`). The player only learns after settlement.
- Still open: the resistance limit is a refusal, not a lock state: no banner, no "choose another mode", and no list of what is still legal (`field-work-resistance.ts:256-268`).
- Still open: there is no mode picker. The product determines the mode (`field-work-resistance.ts:36-70`), so "mode B is at 46%" cannot be planned against.
- Still open: the dose has no label maximum and no default, so under-dosing is easy and invisible until the penalty lands (`action-fields.ts:566`; `application-constraints.ts:1101-1119`). The engine even records an under-rate warning at booking (`work-order-label-checks.ts:182-190`) that no surface reads.
- Still open: tank-mix compatibility is not surfaced; a conflicting mix can be selected and only the engine's resistance increment notices (`application-constraints.ts:1346-1357`, `1785-1806`).
- Still open: resistance is a single current number per field. The season history, trend and `Advisory projection` panel are absent, even though the projection function exists (`pests.ts:1294-1329`).
- Still open: the field-card chip disappears at zero (`crop-plan.ts:263-284`), and the persisted table drops any field without a finite factor (`pest-plan.ts:430-472`), so an unmeasured mode looks identical to a low one.
- Still open: the ladder is not one table: mechanical options are buttons in the Crop desk (`field-pass-planner.tsx:118-173`) while spray is a Compare card in the protection drawer (`pest-desk.tsx:1574-1604`), so cost and hours cannot be compared side by side.
- Still open: no cost or hours appear on either ladder row; the published ladder (`application-constraints.ts:1600-1610`) is never rendered.
- Still open: the persisted factor is shown but the spray gate is not (`pest-desk.tsx:1955-1959`), so a player at 0.89 has no warning that the next same-mode pass will be refused.
- Still open: the AI trace cannot show the mode, the before/after or an ignored warning; it counts decisions and errors by domain (`decision-trace.ts:175-246`).
- (new) The Review band's thresholds are UI-invented and disagree with the engine gate: `Resistant` starts at 0.75 (`pest-desk.tsx:1318-1323`) while a spray is still legal until 0.9 (`field-work-resistance.ts:25`), so the card can say Resistant and the engine can still accept the pass.
- (new) Per-mode resistance is tracked engine-side (`agronomy.ts:623-732`) but only the peak factor is projected (`727-731`; `pest-plan.ts:415-472` reads one `sameModeResistance`), so the per-mode data the prompt wants never reaches the client.
- (new) Raw identifiers are the only labels on the resistance surfaces: the chip detail prints `productId` and `modeOfAction` (`crop-plan.ts:266-282`), the history table prints the mode string (`pest-desk.tsx:1811-1825`), and the persisted table prints the last spray mode (`1940-1949`). No catalog product names are joined.
- (new) The scout result now publishes `resistance` and `resistanceLimit` (`field-work.ts:988-993`), but no surface turns them into a pre-spray warning; the limit boolean is only a generic record field.
- (new) The `ModeMeter` counts distinct modes capped at four (`pest-desk.tsx:1733-1764`) and can be misread as a resistance level; the table note admits the history is a record-based proxy, not the persisted factor (`1955-1959`).
- (new) Resistance tables sit in `overflow-auto` (`pest-desk.tsx:1898`) and all buttons are 28 px or less (`button.tsx:21-30`), so the 360 px/44 px criteria are not met.

No prior gap is fully closed. The movement is that a band, bar and last-spray line now exist in the protection Review (`pest-desk.tsx:1606-1637`), and the persisted table now states its own limit (`1955-1959`), but neither adds a per-mode view, a warning or a lock exit.

## Proposed UX

- **Resistance card (Pest desk):** one row per mode - name, level bar, band (`low` / `watch` / `high` / `locked`), trend arrow and last used day. A `not measured` row is drawn as an empty bar with the words, never at zero. The band thresholds come from the engine, not the component.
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

- Publish the pre-spray resistance decision per mode (current factor, streak, projected after) from `fieldMoaResistance` and `resistanceFactorAfterSpray` (`agronomy.ts:623-732`; `application-constraints.ts:1785-1806`) in the action preview.
- Publish the label maximum and default dose per product into the spray input bounds; the label table is already on the Pest desk (`pest-desk.tsx:1968-2092`; `application-constraints.ts:670-760`).
- Publish tank-mix compatibility from `firstTankMixConflict` (`application-constraints.ts:1346-1357`) as per-pair data for the multi-select.
- Project the resistance trajectory (`pests.ts:1294-1329`) into the field observation or `DeskViews` with a labelled advisory basis.
- Publish the gate value (0.9) and the blocked state so the lock banner is engine truth, not a UI threshold (`field-work-resistance.ts:25`, `31-34`).
- Publish hours per pass from the work-order planning rate (`registry-work-orders.ts:1351`).
- Return mode, dose, cost and resistance delta in completion details so the receipt is settled (`action-dialog.tsx:1043-1119`).

## Accessibility

- Keyboard path: ladder rows -> mode list -> dose input -> tank-mix chips (removable with Backspace) -> confirm. The action dialog traps focus and restores it on close (`action-dialog.tsx:166`; `use-focus-trap.ts:54-57`), but Escape only opens a discard prompt for a dirty form and does nothing on a clean one (`action-dialog.tsx:262-271`).
- Bands use words, icons and numbers, never colour alone: the Review band prints its word and the bar is `aria-hidden` (`pest-desk.tsx:1608-1631`); the field chip has no band.
- Charts have no data-table toggle because no resistance chart exists.
- Cost and hours carry units where they exist; the dose carries `L/ac`, but no per-acre cost or hours appear on the ladder.
- Reduced motion: bars update instantly (they are static today).
- At 360 px the resistance card rows and spray dialog must stack into one column; today the tables scroll (`pest-desk.tsx:1898`) and controls are under 44 px (`button.tsx:21-30`).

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
- **Trusting a UI band over the engine gate** - prevention: bands derive from the published gate; recovery: the lock banner repeats the engine value.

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
- [ ] A mode at the limit is locked out with an alternative shown.
- [ ] Resistance persists visibly into the next season.
- [ ] The projection is labelled advisory.
- [ ] The result appears in the journal/inbox and a rejected spray changes nothing.
- [ ] No raw mode code is the only player label; products and modes are named picks.
- [ ] The dose is bounded by the label, unit-labelled and defaulted; a test names that an under-dose keeps its warning until fixed.
- [ ] The spray ends on a receipt with resistance before -> after per mode; the rise is in the deal line.
- [ ] A locked mode states the limit and keeps alternatives one press away; a test names the banner.
- [ ] Every resistance band threshold comes from the published gate; a test fails if the UI invents a lower one.
- [ ] At 360 px the spray dialog has no horizontal overflow, 44 px targets and axe is clean.

## Core dependencies (out of scope)

- Resistance increments, trip thresholds and conflict penalties are engine calibration (`application-constraints.ts:1785-1806`).
- Mode families and product labels are catalog data (`application-constraints.ts:670-760`; `pest-desk.tsx:1968-2092`).
- Tool economics and stage legality are engine rules (`application-constraints.ts:912-967`, `1600-1718`).
- The cross-season projection is engine advice (`pests.ts:1294-1329`).
