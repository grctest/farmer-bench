# Irrigation and water equipment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/11-irrigation-and-water-equipment.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water & Energy desk plus the Irrigation pass wizard already cover rights, pivot uniformity, well capacity, drought, winterisation and burst with honest "Not published" states, but the wizard ends at "Open irrigation form" instead of a deal-and-confirm, the stock trough and shared-well spread are thin, and the planner's per-row Irrigate button bypasses the guided preview.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/11-irrigation-and-water-equipment.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 219 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| A run without a valid right is refused with the right status named | gap holds | gap: the wizard names the right status, but the planner row still bypasses it - its Irrigate button opens the raw action with empty prefill and a disabled row explains itself only in a hover title, with no Renew inline (report; gate 1 proves NO_WATER_RIGHT_CODE and WATER_RIGHT_EXPIRED_CODE refuse at order time) [assertion: Error: expect(locator).toBeVisible() failed] |
| Over-watering and under-watering are both shown against a target band | gap holds | gap: the irrigation planner prints a bare soil number with no target band, so the excess side is never priced in mm and kWh - only the deficit is (report; gate 3 bounds soil water to field capacity/saturation and notices over-application) [assertion: Error: expect(locator).toBeVisible() failed] |
| The winterisation countdown and the burst risk are visible before the deadline | gap holds | gap: the frost card lists due rows and a burst estimate, but the day-280 deadline countdown and the per-system burst exposure before it happens are not shown (report; gate 6 confirms winterisationStatus exposes the day-280 deadline, days until, winterised day and enabling tool) [assertion: Error: expect(locator).toBeVisible() failed] |
| A burst blocks the affected fields and its repair window and cost are shown | gap holds | gap: a burst is not listed with the fields it blocks, no repair window is tied to those fields, and the repair cost is not shown beside them (report; burst repair is 65,000c once-keyed at Night, but F3: the Night bill has no funds guard) [assertion: Error: expect(locator).toBeVisible() failed] |
| Pump failure visibly cascades to crop, livestock and dairy water | gap holds | gap: the well and pump are asset rows with condition and affects, but no view shows one failed well cascading to crop, livestock and dairy water together (report; gate 4 traces pumpDependentOrdersGate to crops, livestock reserves and dairy cooling, with repair_infrastructure_asset as the enabling tool) [assertion: Error: expect(locator).toBeVisible() failed] |
| Water, energy, repair and crop sale entries reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-11--61d95-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-012/consequences-equipment-11--61d95-concile-once-in-the-ledger-/error-context.md) |
| No raw right id, tool name or JSON appears on a player surface; the water right is… | gap holds | gap: water-right rows lead with the raw mono right id; volume and status are secondary rather than the name [assertion: Error: expect(locator).toBeVisible() failed] |
| Rate, depth and acres are bounded by well capacity, unit-labelled and defaulted from… | gap holds | gap: depth is bounded 0-100 mm but not by the well capacity and not defaulted from the field's deficit; there is no rate input at all and no "not published" state (report; F2: inspect_pivot and irrigate_field still accept caller uniformityPct/growthStage although WATER_CALLER_INPUT_HANDLING declares them refused) [assertion: Error: expect(locator).toBeVisible() failed] |
| The run dialog shows the deal (mm, litres, energy cost, right margin, cash before →… | gap holds | gap: the wizard ends at "Open irrigation form" - no cash before -> after block, no right margin, and no in-dialog receipt with "Do another" (the settled receipt is a separate read-only box) (report; F3: the Night burst bill can take cash negative) [assertion: Error: expect(locator).toBeVisible() failed] |
| The run dialog is 360 px overflow-free and axe serious/critical clean, and the right,… | gap holds | gap: there is no committed run dialog, and right, burst and freeze states are not paired with words and numbers in one accessible name [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Water, energy, repair and crop sale entries reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.



### Notes

- `getByText('Year boundary')` is a strict-mode violation: 2 elements match - the `Year boundary` heading and the `No carryover is reported yet; it appears after the first crop-year boundary.` paragraph.
<!-- test-run-evidence:end -->

## What the prompt asks for

- The baseline: pivot condition, hours, fuel, service, field water and soil moisture, water right and well capacity, water-system condition, well and pump assets, drought state.
- The named limits: 12 L/h pivot, 100 L tank, 28-day lead, the day-280 winterisation deadline, well flow and right status codes.
- First effects: a missed drought run, over- or under-watering, a burst pipe, a pump failure, an expired right.
- Compounding and spread: yield loss, dry-season debt, freeze and burst damage, energy cost, one well feeding several fields, livestock water, milking and cooling, neighbours, power load.
- Year-boundary memory: field water, soil moisture, burst and overdue debt, right expiry, condition, drought legacy.
- First warnings with cause, ids, deadline and action: irrigation window, winterisation countdown, burst, backflow, pump or water-system failure.
- Recovery at a real cost, once and bounded: irrigate, winterise, service, repair a burst, repair well or pump, heat a trough, drain, replace.
- Buyer and ledger consequences: drought-damaged crops discounted, a damaged pivot or structure sold low, water and energy cost, repairs, fines, crop sales and NAV reconciled once.
- Guided surfaces: Equipment desk pivot tile, Irrigation plan, soil-moisture card, water-system card, well and pump cards, winterisation countdown, burst card, stock-water trough card.
- Manual tool groups with pivot, field, asset and rate pickers; AI cockpit with the irrigation call, water and soil deltas, energy cost and any refused run with its code.
- Accessibility: keyboard path, icon-plus-text states, mm/L/kWh/$/ML/°C/acres, reduced motion, plain-language tooltips, 360 px and axe-clean dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water desk as the home for water, rights, energy and infrastructure | yes | partial | no | Water & Energy tab (`office-dialog.tsx:146`); `WaterDesk` (`water-desk.tsx:369`) |
| Guided irrigation flow | yes | no | no | "Guided irrigation" toggle (`water-desk.tsx:580`); wizard (`:598`) |
| Field, rate/depth and source selection with bounds | yes | partial | partial | Depth slider 0-100 mm (`irrigation-pass-wizard.tsx:605-627`); source Well/River (`:695-716`) |
| Preview of mm, acres, litres, kWh, cost | yes | no | no | `irrigationEstimate` (`water-plan.ts:295-330`); lines (`irrigation-pass-wizard.tsx:388-417`) with estimate chips |
| Water-right gate named before dispatch | yes | partial | partial | `rightText` (`irrigation-pass-wizard.tsx:242-246`); engine gate (`:369-377`, `:479-511`); `nextRejectionCode` (`observe.ts:1003-1021`) |
| Well capacity, season limit and drought band | yes | partial | no | Capacity card (`water-desk.tsx:627-702`); `capacityStatus` (`water-plan.ts:180-233`); `droughtBand` (`:897-924`) |
| Water rights list with expiry and renewal | yes | partial | no | Rights card (`water-desk.tsx:915-982`); renewals table (`:991-1084`); `rightExpiryNotice` (`water-plan.ts:630-644`) |
| Pivot uniformity and readiness | yes | partial | no | Pivot card (`water-desk.tsx:1100-1146`); gauge in wizard (`irrigation-pass-wizard.tsx:817-825`) |
| Winterisation countdown, checklist and burst | yes | partial | no | Frost watch (`water-desk.tsx:1158-1236`); `winterisation` (`water-plan.ts:418-486`); `winterisationChecklist` (`:698-754`) |
| Burst repair action with cost | yes | partial | no | Burst alert and button (`water-desk.tsx:606-621`); `repair_burst_pipe` (`infrastructure.ts:655`) |
| Per-field planner across fields | yes | partial | no | Planner table (`water-desk.tsx:1430-1546`); `irrigationPlanner` (`water-plan.ts:1102-1182`) |
| Water service readout with refusal reason | yes | partial | no | Water service card (`water-desk.tsx:1549-1640`); `waterServiceView` (`water-plan.ts:954-1027`) |
| Stock-water trough card and heating | partial | partial | no | Herd `water` chore (`action-catalog.ts:398-406`); `WATER_FROZEN` copy (`language.ts:207-208`); no trough card |
| Well and pump asset cards with dependency spread | partial | partial | no | Sources list (`water-desk.tsx:705-740`); asset watch (`:1981-2100`); `failedInfrastructureKinds` gate (`field-work-irrigation-gates.ts:43-70`) |
| Year-boundary water memory | partial | partial | no | Settlement receipt (`irrigation-pass-wizard.tsx:423-461`); no year-boundary panel |

Legend: yes = the requirement is surfaced and reachable; partial = some of it is shown or only in one mode; no = not surfaced in that mode.

## Gaps

- The wizard's confirm button is "Open irrigation form" (`irrigation-pass-wizard.tsx:541`) and `confirm` merely prefills and opens the generic action dialog (`:271-286`); there is no single deal block with cash before → after, and no in-dialog receipt with "Do another" - the settled receipt is a separate read-only box (`:423-461`).
- The planner row's Irrigate button opens the raw action with empty prefill (`water-desk.tsx:1500-1541`) and is disabled by `nextRejectionCode` with only a `title` tooltip, not visible text beside the button.
- Soil moisture is drawn as a field-capacity gauge (`field-desk.tsx:1232-1246`) but the planner table prints a bare number with no target band, so over-watering has no visible cost (`water-desk.tsx:1470-1486`).
- There is no stock-water trough card: frozen-water handling is a herd chore (`action-catalog.ts:398-406`) plus error copy (`language.ts:207-208`), not a visible trough list with temperature.
- Shared supply is not visualised: sources (`water-desk.tsx:705-740`) and asset watch (`:1981-2100`) list assets, but no view shows one well feeding several fields or crop, livestock and dairy water together on failure.
- Winterisation due rows name only an id and due day (`water-desk.tsx:1186-1204`); there is no per-system cost of missing the deadline and no burst-risk band before it happens.
- The water-system card the prompt asks for is split across Sources, asset watch and records (`:705`, `:1981`, `:2126`) with no freeze state or supply summary in one place.
- No year-boundary panel collects water, burst debt, right expiry and drought legacy; only the current-year settled receipt exists (`irrigation-pass-wizard.tsx:423-461`).

## Proposed UX

- Make the Irrigation pass the commitment surface: depth, acres and source in one panel, then a deal block - mm, litres, kWh, cost, right margin, well margin, cash before → after - then Confirm, then a receipt with settled volume, energy, cost and "Do another" (`PreviewPanel` already supports footer receipts, `game-flows.tsx:38-101`).
- Draw one soil-water band per field: wilting point, target band, field capacity, current reading, with the excess side priced in mm and kWh, not only the deficit (`water-plan.ts:765-832` already reads `stressPct` and `soilWaterMm`).
- Add a "Water supply" card under Sources that groups the well, pump, pivot and water system, lists every field, herd, dairy and greenhouse they gate, and shows a single condition/service ring per asset (`assetWatchRows`, `water-plan.ts:1208-1250`).
- Add a trough strip to the same card: trough id, temperature, frozen flag, animals served, "Break ice" and "Heat" verbs with cost (`action-catalog.ts:398-406` is the current hook).
- Put the winterisation deadline, days left, per-system burst exposure and expected repair cost on the Frost watch header (`water-desk.tsx:1158-1176`; `winterisationChecklist` already exposes the repair window, `water-plan.ts:727-753`).
- Put the water-right status in words inside the pass panel, with Renew inline, and keep field and pivot selected after renewal (`buy_water_right`, `water.ts:316`; Renew prefill already exists, `water-desk.tsx:966-982`).
- Replace raw id lists in the planner with a one-line verdict per field: "driest, peak stage - run today", "right expires this year - renew first", "pivot uneven - inspect" (`irrigationPlanner`, `water-plan.ts:1102-1182`).
- Show a drought ribbon that carries the band into the pass panel and the day recap, not only a gauge on the desk (`water-desk.tsx:686-696`).
- Keep the pivots and sources one layer down: the desk defaults to the three cards (Capacity, Sources, Rules/alerts) and expands the rest.

## Data and server needs

- `TurnContext.desks.infrastructure.winterisation` already carries `deadlineDay`, `dueCount`, `burstCostEstimateCents`, `forecastMinC`, `freezeRiskTonight`, `basis`, `settlementInput`, `projectedFields` (`protocol.ts:2177-2187`); no new projection is needed to show the countdown.
- `TurnContext.desks.infrastructure.assetWatch` carries `affects`, `enablingTool` and `pausedWorkOrderIds` (`protocol.ts:1990-1998`) - enough for a supply card if the UI groups by `affects`.
- The irrigation estimate is client-side arithmetic over published flow, tariff and kWh/ML (`water-plan.ts:295-330`); the settled values come only from `irrigationSettlement` (`:250-278`).
- Elysia/protocol: expose the well/pump/water-system condition and freeze state as a typed `WaterSupplyView` rather than loose `records` (`water-desk.tsx:2126` reads the generic record list).
- `irrigate_field` already refuses on right, well, setback and failed assets (`field-work.ts:469-487`; `field-work-irrigation-gates.ts:43-70`) - surface its codes verbatim through `language.ts:191-212`.
- If a trough list is wanted, the engine must publish trough ids, temperature and served head - it is not in `InfrastructureDeskView` today (`protocol.ts:2158-2242`).

## Accessibility

- Keyboard path: Water & Energy tab → Guided irrigation → field list → depth → Review → Confirm → receipt; the field list is buttons (`irrigation-pass-wizard.tsx:559-589`) and the depth has a labelled range plus number input (`:602-627`).
- Depth is a 0-100 mm range with 1 mm steps and a number fallback; source is a pressed-button pair, not a select (`:695-716`).
- Units are always shown: mm, ac, L, kWh, $, ML, L/h, LPM, °C (`water-desk.tsx:644-655`, `irrigation-pass-wizard.tsx:388-417`).
- Refusals are text with code and reason (`irrigation-pass-wizard.tsx:479-511`), not colour alone; the burst alert is `role="alert"` (`water-desk.tsx:606-609`).
- Reduced motion: gauges are static `MetricGauge`s; no pivot animation exists to disable, so the fallback is already the default.
- 360 px: the preview is a `dl` of label/value rows and the zone table is inside the wizard body; the wizard should be audited at 360 px because the zone table has four columns (`:638-689`).

## Player mental model and learnability

- **Prerequisites:** plants need water inside a stage window; a well and a right supply it; freezing water bursts pipes; animals drink from troughs too.
- **Likely misconception:** "more water is always better." The current planner shows soil water without a target band (`water-desk.tsx:1470-1486`), so a student can read saturation as success; the fix is the wilting-point/target/field-capacity band.
- **First success:** saving one field with a timely pass and watching the settled receipt show the retained volume (`irrigation-pass-wizard.tsx:423-461`).
- **Teaching order:** window and depth → well and right → energy cost → winterisation and burst → shared supply → stock water → drought years.
- **Safe practice:** practice mode; every pass is previewed; the engine gate refuses before dispatch (`irrigation-pass-wizard.tsx:132-134`).

## Usability risks

- **A run is submitted with an expired right because the pivot started** - prevention: the right status sits in the pass panel in words and the gate blocks Confirm (`irrigation-pass-wizard.tsx:479-511`); recovery: Renew inline keeps field and pivot selected.
- **Over-watering is done to be safe** - prevention: a target band with the excess cost in litres and kWh; recovery: the receipt shows "mm could not be retained" (`:442-445`) and the field card shows the waterlogging state (`water-desk.tsx:1902`).
- **A burst is repaired but the field is still believed blocked** - prevention: the repair receipt lists unblocked fields; recovery: asset watch refreshes (`water-plan.ts:1208-1263`).
- **The planner's Irrigate button is disabled with only a hover title** - prevention: write the refusal beside the button and offer Renew/Repair (`water-desk.tsx:1500-1541`); recovery: the row keeps its field.
- **A missing soil-moisture reading is read as dry or saturated** - prevention: "not published - no reading" with the band still drawn (`field-desk.tsx:1232-1236` shows the pattern); recovery: an inspection fills it in.
- **Winterisation is postponed past day 280** - prevention: countdown from the first autumn day with the burst cost (`water-desk.tsx:1158-1218`); recovery: the burst alert names the repair (`:606-621`).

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

## Core dependencies (out of scope)

- Water application, drought severity, uniformity, burst outcomes, well capacity and right checks are engine models (`field-work-irrigation-gates.ts:1-31`); the UI displays them.
- Energy cost, repair cost, structure condition and settlement are engine/catalog truth (`water-plan.ts:295-330` is an estimate only).
- Trough temperature and served head are not published today and need an engine projection before the trough card can exist.
