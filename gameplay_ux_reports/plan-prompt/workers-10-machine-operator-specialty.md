# Machine operator specialty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-10-machine-operator-specialty.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk now renders a real machine dossier (condition, fuel, service hours, header and loss rows, repair-and-resume, booking board, shop quotes) and a guided machine-care wizard, but the operator side is absent: no specialty chip, no operator card, no work-order builder binding machine, implement and operator with compatibility gates, and no combine-settings or contractor fallback inside the flow.

## What the prompt asks for

- Make field and harvest work a staged, checkable plan: operator, machine, implement, field, settings.
- Teach care: engine hours, service intervals, condition bands, grounding and lay-up.
- Make setup matter: a header that fits the crop and combine settings inside their window, with harvest loss shown.
- Make limits honest: fuel reserve, cold starts, mud, and one operator on one machine.
- Offer a clear contractor fallback when the farm's own capacity is short.
- Provide a machine card with a condition ring and band label, engine hours, hours to service, a fuel gauge with a reserve line, and cold-start, laid-up, leased and out-of-service badges.
- Provide an operator card with specialty, skill, fatigue, today's assignment and reliability.
- Provide a work-order builder: operation, field, machine/implement/operator trio with compatibility ticks, a harvest settings panel and a right-hand summary.
- Provide a combine setup panel with three sliders, green target windows, a "why" line per setting and a live harvest-loss estimate, plus a header picker that disables incompatible headers with a reason.
- Provide a contractor fallback card with quote, availability and crew days left.
- Preview required hours, fuel burn versus reserve, wear added, expected loss, wage and contractor cost, and the completion window before commitment.
- Warn about a grounded machine, fuel below reserve, a mismatched header, out-of-window settings and an operator already on a job.
- After commitment: a journal line, updated machine hours and condition, a field progress bar, and a loss or delay line when settings or weather hurt the result.
- Recover from no qualified operator, a grounded machine, no fuel, overdue service, a mismatched header and a capacity shortfall, each with the exact gate and next valid action.
- In AI mode, show the bind decision, settings chosen, gate results and financial outcome per machine-day.
- Keep the builder keyboard-navigable with typed slider values, meters that carry numbers and words, loss as percent plus bushels or dollars, switchable units, reduced motion and table-readable compatibility lists.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Assign the machine-operator specialty | partial | partial | no | `people-desk.tsx:187-267` shows role, skill and certs only; `manage_workforce` is a generic form (`hints.ts:30-31`); the readiness projection carries `specialty` and `qualifiedOperations` (`observe.ts:1495-1516`) but nothing renders them |
| Machine card: condition, hours, service, fuel, badges | partial | partial | no | Equipment dossier gauges and sections (`equipment-desk.tsx:761-977`); Manual fleet rows show only `cond N%` (`holdings-card.tsx:64-80`); `machine-dossier.ts:210-257` never surfaces `laidUp`, `winterDiesel` or `onLoanTo` from `MachineView` (`protocol.ts:1018-1053`) |
| Operator card | no | partial | no | Worker picker shows fatigue and skill (`worker-task-wizard.tsx:150-191`); no specialty, assignment or reliability surface |
| Work-order builder with machine/implement/operator | partial | partial | no | `action-catalog.ts:44-150`; `machine_id` and `operator` are optional free-text fields with a "leave blank to auto-bind" hint (`action-catalog.ts:1136-1149`); `workOrders` is untyped `unknown[]` (`protocol.ts:1191-1219`) |
| Header picker with crop fit | no | partial | no | `harvest_field` accepts an optional `headerId` (`field-work.ts:655-657`) with an engine mismatch gate (`registry-work-order-harvest.ts:401-505`); the Guided harvest action exposes only machine and operator |
| Combine settings with live loss | no | partial | no | Concave, fan, ground speed and sieve are optional schema fields (`field-work.ts:666-681`); no loss preview exists; `headerLoss` only reads static machine fields (`machine-dossier.ts:1117-1145`) |
| Contractor fallback when capacity is short | partial | partial | no | Contractor desk and guided booking exist (`contractor-desk.tsx:280-290`) but nothing links a short work order to them |
| Preview hours, fuel vs reserve, wear, loss, wage | partial | partial | no | Machine-care preview lists condition and repair lines only (`machine-care-wizard.tsx:70-94`); the general dialog itemizes a ticket when the engine returns settlement details (`action-dialog.tsx:264-365`) |
| Blocked bind names the gate and a fix | partial | partial | no | Only the single `action.reason` string is shown as a title; there is no gate list |
| Fuel reserve, laid-up and cold-start warnings | partial | no | no | The engine publishes per-machine reserve (`observe.ts:228-245`) but the dossier draws a plain fuel gauge; no laid-up or winter-diesel row is rendered |
| AI bind-decision view | no | no | partial | `AIScreen.tsx:343-353` filters a raw log stream and `:806-899` renders log or timeline, not per-machine decisions |

