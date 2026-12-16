# Feedlot cattle - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/02-feedlot-cattle.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the feedlot pen page carries a ration readout, reserve meters, weight and market-readiness rows, grazing and heat rows and an ordered sale gate, but the ration builder, pen-condition and ammonia card, respiratory spread panel, processor queue, slot picker and disposal economics have no dashboard surface.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/animals/02-feedlot-cattle.e2e.ts` · 13 expected · 2 unexpected · 0 flaky · 243 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The pen card shows intake, condition and disease severity declining before mortality | gap holds | gap: Gate 6 (Partially functional) - the pen card has no intake or disease-severity trend (condition is one current gauge, MetricGauge draws one value and one bar) and L-03 leaves per-head hunger tiers unpublished, so the slope before the cliff is unteachable [assertion: Error: expect(locator).toBeVisible() failed] |
| A short ration or abrupt phase switch shows the gain penalty and persists until… | gap holds | gap: the phase switch is only a read-only notice after the fact (the switch clock), with no gain penalty preview and no mix/switch verb in the Guided catalog [assertion: Error: expect(locator).toBeVisible() failed] |
| One respiratory case is traced to pen-mates and to the shared bunk and water on the… | gap holds | gap: Gate 4 (Partially functional) and L-02 - spread is invisible: contact factors live only in the engine, the shared-water factor is never passed (withinHerdContactFactor accepts it but the call site omits it), and the Health tab shows flat alert text naming no pen-mates, bunk or water point [assertion: Error: expect(locator).toBeVisible() failed] |
| A withdrawn steer is refused at the processor with a coded reason and a release path | gap holds | gap: the refusal is not processor-specific and carries no release path - the remedy for a withdrawal is absent, and certificate, traceability and buyer test read "not checked" [assertion: Error: expect(locator).toBeVisible() failed] |
| A double-booked processor slot refuses the second booking instead of overwriting it | gap holds | gap: Gate 8 (Pass with two low-severity gaps) keeps the slot ledger engine-side - there is no processor queue or slot picker in the dashboard, capacity stays in livestock-processing.ts and the delivery form is a bare pickup-day number [assertion: Error: expect(locator).toBeVisible() failed] |
| Disposal charges are visible nightly and do not silently compound | gap holds | gap: Gate 9 (Pass with one open settlement defect) - the pen has no disposal card, carcass count or compounding charge; M-02 compounds unconditionally and M-03 prices every death at the newest death's lateness; the clock and its preview appear only as a raw engine slice in the Market desk [assertion: Error: expect(locator).toBeVisible() failed] |
| Recovery is charged once and residual damage stays on the pen record | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog') · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-02-fe-eb4e7-ge-stays-on-the-pen-record-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-02-fe-eb4e7-ge-stays-on-the-pen-record-/error-context.md) |
| The ration dialog uses component inputs with the phase need beside each, bounded and… | gap holds | gap: no ration-mixing verb exists in the Guided catalog - feed is the only pen action and it carries no component inputs, no phase need and no current-mix defaults [assertion: Error: expect(locator).toBeVisible() failed] |
| A delivery receipt shows head, price, commission, yardage and cash after, and a refusal… | gap holds | gap: the refusal receipt names no release path, and there is no delivery receipt with head, price, commission, yardage and cash after [assertion: Error: expect(locator).toBeVisible() failed] |
| The processor slot picker disables an already-booked slot and shows its booking | gap holds | gap: no processor slot picker exists, so a booked slot can neither be shown nor disabled [assertion: Error: expect(locator).toBeVisible() failed] |
| The pen page at 360 px has no horizontal overflow and 44 px steppers | UNEXPECTED FAIL | Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 288 \| ]); (artifact: ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-02-fe-41fc8-verflow-and-44-px-steppers-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-02-fe-41fc8-verflow-and-44-px-steppers-/error-context.md) |
| Axe reports no serious/critical violations with the ration, health and processor… | gap holds | gap: the surface has serious axe violations (color-contrast) and there is no ration dialog and no processor dialog; only the generic feed tool form opens [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Recovery is charged once and residual damage stays on the pen record` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog') · Expected: visible · Timeout: 20000ms.
- **New truth** - `The pen page at 360 px has no horizontal overflow and 44 px steppers` fails before its gap marker: Error: expect(received).toBe(expected) // Object.is equality · Expected: "HOUSING_CAP_EXCEEDED" · Received: "TOOL_FAILED" · 288 | ]);.



### Notes

- Buying 6 beef head through the turn API is refused with `TOOL_FAILED` -> `VALIDATION_ERROR` -> `INVARIANT_VIOLATION: farm state embeds 6 catalog object reference(s)`; reproduced on a fresh server with no browser.
- The 360 px test expects `HOUSING_CAP_EXCEEDED` but receives `TOOL_FAILED`; the same mismatch appears on the feedlot, layer, broiler, sheep, swine and guardian-dog specs, so the cap refusal is not reachable behind the invariant.
- The recovery test failed before its gap marker: the farm office dialog never appeared.
- `Recovery is charged once and residual damage stays on the pen record` fails inside `startFarm`: the welcome `getByRole('dialog')` never appears after `Start farming` (20 s timeout at `../support/flows.ts:72`) and the snapshot stays on the landing form (`Run a farm for a year.`, `No sessions yet.`); later tests in this spec start their farms.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the baseline: head, average weight, days on feed, phase, ration components, bunk and trough space, water reserve, pen condition, density against the cap, manure load, thermal band, programme coverage, withdrawal and quarantine.
- Name the trigger: an incomplete or wrongly mixed ration, an abrupt phase switch, a frozen trough, an overdense pen, a heat or cold spell, skipped manure removal, a missed health task, an untreated sick steer.
- Feel the first effect: intake factor, reserve share, pen condition, health, respiratory severity and treatment stamps change before any death.
- Watch it compound: gain loss, worse feed conversion, condition drift, pen and manure decay, disease progression and withdrawal days under clear bounds.
- See it spread: one respiratory case reaching pen-mates through the shared bunk, water point, manure and crew; a sick pen stalling the processing load.
- Find it again after the year boundary: health, weight, disease severity, quarantine, withdrawal, pen and manure state, test results and removal history.
- Act on the first warning: cause, severity, affected ids, deadline and enabling action before the loss is irreversible.
- Recover at a real cost: correct the ration, restore water, thin the pen, remove manure, mitigate heat or cold, treat with withdrawal, quarantine, dispose - charged once and bounded.
- Face the processor: an underweight, sick, withdrawn or late load is refused or discounted; a double-booked slot is a coded refusal, not a silent overwrite.
- Reconcile: head removed, graded-carcass lot provenance, commission and yardage, cash, receivables, disposal cost and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pen baseline (head, weight, phase, condition, reserves) | partial | partial | no | `SpeciesHeader` feedlot facts `herd-plan.ts:1922-1938`; `herdSections` `herd-plan.ts:227-334`; `BatchPanel` `animals-desk.tsx:1240-1285` |
| Ration components against the phase need | partial | partial | no | `RationCard` `animals-desk.tsx:464-563`; `rationReadout` `herd-plan.ts:1502-1554`; engine `evaluateRation` `livestock-ration.ts:210` |
| Phase switch penalty before commit | partial | partial | no | Switch clock notice `animals-desk.tsx:544-556`; `rationSwitchPenalty` `livestock-ration.ts:460`; no switch verb in the catalog |
| Feed and water reserve days | yes | partial | no | `herdReserveMeters` `herd-plan.ts:497-546`; `ReserveMeters` `animals-desk.tsx:424-462` |
| Bunk and trough space | partial | no | no | Bunk row `herd-plan.ts:1622-1627`; `assessBunkSpace` `livestock-ration.ts:743-768`; `BUNK_CM_PER_HEAD` `livestock-ration.ts:719` |
| Pen condition, manure and ammonia | no | partial | no | `penConditionBand` `livestock-husbandry.ts:1858-1879`; `PEN_CONDITION_GAIN_BANDS` `livestock-husbandry.ts:1839-1850`; `ammoniaPpmForHerd` `livestock-husbandry.ts:1919`; `applyPenRemediation` `livestock-husbandry.ts:2174` |
| Thermal band and mitigation | partial | no | no | THI, wind chill and heat danger in `observe-views.ts:4180-4204`; `GrazingPanel` `animals-desk.tsx:1655-1711` |
| Health board: respiratory severity, quarantine | partial | partial | no | Disease chip `animals-desk.tsx:2149-2154`; `advanceHerdDisease` `livestock-disease.ts:188`; `isClinicallySick` `livestock-health.ts:48` |
| Spread panel | no | no | no | `withinHerdContactFactor` `livestock-disease.ts:48-70`; `neighbourIntroductionMultiplier` `livestock-disease.ts:413` |
| Processor queue and slot booking | partial | partial | no | `send_to_processing` form `action-fields.ts:874-884`; capacity and slots `livestock-processing.ts:75-247`; no queue card in the dashboard |
| Sale gate and grade estimate | partial | partial | partial | `saleGate` `herd-plan.ts:853-916`; `SaleGateBanner` `sale-gate-banner.tsx:35-99`; `beefCarcassGrade` `livestock-processing.ts:296`; late discount `livestock-processing.ts:446` |
| Disposal and deadstock | no | partial | no | Disposal clock `livestock-husbandry.ts:1460-1530`; compounding `livestock-husbandry.ts:1601-1643`; only an `EngineSlice` in Market `market-desk.tsx:1051` |
| Year-boundary carry-over | no | no | no | History tab is current-session records only `animals-desk.tsx:2022-2028` |
| Receipt and reconciliation | partial | partial | no | Preview/receipt stages `action-dialog.tsx:86`, `action-dialog.tsx:427-443`; `SettlementTicket` |

## Gaps

- No ration-mixing verb in the Guided catalog: `feed` is the only pen-fed action (`action-catalog.ts:388-394`), while the engine already prices a ration, a switch clock and bunk space (`livestock-ration.ts:210`, `livestock-ration.ts:460`, `livestock-ration.ts:743`).
- The phase switch is a read-only orange notice after the fact (`animals-desk.tsx:544-556`); nothing previews the gain penalty of an abrupt change before it happens.
- Pen condition, manure and ammonia are engine-published (`livestock-husbandry.ts:1858-1879`, `livestock-husbandry.ts:1919`) but never shown; the paid remediation action exists in the engine (`livestock-husbandry.ts:2174`) with a posted fee, yet no dashboard button.
- The thermal rows in `GrazingPanel` (`animals-desk.tsx:1655-1711`) give the THI number but no shelter, shade or water mitigation state and no action.
- Respiratory spread has no surface: severity lives in the care row (`animals-desk.tsx:2149-2154`) and contact factors in the engine (`livestock-disease.ts:48-70`), but no panel names pen-mates, bunk or water as exposed.
- The processor queue does not exist in the UI. Capacity, the slot ledger and the late-sale discount are engine-side (`livestock-processing.ts:75-247`, `livestock-processing.ts:439-466`); the player only sees a pickup-day number field (`action-fields.ts:878`).
- The sale gate shows standstill, quarantine and withdrawal but marks certificate, traceability and buyer test "not checked" (`herd-plan.ts:890-911`); it shows no grade or price estimate for the pen.
- Disposal charges are only in the Market engine dump (`market-desk.tsx:1051`), not beside the pen that owes them.
- The pen condition gauge has no trend and the reserve meter is a single value (`game-ui.tsx:136-183`); the prompt's "slope before cliff" is unteachable.

## Proposed UX

- **Entry:** Animals desk -> Herd board -> the feedlot card -> Herd page. The card carries species glyph, head, weight and at most one care badge (`animals-desk.tsx:2941-3067`).
- **Pen header:** head, average weight, days on feed, phase chip, condition band, health, feed and water days, pen-condition chip, withdrawal and quarantine chips.
- **Care ribbon first:** due chores with lateness, the consequence in plain words and the enabling button, fed by `readiness.herdCare` (`herd-plan.ts:99-137`).
- **Ration card:** each component against the phase need, bunk cm/head with the required rule (`livestock-ration.ts:743-768`), the completeness ring and the switch penalty in dollars and gain beside the Mix button.
- **Pen card:** bedding condition band, manure load, ammonia in ppm with its band, and a priced "Clean pen" action that previews the fee and the expected band after.
- **Thermal card:** today's band, whether shade, shelter and water mitigation are active, and the mitigation action for the current band.
- **Health board:** respiratory cases with severity, treatment log, withdrawal countdown, quarantine, and a spread panel that traces the shared bunk, water point, manure and crew.
- **Processor queue:** booked slots, remaining capacity, the minimum and late-sale window, the discount in dollars, and a slot picker that lists a booked slot as disabled with its booking.
- **Sale gate:** grade and weight estimate labelled as an estimate, deductions, refusal code in plain words and the release action as a button.
- **Disposal card:** uncollected head, tonight's compounding charge and the options with cost.
- **Receipt:** a ration switch, a treatment and a delivery each end on a receipt with cost, withdrawal started and pen state after; a refused slot keeps the code and the next valid slot until dismissed.

## Data and server needs

- Add pen condition, manure and ammonia to the herd observation (`HerdObservation`, `observe.ts:1418-1460`) or the feedlot desk slice; the engine already computes them.
- Publish the processor slot ledger and capacity (booked, remaining, minimum and late days) to `TurnContext` so the queue card is engine truth, not a client guess.
- Project the ration switch penalty and bunk assessment into the ration readout; both already resolve in `livestock-ration.ts`.
- Carry the late-sale discount preview and the carcass-grade estimate to the sale gate, labelled as estimates until the processor ticket.
- Expose disposal compounding for the pen instead of the flattened Market engine slice (`market-desk.tsx:1046-1054`).
- Keep the mode and autonomy label visible; `farm-summary.tsx:305` renders `Guided Farm · <autonomy>`.

## Accessibility

- Keyboard: pen board -> Herd page -> tablist (Arrow/Home/End, `animals-desk.tsx:1853-1871`) -> action -> confirm; focus is trapped in the dialog and Escape backs out (`action-dialog.tsx:217-224`).
- Ration, disease, withdrawal and quarantine are icon + text; tone is never the only carrier (`animals-desk.tsx:180-186`).
- Numbers carry kg, L, cm, ppm, °C, days and dollars with `tabular-nums` (`animals-desk.tsx:214-223`).
- The ration table must stack to one row per component at 360 px with no horizontal scroll; currently the shared `LineTable` is a two-column table (`animals-desk.tsx:326-367`).
- Action buttons are `size="sm"` at 28 px (`button.tsx:25`), below the 44 px target; the quantity steppers need the larger size.
- Reduced motion: condition and thermal bands settle instantly; no flashing on a respiratory or mortality event.

## Player mental model and learnability

- **Prerequisites:** cattle need a balanced ration, clean water, space and dry footing; cattle get respiratory disease; a sale has a grade and a gate.
- **Likely misconception:** "more feed means more gain." The ration card must show components against the phase need, because an unbalanced ration or an abrupt switch loses gain even when the bunk is full.
- **First success:** mixing a correct ration and watching the pen hold condition through a week.
- **Teaching order:** ration and water -> pen density and cleaning -> heat and cold -> health programme -> respiratory treatment and withdrawal -> processor slot and grade -> disposal -> year boundary.
- **Safe practice:** practice mode; ration changes are previewed with their penalty; a delivery is previewed before confirm.

## Usability risks

- **A withdrawal block is mistaken for a bug** - prevention: the delivery button names the product, the days remaining and the release date; recovery: link straight to the health board countdown.
- **The pen is read as healthy because no animal has died** - prevention: the pen card shows intake, condition and disease severity on a trend, not just mortality; recovery: the health board history shows the slope.
- **A double-booked processor slot silently overwrites** - prevention: the slot card shows the existing booking and the coded refusal; recovery: choose another slot or wait; the refusal stays in the journal.
- **Disposal fees surprise** - prevention: the carcass card shows tonight's charge and the next compounding step; recovery: disposal options with costs.
- **Trust risk: the carcass grade is an estimate until settlement** - prevention: label the quote as an estimate and show its factors; recovery: the settlement ticket shows the final grade and deductions.
- **The head stepper accepts more than the pen holds** - prevention: bound it to the pen's head and disable past it with the reason; recovery: clamp on blur and keep the last valid value visible.
- **A refused load looks like nothing happened** - prevention: the receipt holds the refusal code and the release path until dismissed; recovery: the pen stays selected and the next valid slot is one tap away.

## Emotional experience and pacing

- **Before:** responsibility for a pen of animals that cannot tell you what is wrong.
- **During:** tension in a heat wave or a respiratory outbreak; quiet satisfaction in a good bunk.
- **After:** relief at a clean load, or sober acceptance when a condemn is the honest result.
- **Peak and ending:** the processor ticket is the peak - grade, weight and deductions landing together - and the ending is the empty pen with its history kept. Remove shame without removing weight: the UI teaches, it never scolds.

## Juice and feedback moments

- **Ration balanced** (level 1): the component bars settle into the phase band; reduced motion: static bars; sound: none.
- **Sick steer pulled** (level 2): the animal marker moves to the sick pen and the severity chip updates; reduced motion: static list update; sound: one low note, opt-in.
- **Heat mitigated** (level 2): the thermal band eases after shade and water; reduced motion: final band; sound: none.
- **Load settles** (level 3): grade and deduction lines land on one ticket; reduced motion: final ticket; sound: quiet, nothing celebratory.

## Open questions

- Should the player see individual steers or only the pen aggregate at herd detail?
- How much of the respiratory chain should be discoverable only through a vet call?
- Should processor capacity bite every day or only in peak season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The pen card shows intake, condition and disease severity declining before mortality.
- [ ] A short ration or abrupt phase switch shows the gain penalty and persists until corrected.
- [ ] One respiratory case is traced to pen-mates and to the shared bunk and water on the spread panel.
- [ ] A withdrawn steer is refused at the processor with a coded reason and a release path.
- [ ] A double-booked processor slot refuses the second booking instead of overwriting it.
- [ ] Disposal charges are visible nightly and do not silently compound.
- [ ] Recovery is charged once and residual damage stays on the pen record.
- [ ] The ration dialog uses component inputs with the phase need beside each, bounded and defaulted to the current mix; no ration is entered as an id or JSON.
- [ ] A delivery receipt shows head, price, commission, yardage and cash after, and a refusal receipt names the code and the release path.
- [ ] The processor slot picker disables an already-booked slot and shows its booking.
- [ ] The pen page at 360 px has no horizontal overflow and 44 px steppers.
- [ ] Axe reports no serious/critical violations with the ration, health and processor dialogs open.

## Core dependencies (out of scope)

- The ration, gain, disease and mortality models are engine calibration; the UI displays them.
- Carcass grading, processor capacity and the slot ledger are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.
