# Soil lab latency - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/15-soil-lab-latency-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - `soil_test` is a catalog action (`action-catalog.ts:163-167`) and `get_soil_report`/`get_soil_status` are registered (`tools/registry/observe.ts:901-960`, `tools/registry/observability.ts:2297-2311`), and the Information desk can render published read bands and a generic report-day calendar (`info-desk.tsx:265-269`, `:698-731`), but there is no soil-lab card, pending-sample card, report drawer with conditions/confidence/age, or nitrate-credit line in a fertilise dialog.

## What the prompt asks for

- A sampling action that shows its composite cost and records where and how the sample was taken.
- A pending card with the expected business days and the day the result becomes available.
- A report that shows the reading with sampling conditions, a confidence band and its age.
- The nitrate credit appears in the fertilise dialog only after the report is available, and can adjust a real nitrogen rate.
- Honest states when the lab publishes no turnaround or no credit.
- A Soil lab card in More Tools, a pending-result inbox card, a soil report drawer and a nitrate credit line.
- Brief Manual forms for `soil_test`, `get_soil_report` and `get_soil_status` with a field picker.
- A brief AI-cockpit view of the sample call, the business-day wait and the report delivery with its credit.
- Journal, warnings and never-hidden cost, expected day, conditions, confidence and age.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soil lab card with fields, last test date and order price | no | no | no | The action exists (`action-catalog.ts:163-167`) but `info-desk.tsx:28-34` has no Soil lab chip and no component lists fields with their last test |
| Sampling dialog with composite cost, field and recorded conditions | partial | partial | partial | `field-work.ts:1032-1041` describes $15/composite and 1-3 business days; `samplingConditions` is in the schema (`field-work.ts:1038-1061`), rendered generically by `action-dialog.tsx` |
| Pending card with business days and available day | no | no | no | The engine stores `turnaroundBusinessDays` (`soil-test.ts:155-165`) and computes the available day (`soil-test.ts:317-351`, `:440`); no pending card exists |
| Report drawer with value, conditions, confidence and age | partial | partial | partial | `get_soil_report` returns history, results, IDW surface and credit (`observe.ts:901-960`); the info desk can show a read-band table (`info-desk.tsx:399-453`) but there is no soil report drawer |
| Nitrate credit only after the report is available | no | no | no | The credit is gated in the engine (`field-work.ts:1266-1280`, `soil-test.ts:475-527`); nothing in the UI shows or withholds it |
| Credit adjusts a real nitrogen rate | no | no | no | `input-plan.ts:103` only maps nitrate/nitrogen input keys; there is no credit line in any fertilise dialog |
| Honest unavailable state for missing turnaround or credit | no | no | no | No soil surface exists to state it |
| Warnings for stale report or poor sampling conditions | no | no | no | Condition warnings exist in the engine (`soil-test.ts:258-315`); `info-desk.tsx` surfaces none of them |
| Scout reading beside the lab reading | no | no | no | No comparison surface exists |
| Journal line after ordering | partial | partial | partial | The generic inbox carries tool results (`protocol.ts:1179+`); there is no soil-specific line with cost and expected day |
| Manual forms with a field picker | partial | partial | partial | `soil_test` is a catalog action (`action-catalog.ts:163-167`); the report tools have no desk card of their own |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- There is no Soil lab card: no field list, no last-test date, no order button with its price, and no note about what sampling conditions change.
- The sampling form is the raw schema. `field-work.ts:1032-1041` explains the fee and the turnaround in tool prose, but the player never sees the composite count or acres in the dialog.
- No pending state exists even though the engine knows the turnaround draw, the business-day arithmetic and the available date (`soil-test.ts:317-351`). The generic report-day calendar (`info-desk.tsx:698-731`) marks records whose kind matches `/report/` and does not know about soil samples.
- The report is only reachable as a tool result. Its analyte table, conditions, confidence and age are not composed into a readable drawer, and the IDW surface for precision-grid samples (`soil-test.ts:580-650`) has no visual.
- The nitrate credit is computed and attached to the fertiliser observation (`observe.ts:764-792`) but no fertilise dialog cites it, so a student cannot connect the report to the rate.
- Confidence is only the error model constant (`soil-test.ts:93`) plus condition penalties (`:258-315`); none of it is labelled as an estimate on screen.
- The age of a report (`soil-test.ts:463-473`) is invisible, so an old reading and a fresh one look identical.
- There is no empty state ("No soil samples yet...") and no unavailable state for an unpublished turnaround.
- The info desk's `INFO_KIND` (`info-desk.tsx:21-22`) does not include soil or lab records, so even the raw records do not land in the Information desk.