## Gaps

- `src/_astro/src/components/game/people-desk.tsx:546-570` reads the readiness crew only for `trainingProgress`; the `specialty`, `qualifiedOperations`, `hoursUsedToday` and `machineServiceDue` fields never reach a worker card.
- `src/_astro/src/game/action-catalog.ts:1136-1149` treats `machine_id` and `operator` as free text: no compatibility tick, no busy check, no header, no settings, no loss.
- `src/_astro/src/components/game/equipment-desk.tsx:761-977` is a strong inspect surface but offers no bind path; the machine dossier and the work order live in different tabs.
- `src/_astro/src/components/game/machine-care-wizard.tsx:54-161` is a two-step machine-then-operation chooser that opens a generic form; it never shows hours, fuel versus reserve, wear or a completion window.
- `src/_astro/src/components/game/field-pass-planner.tsx:117-165` plans stone and weed passes but not harvest readiness, header fit or loss.
- `src/_astro/src/components/game/contractor-desk.tsx:280-290` has the quote-and-week booking flow, yet no machine or field order hands off to it with a pre-filled service and window.
- `src/_astro/src/game/machine-dossier.ts:1274-1310` computes a service-life percentage from hours, but the Equipment desk never states a breakdown risk or a "service due in N h" countdown.
- `src/_astro/src/components/play/holdings-card.tsx:64-80` is the only Manual machine card and shows condition alone; fuel, hours, service and out-of-service are one tool form away.

## Proposed UX

- **Operator chip on the crew card (Guided):** the worker card gains `Machine operator` with the engine's specialty label, the operations it qualifies for (till, plant, harvest, haul, spray if certified) and today's hours against the shift. Source it from the readiness projection, never invent a spray certification for this role.
- **Machine card upgrade (Equipment desk):** keep the dossier; add a fuel gauge with a reserve tick and the words "12 L usable of 18 L reserve", a "Service due in 6 h" countdown beside the existing gauge, and badges for laid up, winter diesel, leased and on loan. Each badge carries a fix action.
- **Work-order builder (Guided, opened from a field or machine):** a four-step panel - Operation, Field, Bind, Review. Bind shows three rows (machine, implement/header, operator) with tick or cross, a one-line reason per cross, and a Fix link that opens the matching care or crew form.
- **Header picker:** compatible headers are enabled with width and crop scope; the rest are listed and disabled with "Doesn't fit corn" rather than hidden.
- **Combine setup:** three labelled sliders (concave, fan, ground speed) with a green target band, a "why" line and a live loss estimate in percent, bushels and dollars; typing a value is equivalent to dragging.
- **Right-hand review:** hours required, fuel burn against reserve, wear points, expected loss, base wage and overtime, contractor quote when capacity is short, and the completion window. Every figure is labelled estimate or settled.
- **Contractor fallback card:** when no operator or machine is free, the builder shows "Custom combine: $X, available in 3 days, 2 crew days left" with Book contractor and Compare with owned cost.
- **After commitment:** the field tile shows progress, the machine hours and condition update, and the journal entry carries a cause line ("12% header loss: header too narrow for the cut").
- **Primary flow:** the board says "Ready to harvest" -> open the builder -> pick the operation and field -> bind a machine, header and operator -> tune settings while the loss number falls -> review the summary -> confirm -> watch hours, condition and progress settle.

