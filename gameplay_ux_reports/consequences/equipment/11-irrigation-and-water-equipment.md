# Irrigation and water equipment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/11-irrigation-and-water-equipment.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water & Energy desk plus the Irrigation pass wizard cover rights, pivot uniformity, well capacity, drought, winterisation and burst with honest "Not published" states, and the drainage and asset-watch cards are now genuinely engine-backed, but the wizard still ends at "Open irrigation form" instead of a deal-and-confirm, the planner's per-row Irrigate button still bypasses the guided preview, and the stock-trough and shared-supply stories are thin.

## Since the last report

Static review only this pass: the 2026-12-16 Playwright evidence was not re-run (the user asked for no tests, builds or type-checks), so **Fixed** below means the current code shows the capability, not that its e2e test is green.

- **Remains** - water desk as the home for water, rights, energy and infrastructure: Water & Energy tab (`office-dialog.tsx:158`), `WaterDesk` (`water-desk.tsx:371`).
- **Remains** - guided irrigation flow: "Guided irrigation" toggle (`water-desk.tsx:576-583`) and the wizard (`:599-606`).
- **Remains** - field, rate/depth and source selection with bounds: depth range plus number 0-100 mm (`irrigation-pass-wizard.tsx:607-634`), Well/River pressed pair (`:699-723`); no rate input and no well-capacity bound.
- **Remains** - preview of mm, acres, litres, kWh and cost: `irrigationEstimate` (`water-plan.ts:297-332`) and estimate chips (`irrigation-pass-wizard.tsx:394-424`); still no cash before -> after.
- **Remains** - water-right gate named before dispatch: `rightText` (`irrigation-pass-wizard.tsx:243-252`), engine gate rows (`:375-383`, `:485-517`), `nextRejectionCode` carried by `waterServiceView` (`water-plan.ts:1004-1008`).
- **Remains** - well capacity, season limit and drought band: Capacity card (`water-desk.tsx:627-702`), `capacityStatus` (`water-plan.ts:182-235`), `droughtBand` (`:899-924`).
- **Remains** - water rights list with expiry and renewal: rights card (`water-desk.tsx:915-1000`), renewals table (`:1001-1084`), `rightExpiryNotice` (`water-plan.ts:632-...`); rows still lead with a mono right id (`water-desk.tsx:927`).
- **Remains** - pivot uniformity and readiness: pivot rows in the water service card (`water-desk.tsx:1623-1635`), gauge in the wizard (`irrigation-pass-wizard.tsx:823-831`).
- **Partly fixed** - winterisation countdown, checklist and burst: the Frost watch now shows the day-280 deadline, due count, per-row days left, burst repair estimate, checklist done count and the repair window with cost (`water-desk.tsx:1158-1279`) from the server's `winterisation` slice (`protocol.ts:2332-2341`). Still no per-system burst exposure before the deadline.
- **Partly fixed** - burst repair action with cost: the burst alert is `role="alert"` with the repair action (`water-desk.tsx:608-624`), and the repair window and cost are in the frost card (`:1265-1276`); the alert still does not list the fields it blocks.
- **Partly fixed** - per-field planner across fields: the table now shows soil water against field capacity, stress %, source/tariff/service and the next rejection code (`water-desk.tsx:1430-1547`, `water-plan.ts:1104-1184`). The row's Irrigate button still opens the raw action with an empty prefill (`water-desk.tsx:1516-1537`).
- **Remains** - water service readout with refusal reason: per-field card with flow, tariff, reliability, curtailment, expiry and next refusal (`water-desk.tsx:1549-1641`).
- **Remains** - stock-water trough card and heating: no trough card anywhere; the frozen-water handling is a herd chore and error copy (`language.ts:214`, `animals-desk.tsx:287`, `worker-task-wizard.tsx:22`).
- **Partly fixed** - well and pump asset cards with dependency spread: the Infrastructure watch shows condition, due day, service state, affect chips ("Field access", "Irrigation", "Drainage"), paused work orders and a prefilled repair (`water-desk.tsx:1989-2121`). The affects are categories, not the fields, herds or dairy they gate.
- **Remains** - year-boundary water memory: no water-specific panel. The Finance desk has a generic Year boundary panel (`finance-desk.tsx:1467-1567`) fed by `desks.carryover`; the water desk shows only the current-year settled receipt (`irrigation-pass-wizard.tsx:429-454`).