## Proposed UX

- **Soil lab card** in the Information desk: one row per field with last test date and age, a status chip ("no test", "in the lab", "report ready", "old for this crop"), and an "Order test" button carrying its price. A footnote explains composite cost in one sentence.
- **Sample dialog**: field picker, sampling mode (standard or precision grid), the derived composite count and acres, the total cost, the optional worker, and a "Recorded conditions" block listing days since fertiliser/manure, water content and recent rain - read-only, because the engine records them itself.
- **Pending card** in the inbox and on the lab card: sample id, field, day taken, "day 3 of 4 business days" as text plus an icon, and "available day 14". No value, no band, no placeholder number.
- **Soil report drawer** opened from the inbox card: analyte table with units (pH, P, K, nitrate-N, ammonium-N, organic matter), the sampling conditions, a confidence chip with a labelled range, age, and the sentence "This is an estimate from a sample, not the whole field." Precision-grid reports add a small field grid of IDW values.
- **Nitrate credit line** in the fertilise dialog: "Nitrate credit from the day-14 report: -18 kg N/ha" with a link back to the drawer. Before the report is available the line is greyed and reads "Credit unavailable until the day-14 report arrives."
- **Warnings** inline on the report: "This report is old for the crop stage you are fertilising" and "Sample conditions were poor - the reading may be noisy", each with a resample shortcut that shows its cost.
- **Scout comparison**: a toggle in the drawer that puts the scout reading beside the lab reading with both sources labelled.
- **History**: a compact list of past reports per field, oldest first, with age and whether each was used in a rate.

## Data and server needs

- `TurnContext` has no soil projection. `DeskViews` (`protocol.ts:931-962`) has no soil entry, and `records.ts:17-30` skips the state areas that would carry it.
- Add a `SoilDeskView` to `protocol.ts`: pending samples (`sampleId`, `fieldId`, `takenDay`, `turnaroundBusinessDays`, `availableDay`, `status`), reports (`analytes` with units, `samplingConditions`, `confidence`, `ageDays`, `nitrateCreditKgHa`, `sourceTestId`, `samplingMode`), and per-field last-test summaries.
- Every field above is already produced by the engine: turnaround and availability (`soil-test.ts:317-351`), conditions (`:71-82`), credit (`:475-527`), age (`:463-473`), and the report payload (`observe.ts:901-960`). This is a projection task, not new math.
- The fertiliser observation already carries the nitrate credit (`observe.ts:764-792`); the fertilise input plan should surface it beside the nitrogen rate (`input-plan.ts:103`).
- Keep the unavailable states explicit: `turnaroundBusinessDays: null` becomes "day unknown", and a missing credit becomes "no credit published", never zero.

## Accessibility

- Pending status is text ("day 3 of 4 business days") plus an icon, never a spinner alone.
- The confidence band is a labelled range with units; the nitrate credit always carries kg N/ha and its source report id.
- Business days are explained once as "days the lab is open, not calendar days", and composite cost as "one price for the whole sample, not per probe".
- Reduced motion: the progress line updates in place with no pulsing; the report card swaps without sliding.
- The drawer is keyboard navigable and returns focus to the inbox card when closed.
- Numbers are tabular and right-aligned; the analyte table has real headers and a caption.

## Player mental model and learnability

