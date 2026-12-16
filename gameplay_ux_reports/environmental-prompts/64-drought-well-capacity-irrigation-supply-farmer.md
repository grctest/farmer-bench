# Drought well capacity and irrigation supply - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Water desk already separates right, well and drought, and the Irrigation wizard shows source options, an energy estimate and the engine's next refusal, but the wizard never checks requested megalitres against what the discounted well can deliver, and the capacity shown is the undiscounted farm total.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.e2e.ts` · 13 expected · 3 unexpected · 0 flaky · 288 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The Water card shows drought severity, discounted well capacity and pumping energy… | UNEXPECTED FAIL | Error: reading supply changes nothing · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-64-d-d8dd3-before-an-order-is-planned-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-64-d-d8dd3-before-an-order-is-planned-/error-context.md) |
| The wizard checks required litres against discounted capacity, the annual limit and the… | gap holds | gap: the preview has one estimate block (volume, energy, cost) and a water-budget strip; there is no separate check and state for well capacity, annual limit and energy cost, and no shortfall is computed; WELL-08: the projected energy is a base pass only - it ignores stage weight, pivot uniformity and drought [assertion: Error: expect(locator).toBeVisible() failed] |
| A pass over capacity is refused or clamped with the shortfall and an enabling action,… | gap holds | gap: no clamped or refused pass is shown with its shortfall and an enabling action, and no inbox notice names the drought - the engine gate prints a code and next step only; WELL-07: the refusal names irrigate_field, the tool that just failed, and the clamp notice names no next step at all [assertion: Error: expect(locator).toBeVisible() failed] |
| Severity is derived from the active event, and the UI labels the capacity an estimate… | gap holds | gap: the drought gauge is a percentage with a source word but no severity band, and well capacity carries no estimate label or input breakdown (flow x condition x drought); WELL-02: severity reads only the active event, so a seeded drought-regime year reports severity 0 while the weather is dry [assertion: Error: expect(locator).toBeVisible() failed] |
| The energy actually charged matches the receipt, and a mismatch would be visibly… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-64-d-b6562-iled-in-the-season-summary-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-64-d-b6562-iled-in-the-season-summary-/error-context.md) |
| A field left dry in drought shows water stress and the yield consequence at harvest | gap holds | gap: the field environment board shows soil water against wilting point, but no drought water-stress state and no yield consequence at harvest; WELL-04: no counterfactual lens measures the drought yield or cash penalty [assertion: Error: expect(locator).toBeVisible() failed] |
| The field and right are chosen from pickers that show crop, stage, capacity and… | gap holds | gap: the field choice prints the raw field id and the right is a well/river toggle, not a picker showing capacity and remaining ML; WELL-03: the field well is the farm-wide sum of an implied 3,000 LPM well, not that field's service [assertion: Error: expect(locator).toBeVisible() failed] |
| Depth is bounded to the deliverable volume with the shortfall written at the input, and… | gap holds | gap: depth is a fixed 0-100 mm slider and number input, not bounded to the deliverable volume, with no shortfall written at the input and no default from the last pass or stage need; WELL-03: with the implied 3,000 LPM well ordinary depths never reach the bound at all [assertion: Error: expect(locator).toBeVisible() failed] |
| The wizard previews the deal (needed / deliverable / shortfall, energy, limit after)… | gap holds | gap: the preview shows depth, acres, volume, energy and cost estimates plus a budget strip, but no needed/deliverable/shortfall lines and no limit after; the receipt is a separate settled-pass paragraph; WELL-08: the energy estimate has no stage weight or uniformity term [assertion: Error: expect(locator).toBeVisible() failed] |
| The capacity number is labelled an estimate derived from its inputs wherever it… | gap holds | gap: well capacity is printed as a plain ML/LPM figure with no estimate label, and a zero-ML right has no distinct "annual limit used" state; WELL-06: the undiscounted capacity and the severity that discounts it are not published together [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the Water card and preview do not overflow horizontally, controls are 44 px,… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-64-d-524a9--the-wizard-open---overflow/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-026/environmental-prompts-64-d-524a9--the-wizard-open---overflow/error-context.md) |
| At 360 px the Water card and preview do not overflow horizontally, controls are 44 px,… | gap holds | gap: the shared button size is h-8 (32 px), below the 44 px target the prompt promises for the depth chips and Confirm [assertion: Error: every control is at least 44 px tall] |
| A test names the behaviour: a pass over capacity is clamped at the well, the notice… | gap holds | gap: no player surface shows a pass clamped at the well or a drought notice, and there is no receipt to compare the charged energy against; the engine does clamp and disclose (IRRIGATION_CAPACITY_CLAMPED) but WELL-07 leaves the notice without a next step, and WELL-01 means the charged energy does not reflect the drought [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The Water card shows drought severity, discounted well capacity and pumping energy…` fails before its gap marker: Error: reading supply changes nothing · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false.
- **New truth** - `The energy actually charged matches the receipt, and a mismatch would be visibly…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `At 360 px the Water card and preview do not overflow horizontally, controls are 44 px,…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- The advertised `get_water_status` tool descriptor does not set `readOnly: true` (`waterStatus?.readOnly` is not `true`).
- Axe with the wizard open: the single blocking violation is `scrollable-region-focusable: Scrollable region must have keyboard access`.
- The `Season recap` dialog never opened: `getByRole('dialog', { name: 'Season recap' })` is absent from the accessibility tree after `advanceDay` (`element(s) not found`, 20 s timeout) and the snapshot shows no dialog.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Three distinct numbers on the Water card: well capacity discounted by drought severity, pumping energy per megalitre, and the annual limit left.
- The drought as a named severity band with the capacity discount beside it, not merged with the right.
- An irrigation order that is a weighable decision: litres needed versus available, field, crop stage and energy cost.
- Depth bounded by the shortfall the wizard computes, with the reason written at the input, defaulted from the last pass or the stage need.
- A refusal or clamp that names the shortfall, the drought and a concrete enabling action (reduce depth, another source, another field).
- The refusal carried into yield: a dry field shows water stress and the harvest consequence, attributed.
- The right as a readable ledger: priority year, seniority, curtailment risk and remaining volume.
- Field and right pickers that show crop, stage, capacity and remaining ML - never an id.
- A per-pass receipt: field, depth requested and applied, ML delivered and charged, energy in cents, limit left.
- Honest labels: capacity is an estimate derived from flow x condition x drought severity; a 0 ML right is not unlimited.
- Accessibility: text plus bar, consistent units (mm, ML, LPM, kWh, cents), 360 px stacking, 44 px chips, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water card with limit, well capacity, drought band, energy | partial | partial | partial | Capacity card shows the limit bar, today's well ML gauge, LPM and today's energy (`water-desk.tsx:625-700`); the drought gauge is separate (`water-desk.tsx:686-697`) |
| Well capacity discounted by drought | partial | partial | partial | The engine discounts 25% at severity 1 (`water-rights.ts:286-306`); the desk sums raw `wellCapacityLpm` (`water-desk.tsx:400-408`) and the wizard prefers raw LPM (`irrigation-pass-wizard.tsx:136-156`); `droughtAdjustedWellCapacityLpm` exists in `FieldWaterBudgetView` (`water-rights.ts:2060-2068`) but is never read |
| Three separate numbers | partial | partial | partial | Limit used/left and well LPM appear (`water-desk.tsx:642-690`); energy is shown as today's kWh and dollars, not per ML; the source table has a tariff per ML (`water-desk.tsx:832-904`) |
| Drought as a named band | partial | partial | partial | `droughtBand` turns a field key into `% of normal` with a tone (`water-plan.ts:897-930`); the label prints the raw source key, not `Severe / Moderate / Mild` |
| Stage-weighted need + energy in the pass | partial | partial | partial | Stage window and peak weight are read (`water-plan.ts:342-390`, `irrigation-pass-wizard.tsx:720-760`); volume and energy are estimated from depth x acres x LPM (`water-plan.ts:295-330`, wizard 205-211) |
| Capacity check and shortfall line | no | no | no | The preview has machine, right, field and service lines (`irrigation-pass-wizard.tsx:320-419`) but no needed/deliverable/shortfall computation |
| Depth bounded to deliverable | no | no | no | A 0-100 slider and number input with no well or right bound (`irrigation-pass-wizard.tsx:595-650`) |
| Refusal names shortfall and enabling action | partial | partial | partial | The engine gate prints code, reason and next step (`irrigation-pass-wizard.tsx:479-511`, `water-rights.ts:1740-1775`), but no ML shortfall |
| Clamp notice names the drought | partial | partial | partial | `IRRIGATION_CAPACITY_CLAMPED` posts requested vs deliverable mm (`water-rights.ts:1750-1775`), without naming the drought |
| Field picker shows well capacity | no | no | no | Field rows show crop, stage, soil water, pivot and acres (`irrigation-pass-wizard.tsx:553-590`) |
| Right ledger with priority and curtailment | partial | partial | partial | Rights list shows remaining ML, limit, curtailment %, priority year (`water-desk.tsx:930-1010`); seniority and curtailment risk are not shown |
| Source comparison | yes | yes | yes | Engine source options with drought-adjusted flow, tariff, reliability (`water-desk.tsx:832-904`; same table in the wizard `irrigation-pass-wizard.tsx:760-820`) |
| Per-pass receipt | partial | partial | partial | A settled-year receipt and zone water sit in the wizard footer (`irrigation-pass-wizard.tsx:420-460`); the action receipt is generic (`action-dialog.tsx:997-1080`) |
| Zero-limit right is not unlimited | partial | partial | partial | The wizard's right line says `0 ML left of X` and `rightOk` is false (`irrigation-pass-wizard.tsx:226-246`); the desk still shows the bar |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- `wellCapacityLpm` is the sum over all wells repeated on every field row (`observe-alerts.ts:3722-3740`), so "this field's well" is actually the farm total; the per-field resolved service exists only in the service block (`water-rights.ts:2140-2180`).
- The drought-adjusted LPM is published in one view (`water-rights.ts:2064-2068`) and ignored by both the desk and the wizard, which use the raw number (`water-desk.tsx:400-408`, `irrigation-pass-wizard.tsx:136-156`).
- The wizard estimates litres from depth x acres (`water-plan.ts:295-330`) without ever dividing by the discounted flow or the remaining right, so no shortfall can be shown.
- The depth control is an unbounded 0-100 input (`irrigation-pass-wizard.tsx:595-650`) instead of clamping to the deliverable depth with the reason at the input.
- The preview's `Water right` line only prints `ML left` (`irrigation-pass-wizard.tsx:242-246`); it does not print the pass's share or the limit after the pass.
- No `Energy per ML` is shown in the wizard; only kWh and total cost (`irrigation-pass-wizard.tsx:402-417`).
- The drought gauge label is the record key (`water-desk.tsx:686-697`), and there is no word band (`Severe`, `Moderate`, `Mild`).
- Priority year, seniority and curtailment risk are split between records and service rows (`water-desk.tsx:930-1010,1600-1640`), never one ledger line per right.
- The clamp notice quotes mm but not the drought as the cause (`water-rights.ts:1750-1775`), so it can read as a bug.
- No harvest attribution of water stress exists in the client; the season recap has no water section (`season-recap.ts:355-588`).
- Energy per ML comes from records via a loose key match (`irrigation-pass-wizard.tsx:90-97`) and is absent when no record uses that exact phrase.

## Proposed UX

- **Water supply card** replacing the current Capacity card body, three labelled rows in one card: `Right · 82 of 100 ML left · priority 2019 · curtailment risk 0.3`, `Well · 3,200 LPM installed · 92% condition · 2,240 LPM in drought` with the severity word `Severe`, and `Energy · 4.1 kWh/ML · 12¢/kWh · today $18.40`. Each row keeps its own bar; the drought chip sits on the Well row, never on the Right row.
- **Irrigation wizard step 2** gets a live three-line block above the energy lines: `Field 2, potatoes flowering, 160 ac needs 41 ML for 25 mm.`, `The drought-discounted well can deliver 31 ML today.`, `10 ML short - reduce to 19 mm or split across 2 days.` The third line is a link-chip that sets the depth when pressed.
- **Depth input** becomes a stepper with chips `5 / 10 / 25 mm` bounded to the deliverable depth; when the typed value is over, it clamps on blur and writes the reason under it with the annual limit left.
- **Field picker rows** add `well 2,240 LPM · 82 ML left` beside crop, stage and acres, so the player picks a field, not a well id.
- **Refusal card** replaces the bare gate alert: the reason in plain words, the drought band, and three buttons - `Reduce depth`, `Choose another field`, `Read the rights`.
- **Receipt in the wizard** after the pass settles: field, depth requested and applied, ML delivered and charged, energy in cents, annual limit left, with `Irrigate another field`.
- **Rights ledger** one row per right: source, acres, expiry, limit, used, remaining, priority year, seniority word and curtailment risk, with `Renew` and `Acquire` beside it.
- **Season summary** line in the recap: `Delivered 210 ML · energy $410 · 4 passes clamped · harvest attributed 6% to water stress` - the last part only when the engine publishes it.
- **Empty state**: `No water right on this field yet. Acquire one from the Water desk to plan a pass.`

## Data and server needs

- Per-field `droughtAdjustedWellCapacityLpm`, well condition and drought severity on the field observation (`water-rights.ts:2060-2068` exists; `observe-alerts.ts:3722-3748` publishes only the raw total).
- A deliverable-megalitre computation for a requested depth: discounted capacity mm minus litres already pumped today, plus remaining right mm (`water-rights.ts:1725-1775` already computes both internally).
- `waterPriorityAdvisory` (priority year, seniority, curtailment risk) on the card (`water-rights.ts:2080-2110`).
- Energy per ML from the well's `energyKwhPerMl` and `pumpEfficiency` (`water-rights.ts:795-830`) instead of a loose record-key match.
- A named drought severity band (word plus percentage) from `droughtSeverityForState` (`water-rights.ts:310-330`).
- Harvest water-stress attribution from the yield settlement, and season water counters for the recap.
- A per-pass irrigation event with requested, applied, energy and cost already persisted (`water-rights.ts:1758-1775`), exposed in the receipt details.

## Accessibility

- Keyboard path: Water card -> Plan a pass -> field picker -> depth stepper -> Review -> Confirm, with Escape closing the wizard and focus returning to the Water card.
- Capacity, limit and energy are text plus a bar; the drought band is a word (`Severe`) with a percentage, not only an amber colour.
- Consistent units: mm for depth, ML for volume, LPM for flow, kWh and cents for energy, with tabular figures.
- Reduced motion: the capacity bar snaps and the field moisture gauge settles without animation.
- Plain copy on first use: `megalitre`, `priority year`, `curtailment` and `well capacity`.
- The capacity bar is announced as `well capacity 31 of 41 megalitres needed`; the severity word is in the accessible name.
- At 360 px the supply rows stack with wrapped labels and the wizard preview lines wrap rather than scroll sideways; depth chips and Confirm are 44 px.
- Axe is clean with the wizard open.

## Player mental model and learnability

- **Prerequisites:** plants need water, irrigation exists, and a water right is a permission.
- **Likely misconception:** "A valid right means the water will flow" - the correction is three separate bars: the right sets the annual limit, the well sets the flow, and the drought discounts the well.
- **First success:** the wizard says exactly how many megalitres short the pass is, then a reduced depth passes cleanly.
- **Teaching order:** right -> limit -> well capacity -> drought discount -> energy -> stage timing -> yield.
- **Safe practice:** practice mode with a shallow pass on a low-value field; the clamp is visible and the energy cost small.

## Usability risks

- **The drought is blamed on the right** - prevention: the chip `well capacity, due to drought` sits on the Well row beside an untouched limit; recovery: the refusal card names the well.
- **Capacity mm is confused with annual limit ML** - prevention: two rows with different units and a one-line `what this means`; recovery: the wizard checks both separately.
- **Well capacity is read as exact** - prevention: `estimated from flow x condition x drought severity` with the inputs one expand away; recovery: the rights panel lists the inputs.
- **A clamped pass looks like theft or a bug** - prevention: the notice quotes applied and intended volumes, the charge and the drought; recovery: the journal links to the drought notice.
- **The depth input is over the shortfall with no reason** - prevention: clamp on blur with the written reason and the reduce-depth chip enabled; recovery: the refusal card repeats the shortfall.
- **A zero remaining right is read as unlimited** - prevention: `annual limit used` and passes disabled; recovery: the wizard offers another right or next year.
- **A missing well figure is read as a dry well** - prevention: `well capacity not published` and the field marked unknown, never 0 LPM; recovery: the rights panel reads the source records.

## Emotional experience and pacing

- **Before:** dry worry - the crop is thirsty and the sky is empty.
- **During:** concentrated stewardship while allocating litres between fields.
- **After:** relief when the pass lands, or fair frustration when it clamps - never confusion.
- **Peak and ending:** the peak is a well-timed pass saved at flowering; the ending is the season summary showing the drought's cost honestly. Remove helplessness: there is always a next valid move.

## Juice and feedback moments

- **Irrigation pass settles** (level 2): the field moisture gauge rises to the delivered depth and the energy cost posts; reduced motion: final gauge and cost; sound: soft water flow, opt-in.
- **Capacity clamp** (level 2): the needed bar stops at the well bar and the shortfall is labelled; reduced motion: static bars with the shortfall text; sound: one low note, opt-in.
- **Peak-window reminder** (level 1): the field row shows `flowering - peak water window` with the stage weight; reduced motion: static label; sound: none.

## Open questions

- Should the drought severity be a named band, a percentage, or both?
- Does the player understand well capacity better as a flow (LPM) or as a depth per day (mm)?
- When energy is not higher in drought, what honest copy explains the cost the player actually pays?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Water card shows drought severity, discounted well capacity and pumping energy before an order is planned.
- [ ] The wizard checks required litres against discounted capacity, the annual limit and the energy cost separately, each with its own state.
- [ ] A pass over capacity is refused or clamped with the shortfall and an enabling action, and the notice names the drought.
- [ ] Severity is derived from the active event, and the capacity is labelled an estimate derived from its inputs.
- [ ] The energy charged matches the receipt, and a mismatch is visibly reconciled in the season summary.
- [ ] A field left dry in drought shows water stress and the yield consequence at harvest.
- [ ] Field and right are chosen from pickers that show crop, stage, capacity and remaining ML; no id is typed.
- [ ] Depth is bounded to the deliverable volume with the shortfall written at the input, and defaults from the field's last pass or the stage need.
- [ ] The wizard previews needed / deliverable / shortfall, energy and limit after, before Confirm, and the receipt repeats the applied depth and charge.
- [ ] The capacity number is labelled an estimate everywhere; a 0 ML right is not shown as unlimited.
- [ ] At 360 px the Water card and preview do not overflow horizontally, controls are 44 px, and axe is clean with the wizard open.
- [ ] A test names the behaviour: a pass over capacity is clamped at the well, the notice names the drought, and the energy charged equals the receipt.

## Core dependencies (out of scope)

- The drought severity derivation, the 25% capacity discount, pumping efficiency and the energy price are engine calibration (`water-rights.ts`); the UI displays them.
- Feasibility and the annual-limit gate are engine authority (`water-rights.ts:1725-1775`); the UI renders the decision and its inputs.
- Where the engine does not raise pumping energy in drought, the UI must show the flat price honestly rather than imply a drought surcharge.
- Yield loss from water stress and NAV settlement remain engine authority.