Newly found this pass:

- **Newly found** - the previous "Year boundary" test failure is an ambiguous locator, not a missing panel: `getByText('Year boundary')` matches both the heading and the "No carryover is reported yet..." paragraph in the Finance desk (`finance-desk.tsx:1467-1472`).
- **Newly found** - `winterisation.projectedFields` is projected to the client (`protocol.ts:2340`, `observation.ts:2587`) and no frontend reads it; it is exactly the "which fields are at risk" list the frost card lacks.
- **Newly found** - the Drainage card now carries per-field engine facts (pore space, ponded mm, tile and condition, effective mm/day, retention with basis, outlet blocked/control, trafficability) plus drainage records and assets (`water-desk.tsx:1772-1979`), which the old report did not credit.
- **Newly found** - the asset watch ties a blocked asset to field access and a repair in one row (`water-desk.tsx:1989-2031`), closing the old "drainage failure is invisible" claim for the access case.

## What the prompt asks for

- The baseline: pivot condition, hours, fuel, service, field water and soil moisture, water right and well capacity, water-system condition, well and pump assets, drought state.
- The named limits: 12 L/h pivot, 100 L tank, 28-day lead, the day-280 winterisation deadline, well flow and right status codes.
- First effects: a missed drought run, over- or under-watering, a burst pipe, a pump failure, an expired right.
- Compounding and spread: yield loss, dry-season debt, freeze and burst damage, energy cost, one well feeding several fields, livestock water, milking and cooling, neighbours, power load.
- Year-boundary memory: field water, soil moisture, burst and overdue debt, right expiry, condition, drought legacy.
- First warnings with cause, ids, deadline and action: irrigation window, winterisation countdown, burst, backflow, pump or water-system failure.
- Recovery at a real cost, once and bounded: irrigate, winterise, service, repair a burst, repair well or pump, heat a trough, drain, replace.
- Buyer and ledger consequences: drought-damaged crops discounted, a damaged pivot or structure sold low, water and energy cost, repairs, fines, crop sales and NAV reconciled once.
- Guided surfaces: pivot tile, Irrigation plan, soil-moisture card, water-system card, well and pump cards, winterisation countdown, burst card, stock-water trough card.
- Manual tool groups with pivot, field, asset and rate pickers; AI cockpit with the irrigation call, water and soil deltas, energy cost and any refused run with its code.
- Accessibility: keyboard path, icon-plus-text states, mm/L/kWh/$/ML/°C/acres, reduced motion, plain-language tooltips, 360 px and axe-clean dialog.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water desk as the home for water, rights, energy and infrastructure | yes | partial | no | Water & Energy tab (`office-dialog.tsx:158`); `WaterDesk` (`water-desk.tsx:371`) |
| Guided irrigation flow | yes | no | no | Toggle (`water-desk.tsx:576-583`); wizard (`:599-606`) |
| Field, rate/depth and source selection with bounds | yes | partial | partial | Depth 0-100 mm range + number (`irrigation-pass-wizard.tsx:607-634`); source pair (`:699-723`); no rate |
| Preview of mm, acres, litres, kWh, cost | yes | no | no | `irrigationEstimate` (`water-plan.ts:297-332`); chips (`irrigation-pass-wizard.tsx:394-424`) |
| Water-right gate named before dispatch | yes | partial | partial | `rightText` (`irrigation-pass-wizard.tsx:243-252`); engine gate (`:375-383`, `:485-517`) |
| Well capacity, season limit and drought band | yes | partial | no | Capacity card (`water-desk.tsx:627-702`); `capacityStatus` (`water-plan.ts:182-235`); `droughtBand` (`:899-924`) |
| Water rights list with expiry and renewal | yes | partial | no | Rights card (`water-desk.tsx:915-1000`); renewals (`:1001-1084`); `rightExpiryNotice` (`water-plan.ts:632`) |
| Pivot uniformity and readiness | yes | partial | no | Uniformity gauge (`water-desk.tsx:1623-1635`); wizard gauge (`irrigation-pass-wizard.tsx:823-831`) |
| Winterisation countdown, checklist and burst | yes | partial | no | Frost watch (`water-desk.tsx:1158-1279`); `winterisation` (`water-plan.ts:420-487`); server slice (`protocol.ts:2332-2341`) |
| Burst repair action with cost | yes | partial | no | Alert + action (`water-desk.tsx:608-624`); repair window (`:1265-1276`); `repair_burst_pipe` (`infrastructure.ts:653-655`) |
| Per-field planner across fields | yes | partial | no | Planner table (`water-desk.tsx:1430-1547`); `irrigationPlanner` (`water-plan.ts:1104-1184`) |
| Water service readout with refusal reason | yes | partial | no | Service card (`water-desk.tsx:1549-1641`); `waterServiceView` (`water-plan.ts:956-1027`) |
| Stock-water trough card and heating | partial | partial | no | Herd water chore (`animals-desk.tsx:287`); `WATER_FROZEN` copy (`language.ts:214`); no trough card |
| Well and pump asset cards with dependency spread | partial | partial | no | Asset watch (`water-desk.tsx:1989-2121`); `failedInfrastructureKinds` gate (`field-work-irrigation-gates.ts:43-70`) |
| Year-boundary water memory | partial | partial | no | Generic Finance panel (`finance-desk.tsx:1467-1567`); settled receipt only (`irrigation-pass-wizard.tsx:429-454`) |