- **Prerequisites:** the student knows a lab result takes time and that one sample is not the whole field.
- **Likely misconception:** "The credit is available as soon as I order the test." The pending card and the greyed credit line must contradict that before the student forms the habit.
- **First success:** ordering a sample, watching the pending card count down, and seeing the nitrate credit appear in the fertilise dialog when the report lands.
- **Teaching order:** what a soil test is → what it costs → how long it takes → what the report says → when the credit applies → how to use it in a rate.
- **Safe practice:** Practice mode (`PlayScreen.tsx:136`, `:400-403`) with a one-day turnaround and free samples, so waiting and reading can be tried without spending cash.

## Usability risks

- **The credit is assumed before the result** - prevention: the credit line is greyed with the pending day and no number; recovery: the report link explains availability.
- **A noisy reading is treated as exact** - prevention: conditions and confidence sit on the report and the value is labelled an estimate; recovery: the scout comparison shows the spread.
- **A stale report is used for a later crop** - prevention: age sits beside the value and the fertilise dialog warns; recovery: one click resamples with the cost shown.
- **Trust risk: a pending sample looks like a finished report** - prevention: the pending card shows no value and a clear status; recovery: the availability check is one click away.

## Emotional experience and pacing

- **Before:** the mild gamble of deciding where to take the sample.
- **During:** a patient wait with a visible clock and a card that honestly says nothing yet.
- **After:** the pleasure of a report that arrives and a credit that actually changes the rate.
- **Peak and ending:** the peak is the report landing the day before a fertiliser decision; the ending is a field with a fresh, honest reading. Remove the suspicion that the game is holding back the number for drama.

## Juice and feedback moments

- **Sample sent** (level 1): the bag is logged and the pending card appears in place; reduced motion: card appears; sound: none.
- **Report arrives** (level 2): the inbox card flips to ready with the reading and the credit line lights once in the fertilise dialog; reduced motion: static flip; sound: a soft lab bell, opt-in.
- **Credit applied** (level 2): the nitrogen rate adjusts with the credit line highlighted once and its source cited; reduced motion: static highlight; sound: none.

## Open questions

- Should students see the sampling conditions before or after the report?
- Is a business-day count clearer than a calendar date for the wait?
- How old should a report get before the game forces a resample instead of warning?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A pending sample shows no value until its available day.
- [ ] The report shows the sampling conditions, confidence and age.
- [ ] The nitrate credit appears only after the report is available and cites it.
- [ ] Different sampling conditions visibly change the reported reading.

## Core dependencies (out of scope)

- Turnaround, business-day arithmetic, interpolation, sampling uncertainty and the nitrate credit are engine-owned (`soil-test.ts`); the UI displays them and never estimates a missing value.
- Whether the credit reaches a fertiliser rate is an engine decision path; the UI shows the credit it is given and its source.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - There is no Soil lab card: no field list, no last-test date, no order button with its price, and no note about what sampling conditions change.
  - The sampling form is the raw schema. `field-work.ts:1032-1041` explains the fee and the turnaround in tool prose, but the player never sees the composite count or acres in the dialog.
  - No pending state exists even though the engine knows the turnaround draw, the business-day arithmetic and the available date (`soil-test.ts:317-351`). The generic report-day calendar (`info-desk.tsx:698-731`) marks records whose kind matches `/report/` and does not know about soil samples.
  - The report is only reachable as a tool result. Its analyte table, conditions, confidence and age are not composed into a readable drawer, and the IDW surface for precision-grid samples (`soil-test.ts:580-650`) has no visual.
  - The nitrate credit is computed and attached to the fertiliser observation (`observe.ts:764-792`) but no fertilise dialog cites it, so a student cannot connect the report to the rate.
  - Confidence is only the error model constant (`soil-test.ts:93`) plus condition penalties (`:258-315`); none of it is labelled as an estimate on screen.
  - The age of a report (`soil-test.ts:463-473`) is invisible, so an old reading and a fresh one look identical.
  - There is no empty state ("No soil samples yet...") and no unavailable state for an unpublished turnaround.
  - The info desk's `INFO_KIND` (`info-desk.tsx:21-22`) does not include soil or lab records, so even the raw records do not land in the Information desk.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