## Data and server needs

- Type `workOrders` in `protocol.ts:1191-1219` (orderId, fieldId, operation, machineId, operatorId, status, acres, hours, fuelL, costCents, lossPct, dueDay) instead of `unknown[]`.
- Add an `operators` projection or extend `TurnContext.workers` with specialty, qualified operations, hours used today, shift hours and active task, sourced from `CrewReadinessObservation` (`observe.ts:1467-1520`).
- Extend `MachineView` consumers with `laidUp`, `winterDiesel`, `onLoanTo`, `grainTankBu` and a `fuelReserveL`/`lowReserve` pair from `lowFuelReserveObservation` (`observe.ts:228-245`).
- Publish header compatibility and combine target windows as bounded lists so the picker and sliders are not guessing from free text.
- Extend `PreviewResult` for `harvest_field`/`start_work_order` with the gate rows, loss estimate, fuel versus reserve, wear, wage and completion window; the engine already computes header gates and loss (`registry-work-order-harvest.ts:401-505`).
- Surface `machineHoursUntilService` and `machineServiceDue` from `WorkOrderObservation` (`observe.ts:1686-1690`) on the machine card and in the blocked-bind rows.
- Reuse the existing preview endpoint and tool routes; no new mutation path is needed for a builder that only stages the same call.

## Accessibility

- The builder is a keyboard stepper: Tab reaches every row and Fix link, Enter opens, Escape returns to the field without losing the bind.
- Sliders expose a paired number input, and the target window is stated in words ("concave 8-14 mm") as well as drawn.
- Condition, fuel and loss meters always carry a number, a unit and a band word; loss adds both bushels and dollars.
- Machine and header compatibility is available as a table with a caption, not only as tick chips.
- Units follow Settings (acres/hectares, litres/gallons, km/h/mph) while the engine values stay exact.
- Reduced motion stops the field progress and loss easing; the final text values remain. No juice plays inside the form above level 1.

## Player mental model and learnability

- **Prerequisites:** the student knows a field operation needs a machine and an operator, and has run one tillage or planting order with the owner.
- **Likely misconception:** any header and any settings will harvest fine. The header must scope to the crop, and concave, fan and speed outside their windows raise loss - the live loss estimate is the correction, not a paragraph.
- **First success:** run a tillage order with the owner, then a harvest order with a matched header and a visibly lower loss estimate before confirming.
- **Teaching order:** machine care (condition, service, fuel) -> the work-order builder -> header fit -> combine settings -> the contractor fallback. Each arrives with the first machine, first harvest and first breakdown.
- **Safe practice:** the first tractor job needs no specialty, the loss panel is live before confirm, and a rejected order consumes no fuel or engine hours.

## Usability risks

- **Binding a mismatched header** - prevention: incompatible headers are disabled with "Doesn't fit this crop"; recovery: `Choose a compatible header` keeps the field and operator.
- **Ignoring a grounded machine** - prevention: the machine card shows the grounded band and the bind row blocks with the exact condition; recovery: `Repair` from the row.
- **Skipping service** - prevention: the service countdown and breakdown-risk line sit on the card; recovery: `Service now`, or `Go anyway` with the risk stated.
- **Trust risk: reading the loss estimate as settled yield** - prevention: label it estimate with a range and unit, and show the settled harvest total separately at completion; recovery: the post-harvest loss line explains the gap.
- **Assuming the contractor is the same economy** - prevention: the fallback card prices the custom crew beside the owned-machine cost; recovery: the review compares both before booking.