## Gaps

- The wizard's confirm is "Open irrigation form" (`irrigation-pass-wizard.tsx:547`) and `confirm` only prefills and opens the generic action dialog (`:277-292`); there is no single deal block with cash before -> after and no in-dialog receipt with "Do another" - the settled receipt is a separate read-only box (`:429-454`).
- The planner row's Irrigate button opens the raw action with empty prefill (`water-desk.tsx:1516-1537`) and is disabled by `nextRejectionCode` with only a `title` tooltip, not visible text beside the button.
- The planner now shows soil water and field capacity plus stress %, but there is still no wilting-point/target band and no excess cost in mm or kWh, so over-watering is not priced (`water-desk.tsx:1495-1504`, `water-plan.ts:1104-1184`).
- There is no stock-water trough card: frozen-water handling is a herd chore plus error copy, not a trough list with temperature and served head.
- Shared supply is only half-visible: the asset watch shows affect categories and paused work orders (`water-desk.tsx:2083-2098`), but no view groups one well to the fields, herds, dairy and greenhouse it feeds.
- The frost card has a deadline, a burst estimate and a repair window, but no per-system exposure band and does not show `projectedFields` even though the server sends it (`protocol.ts:2340`).
- The water-system card the prompt asks for is split across Sources, asset watch and records (`water-desk.tsx:709`, `:1981`, `:2125`) with no freeze state or supply summary in one place.
- No year-boundary panel collects water, burst debt, right expiry and drought legacy; the finance carryover panel is generic.

## Proposed UX

- Make the Irrigation pass the commitment surface: depth, acres and source in one panel, then a deal block - mm, litres, kWh, cost, right margin, well margin, cash before -> after - then Confirm, then a receipt with settled volume, energy, cost and "Do another" (`PreviewPanel` already supports a footer, `components/common/game-flows.tsx:39-101`).
- Draw one soil-water band per field: wilting point, target band, field capacity, current reading, with the excess side priced in mm and kWh as well as the deficit (`water-plan.ts:1104-1184` already reads `stressPct` and `soilWaterMm`).
- Add a "Water supply" card under Sources that groups the well, pump, pivot and water system, lists every field, herd, dairy and greenhouse they gate, and shows one condition/service ring per asset (`assetWatchRows`, `water-plan.ts:1208-1250`).
- Add a trough strip to the same card: trough id, temperature, frozen flag, animals served, "Break ice" and "Heat" verbs with cost.
- Put the winterisation deadline, days left, per-system burst exposure, the `projectedFields` list and repair cost on the Frost watch header (`water-desk.tsx:1158-1176`; `projectionFields` at `protocol.ts:2340`).
- Put the water-right status in words inside the pass panel, with Renew inline, and keep field and pivot selected after renewal (`buy_water_right`, `water.ts:318`; Renew prefill `water-desk.tsx:968-988`).
- Replace raw id lists in the planner with a one-line verdict per field: "driest, peak stage - run today", "right expires this year - renew first", "pivot uneven - inspect".
- Show a drought ribbon that carries the band into the pass panel and the day recap, not only a gauge on the desk (`water-desk.tsx:688-696`).
- Keep pivots and sources one layer down: the desk defaults to three cards (Capacity, Sources, Rules/alerts) and expands the rest.

## Data and server needs

- `TurnContext.desks.infrastructure.winterisation` already carries `deadlineDay`, `dueCount`, `burstCostEstimateCents`, `forecastMinC`, `freezeRiskTonight`, `basis`, `settlementInput`, `projectedFields` (`protocol.ts:2332-2341`); no new projection is needed to show the countdown or the field list.
- `TurnContext.desks.infrastructure.assetWatch` carries `affects`, `enablingTool` and `pausedWorkOrderIds` (`protocol.ts:2126-2138`) - enough for a supply card if the UI groups by `affects`.
- The irrigation estimate is client-side arithmetic over published flow, tariff and kWh/ML (`water-plan.ts:297-332`); settled values come only from `irrigationSettlement` (`:252-280`).
- Elysia/protocol: expose the well/pump/water-system condition and freeze state as a typed `WaterSupplyView` rather than loose records (`water-desk.tsx:2125` reads the generic record list).
- `irrigate_field` already refuses on right, well, setback and failed assets (`field-work-irrigation-gates.ts:43-70`); surface its codes verbatim through `language.ts:191-212`.
- If a trough list is wanted, the engine must publish trough ids, temperature and served head - it is not in `InfrastructureDeskView` today (`protocol.ts:2281-2349`).

## Accessibility

- Keyboard path: Water & Energy tab -> Guided irrigation -> field list -> depth -> Review -> Confirm -> receipt; the field list is buttons (`irrigation-pass-wizard.tsx:559-589`), the depth has a labelled range plus number input (`:607-634`).
- Depth is a 0-100 mm range with 1 mm steps and a number fallback; source is a pressed-button pair, not a select (`:699-723`).
- Units are always shown: mm, ac, L, kWh, $, ML, L/h, LPM, °C (`water-desk.tsx:644-655`, `irrigation-pass-wizard.tsx:394-424`).
- Refusals are text with code and reason (`irrigation-pass-wizard.tsx:485-517`), not colour alone; the burst alert is `role="alert"` (`water-desk.tsx:608-611`).
- Reduced motion: gauges are static `MetricGauge`s; no pivot animation exists to disable, so the fallback is already the default.
- 360 px: the preview is a `dl` of label/value rows and the zone table has four columns (`irrigation-pass-wizard.tsx:644-690`); the zone table should be audited at 360 px, and the previous test's axe result was not re-run this pass.

## Player mental model and learnability

- **Prerequisites:** plants need water inside a stage window; a well and a right supply it; freezing water bursts pipes; animals drink from troughs too.
- **Likely misconception:** "more water is always better." The planner shows soil water against field capacity but no target band (`water-desk.tsx:1495-1504`), so a student can read saturation as success; the fix is the wilting-point/target/field-capacity band.
- **First success:** saving one field with a timely pass and watching the settled receipt show the retained volume (`irrigation-pass-wizard.tsx:429-454`).
- **Teaching order:** window and depth -> well and right -> energy cost -> winterisation and burst -> shared supply -> stock water -> drought years.
- **Safe practice:** practice mode; every pass is previewed; the engine gate refuses before dispatch (`irrigation-pass-wizard.tsx:136`, `:485-517`).

## Usability risks