## Emotional experience and pacing

- **Before:** the anticipation of harvest, the biggest payoff in the season.
- **During:** tinkering with settings and watching the loss number answer; it should feel like skill, not form-filling.
- **After:** pride in a clean run, and a clear lesson rather than blame after a breakdown.
- **Peak and ending:** the harvest running at low loss is the peak; the progress bar reaching full is the ending. Remove the feeling that settings are cosmetic.

## Juice and feedback moments

- **Settings enter the window** (level 1): the target band fills green and the loss estimate eases down; reduced motion: band and number update directly; sound: none.
- **Harvest completes** (level 3, earned): progress fills and the harvest total counts to the settled value; reduced motion: final values with a highlight; sound: opt-in combine rumble.
- **Breakdown** (level 2): the machine card turns to the grounded band and the repair action appears; reduced motion: static card; sound: none.
- **Contractor booked** (level 1): the fallback card settles into a scheduled job with its quote and window; reduced motion: same; sound: none.

## Open questions

- Is a three-slider combine setup teachable in one harvest, or does it need a guided preset before free tuning?
- Do students trust the loss estimate enough to tune settings, or does it become another number to ignore?
- Should the contractor quote appear before or after the player sees their own capacity shortfall?
- Does the condition band word change behavior better than the percentage alone?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can create, preview and run a harvest order without reading JSON.
- [ ] A grounded, laid-up, cold or fuelless machine is blocked with a specific reason and a fix.
- [ ] Header fit is enforced and explained before the order can start.
- [ ] Combine settings show their effect on loss inside the setup panel.
- [ ] A capacity shortfall offers a priced contractor fallback instead of silently dropping work.
- [ ] Engine hours, condition and service due are visible on the machine card at all times.
- [ ] Rejected orders consume no fuel or engine hours and mint no crop work.

## Core dependencies (out of scope)

- Wear curves, breakdown rolls, service intervals, loss math, cold-start penalties, trafficability and contractor pool sizing are engine rules. The UX surfaces them.
- The machine catalog's power, capacity and header scope are catalog data. The UX reads them.
- Off-duty life is not simulated; do not add housing or family screens for operators.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - crew readiness + worker cards
- **Still open** (this report's own Gaps):
  - `src/_astro/src/components/game/people-desk.tsx:546-570` reads the readiness crew only for `trainingProgress`; the `specialty`, `qualifiedOperations`, `hoursUsedToday` and `machineServiceDue` fields never reach a worker card. - _likely addressed - verify_ (wave: "crew readiness + worker cards")
  - `src/_astro/src/game/action-catalog.ts:1136-1149` treats `machine_id` and `operator` as free text: no compatibility tick, no busy check, no header, no settings, no loss. - still open
  - `src/_astro/src/components/game/equipment-desk.tsx:761-977` is a strong inspect surface but offers no bind path; the machine dossier and the work order live in different tabs. - still open
  - `src/_astro/src/components/game/machine-care-wizard.tsx:54-161` is a two-step machine-then-operation chooser that opens a generic form; it never shows hours, fuel versus reserve, wear or a completion window. - still open
  - `src/_astro/src/components/game/field-pass-planner.tsx:117-165` plans stone and weed passes but not harvest readiness, header fit or loss. - still open
  - `src/_astro/src/components/game/contractor-desk.tsx:280-290` has the quote-and-week booking flow, yet no machine or field order hands off to it with a pre-filled service and window. - still open
  - `src/_astro/src/game/machine-dossier.ts:1274-1310` computes a service-life percentage from hours, but the Equipment desk never states a breakdown risk or a "service due in N h" countdown. - still open
  - `src/_astro/src/components/play/holdings-card.tsx:64-80` is the only Manual machine card and shows condition alone; fuel, hours, service and out-of-service are one tool form away. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