- **A run is submitted with an expired right because the pivot started** - prevention: the right status sits in the pass panel in words and the gate blocks Confirm (`irrigation-pass-wizard.tsx:243-252`, `:485-517`); recovery: Renew inline keeps field and pivot selected.
- **Over-watering is done to be safe** - prevention: a target band with the excess cost in litres and kWh; recovery: the receipt shows "mm could not be retained" (`:445-451`) and the field card shows the waterlogging state.
- **A burst is repaired but the field is still believed blocked** - prevention: the repair receipt lists unblocked fields; recovery: asset watch refreshes (`water-plan.ts:1208-1263`).
- **The planner's Irrigate button is disabled with only a hover title** - prevention: write the refusal beside the button and offer Renew/Repair (`water-desk.tsx:1516-1537`); recovery: the row keeps its field.
- **A missing soil-moisture reading is read as dry or saturated** - prevention: "not published - no reading" with the band still drawn (`field-desk.tsx:1232-1236` shows the pattern); recovery: an inspection fills it in.
- **Winterisation is postponed past day 280** - prevention: countdown from the first autumn day with the burst cost (`water-desk.tsx:1171-1219`); recovery: the burst alert names the repair (`:608-624`).
- **The tank level is inferred from a temperature gauge** - prevention (new): the gauge caption says it is a 0-20 °C display scale, not a tank; recovery: the tank card shows litres once the capacity readout is surfaced (`dairy-desk.tsx:169-174`).

## Emotional experience and pacing

- **Before:** dry-week tension against the calm of a full reservoir; the Capacity card should read like a fuel gauge, not a spreadsheet.
- **During:** focused satisfaction as the deficit closes in the pass preview; a sharp beat of urgency at a burst or a blocked gate.
- **After:** relief when the crop is saved, or the slow worry of an expiry badge; the receipt should be the exhale.
- **Peak and ending:** the peak is a drought field recovering after one good run; the ending is the frozen winter with pipes intact. Remove dread: a burst must read as a solvable emergency with a window and a price, not a punishment.

## Juice and feedback moments

- **Pass settles** (level 2): the soil-water band eases to the settled value and the deficit chip closes; reduced motion: final band; sound: soft water patter, opt-in.
- **Winterisation complete** (level 3, milestone): the countdown flips to "protected" and the burst-risk row dims; reduced motion: static stamp; sound: drained hiss, opt-in.
- **Burst repaired** (level 2): affected fields unblock one by one in the asset list; reduced motion: final list; sound: clamp click, opt-in.
- **Right renewed** (level 1): the expiry badge turns from "expired" to "N years left" in place; no sound.

## Open questions

- Should the player manage one pivot or a priority order across many fields in a drought?
- How visible should well capacity be - a number, a band, or only failures?
- Is a water right an annual cost, a one-time purchase, or both in this teaching model?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A run without a valid right is refused with the right status named in words.
- [ ] Over-watering and under-watering are both shown against a target band.
- [ ] The winterisation countdown and burst risk are visible before the deadline.
- [ ] A burst blocks the affected fields and its repair window and cost are shown.
- [ ] Pump failure visibly cascades to crop, livestock and dairy water.
- [ ] Water, energy, repair and crop-sale entries reconcile once in the ledger.
- [ ] No raw right id, tool name or JSON appears on a player surface.
- [ ] Rate, depth and acres are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The pass dialog shows the deal before Confirm and ends in a receipt with "Do another".
- [ ] The pass dialog is 360 px overflow-free and axe serious/critical clean, and right, burst and freeze states read without colour.
- [ ] `projectedFields` and the per-system burst exposure appear on the Frost watch, not only on the wire.

## Core dependencies (out of scope)

- Water application, drought severity, uniformity, burst outcomes, well capacity and right checks are engine models (`field-work-irrigation-gates.ts:1-31`); the UI displays them.
- Energy cost, repair cost, structure condition and settlement are engine/catalog truth (`water-plan.ts:297-332` is an estimate only).
- Trough temperature and served head are not published today and need an engine projection before the trough card can exist.
