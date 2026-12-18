# Pump - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/infra-07-pump.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the engine blocks irrigation at order time through one paired pump/well gate (`field-work-irrigation-gates.ts:40-60`), gates stock water from the same pump factor (`water-operations.ts:269-316`; `livestock-tick.ts:401-439`) and emits a once-per-field-per-day post-dispatch notice (`infrastructure-assets.ts:2792-2837`); the Water desk now renders every watched asset rather than only field-access blockers, so a pump row shows its service state, condition, annual due day, affect chip and the inspect or repair action (`water-desk.tsx:2038-2119`; `observe-views.ts:2544-2613`), and the Water service card prints source, flow, tariff, reliability, curtailment, status and the next refusal (`water-desk.tsx:1549-1641`). What moved since the previous report: Inspect is now the row's enabling action when the asset is overdue (`observe-views.ts:2597-2610`), and the stock-water failure notice now names the failed pump ids and the repair tool (`livestock-tick.ts:427-437`). What is still missing: no pressure state, no pump card with served fields and herds, no `Stock water` chip, no blocked-order banner that names the pump, no paused order with a resume verb, no repair receipt that lists unblocked orders, and no join between pump service and power availability.

## What the prompt asks for

- Show pump condition, the 110-day inspection clock and the water services it provides.
- Connect the pump to irrigation feasibility and stock water so the consequence is physical, not cosmetic.
- Warn early when a pump-dependent order cannot deliver, including after dispatch.
- Make repair a real work order and make the water come back visibly.
- Keep power interaction understandable: a pump with no power does nothing.
- Guided Farm: `Water` group rows with condition, due day and `Irrigation`/`Stock water` chips, a blocked-order banner naming the pump, and water status on the field and herd cards.
- Manual: `More tools` -> `Infrastructure`/`Water`; inspect, repair, construct, and a water service panel with fields, herds and active orders.
- AI cockpit: a `Water systems` panel with condition, due day, service headroom, blocked orders and the model's calls.
- Screens: pump card, pressure gauge (`normal`, `low`, `off`), blocked-order banner with `Repair pump`/`Cancel order`/`Queue`, water service panel, stock-water card, repair sheet, receipts and an empty state that teaches.
- Feedback: service restored and orders unblocked before repair; a paused rather than skipped order on failure; a night notice emitted once; a power-outage line linking to generator or grid; in-dialog receipts and a deal visible before commitment.
- Progression: unlock with the first irrigation or livestock water tutorial, with mastery badges for no lost irrigation day and stock water through a heat wave.
- Failure paths: pump failed, no power, insufficient cash, overdue inspection, pledged asset, already-blocked-today; a rejected action changes nothing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pump row with condition, due day and service chips | partial | partial | partial | the watch list prints kind `Pump`, id, service state, condition, annual due day with `in N days` / `N days past due`, affect chips, held order ids and the enabling action (`water-desk.tsx:2038-2119`); the pump affect set is `['irrigation']` only (`observe-views.ts:2452-2463`), so there is no `Stock water` chip and no served-field list |
| 110-day inspection clock and overdue | partial | partial | no | `INSPECTION_DUE_DAY.pump = 110` (`infrastructure-service.ts:52`); the engine computes overdue with the year index (`infrastructure-service.ts:87-99`), while the desk row subtracts `dueDay - context.session.day` (`water-desk.tsx:2046-2049`), so it drifts across a year boundary; no teaching surface |
| Pressure gauge (`normal`, `low`, `off`, `unknown`) | no | no | no | no pressure concept exists in the engine or dashboard; the water readout publishes supply, condition, freeze fraction, heater and pump factor only (`water-operations.ts:252-316`) |
| Blocked irrigation order names the pump and offers a fix | partial | partial | partial | order-time refusal `IRRIGATION_ASSET_FAILED` carries `failedAssets`, `failedAssetIds` and `repair_infrastructure_asset` (`field-work-irrigation-gates.ts:40-60`); the destructive banner above the watch list filters blocked rows to `field_access` only (`water-plan.ts:1258-1265`; `water-desk.tsx:1989-2032`), so a pump block (affect `irrigation`) never appears there, though the pump row itself is listed below |
| Post-dispatch block reported once, order paused | partial | partial | partial | `PUMP_DEPENDENT_ORDER_BLOCKED` is emitted at most once per field per day (`infrastructure-assets.ts:2792-2837`); it is a journal notice with counts and a tool name, and nothing pauses the order or offers resume |
| Water service per field (served/derated/blocked) | yes | yes | partial | the `Water service` card prints source, kind, flow, tariff, reliability, curtailment, expiry, status and the next refusal with its tool (`water-desk.tsx:1549-1641`; `water-plan.ts:956-1010`) |
| Stock-water status: trough, freeze exposure, heater | partial | partial | partial | `waterSystemStatus` computes supply L, freeze fraction, heater effective and failed pump ids (`water-operations.ts:269-316`); the pasture board prints `Water heated/unheated` and `Fence ok/down` (`animals-desk.tsx:2463-2470`); no trough level or freeze-exposure figure reaches the herd card |
| Power interaction (`No power - pump idle`) | partial | partial | partial | `powerAvailable` reads grid, generator capacity, transfer switch and automation load (`power-system.ts:232-241`), and the power panel lists paused automation (`power-panel.tsx:242-261`); the pump asset and `waterSystemStatus` never read `powerAvailable` (`water-operations.ts:269-316`) |
| Repair with preview of unblocked orders | partial | partial | partial | the watch row opens `repair_infrastructure_asset` (`water-desk.tsx:2099-2116`; `infrastructure.ts:301-412`); the shared preview is the generic tool outcome list (`action-dialog.tsx:470-529`) and never names resumed orders |
| Inspect with risk result, in context | partial | partial | partial | `inspect_infrastructure_asset` is the row's enabling action when overdue (`observe-views.ts:2597-2610`; `infrastructure.ts:261-297`); it is a generic receipt with `failed` and the asset, not a risk band, and the failure roll needs the run seed |
| Empty state that teaches | partial | partial | no | the general empty is `Not published - this observation carries no asset watch list.` (`water-desk.tsx:2033-2036`); there is no pump-specific state |
| Teaching: tutorial, objective, glossary | partial | partial | no | a glossary entry explains a failed pump blocks irrigation (`glossary.ts:518-523`); no tutorial objective covers water assets (`tutorial.ts:99-175`) |
| Receipts (inspection, failure, night notice, repair, NAV) | partial | partial | no | the failure notice names the repair tool (`infrastructure-assets.ts:3291-3301`); the generic receipt shows settled lines (`action-dialog.tsx:1043-1100`); the asset's NAV basis exists in the engine (`infrastructure-service.ts:330-342`) but is not shown |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The destructive banner still cannot show a pump block: `blockedAccessRows` keeps only blocked rows whose affects include `field_access` (`water-plan.ts:1258-1265`), while a pump row affects `irrigation` (`observe-views.ts:2452-2463`). The row is visible in the watch list, but the loud strip that names a blocker never names the pump.
- (new) The pump affect chip under-reports its consequence: `ASSET_WATCH_AFFECTS_BY_KIND.pump` is `['irrigation']` (`observe-views.ts:2452-2463`), yet the same pump factor gates stock water in `waterSystemStatus` (`water-operations.ts:269-316`) and in the livestock tick (`livestock-tick.ts:401-439`). A student reading the chip would think only crops are affected.
- No pressure state exists, so the gauge the prompt centres on would be invented UI unless the engine publishes it (`water-operations.ts:252-316`).
- The pump card is the generic watch row: it never shows the fields and herds served, last inspected day, repair price or power state, even though the asset carries `fieldId`, `lastInspectedDay`, `repairCostCents` and `dueDay` (`infrastructure-assets.ts:183-214`) and `get_infrastructure_status` already prints `fieldId`, service factor and water-service availability (`infrastructure.ts:415-466`); the desk asset slice drops them to id, kind, condition, due day and failed (`protocol.ts:2308-2317`).
- The desk countdown ignores the year index (`water-desk.tsx:2046-2049`) while inspection and the Night failure pass share the year-aware clock (`infrastructure-service.ts:87-99`), so a row can read "in 3 days" when the engine considers the asset overdue.
- `waterSystemStatus` is used by livestock tools and the night tick (`livestock-tick.ts:401-406`; `registry-livestock.ts:2130`; `animal-care.ts:423`) but is not a desk projection, so freeze exposure, supply litres and heater state never reach the herd card.
- Power and water are not joined: a grid outage pauses automation (`power-panel.tsx:242-261`) but a failed generator or empty tank does not idle the pump in `waterSystemStatus`, so `No power - pump idle` cannot be shown truthfully yet.
- The post-dispatch notice is a journal line with counts and a tool name (`infrastructure-assets.ts:2816-2833`); the order is not paused (`infrastructure-assets.ts:2799-2837`), and there is no `Repair pump` / `Cancel order` / `Queue` strip and no resume verb.
- Nothing stages a construct work order for a pump from Guided Farm; `start_work_order` accepts `assetId` for a construct (`registry-work-orders.ts:843-904`) but the entry point is the tool index.
- No receipt keeps pressure or service before -> after, and no NAV line shows the pump's write-down or recovery (`infrastructure-service.ts:330-342`).
- (fixed) Inspect is now offered from the row when the asset is overdue (`observe-views.ts:2597-2610`; `water-desk.tsx:2099-2116`); it still returns a generic asset/failed receipt rather than a risk band (`infrastructure.ts:261-297`).
- (fixed) A failed pump in stock water now produces a notice with `failedAssetIds` and `enablingTool: repair_infrastructure_asset` (`livestock-tick.ts:427-437`); it remains journal-only, with no herd-card surface.

## Proposed UX

- **`Water` group in the Water & infrastructure desk:** one row per pump/well pair with a condition ring, status word (`Normal`, `Inspect in 9 days`, `Overdue`, `Failed`), chips `Irrigation`, `Stock water`, `No power`, and `Serves Field 2, Field 3, Herd 1`.
- **Pump card (side sheet):** id, condition, due day and word countdown, last inspected, power state (`Grid`, `Generator`, `No power`, `Not published`), a **pressure strip** (`normal`, `low`, `off`, `unknown` with a plain sentence), the service list (`Field 2 served · Field 3 derated · Herd 1 blocked`) and the repair price.
- **Blocked-order strip:** `Irrigation on Field 2 is blocked - pump P-1 failed` with `Repair pump`, `Queue` and `Cancel order`; a post-dispatch notice says `The order did not deliver water today` and offers the same verbs plus `Resume when repaired`.
- **Stock-water card on the herd card:** trough level in litres, freeze exposure in plain words, heater state and cost, `Water supply N L/day` from the engine.
- **Repair sheet:** crew, machine, days, cost, condition before -> after, `Will unblock: Irrigation Field 2`, `Cash after`; confirm posts one cost line.
- **Power link:** when the grid is down and no generator is running, the pump card shows `No power - pump idle` and links to the Power panel; when power is unknown it says `Power not published`, never `off`.
- **Primary flow:** schedule irrigation -> the preview checks the pump and power -> refusal names the pump -> the card shows condition, due day, service and pressure -> `Inspect` returns a risk band -> `Repair` previews the unblocked order -> confirm -> the water service row flips to `served` and the stock tank refills -> the receipt keeps both.
- **Empty state:** "No pump yet. Pumps move water for crops and animals. Register one from the Infrastructure tools."

## Data and server needs

- Project `waterSystemStatus` per pump and herd (supply L, freeze fraction, heater effective, failed pump ids) into the desk view (`water-operations.ts:269-316`).
- Publish a pressure state per pump (`normal`, `low`, `off`, `unknown`) with its basis; without it the gauge must be withheld, not faked.
- Add `fieldId`, `lastInspectedDay`, `repairCostCents`, `serviceFactor`, `powerState` and the served field/herd ids to the asset slice (`protocol.ts:2308-2317`); the status tool already computes most of them (`infrastructure.ts:415-466`).
- Add `stock_water` to the pump's watch affects, or publish a second affect row from the same pump factor (`observe-views.ts:2452-2463`).
- Include `irrigation` rows in the blocked-order strip, or add a second strip keyed on affect (`water-plan.ts:1258-1265`).
- Join the power seam to the pump card so `powerAvailable` and the generator state are one read (`power-system.ts:232-241`).
- Return the unblocked order ids from the repair preview so the sheet can list them (`infrastructure.ts:301-412`).
- Keep pump gating, the paired well rule and the once-per-day notice in the engine (`infrastructure-assets.ts:2660-2707`, `2792-2837`).

## Accessibility

- Pressure is a word, a number and a shape, never colour alone; `unknown` is distinct from `off` and both are in the gauge's accessible name.
- Blocked orders are announced and keyboard reachable; the strip is a list, not a toast, and `role="alert"` on the existing banner (`water-desk.tsx:1990-1993`) must not fire on every render.
- Water service lists are text alternatives to chips, with units (`L/h`, `mm`, `%`).
- Amounts, depths and volumes carry units and separators; estimates are labelled.
- The watch list's action button stays a 44 px target at 360 px and the row wraps instead of scrolling horizontally (`water-desk.tsx:2051-2117`).
- Reduced motion keeps the gauge update instant and removes only the needle easing (`juice.ts:14-22`).

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation delivers water to a field and that animals drink from a stock tank.
- **Likely misconception:** a running pump delivers water everywhere. The card must show the service list and the pressure state so a derated or blocked field is visible, and the affect chip must say stock water too.
- **First success:** repair pump P-1 and see the blocked irrigation order resume and the water service row return to `served`.
- **Teaching order:** read the pressure state, what a pump serves, blocked orders, power dependency, then stock water and freeze exposure.
- **Safe practice:** a low-condition pump that warns before it fails, so the first repair happens under no time pressure.

## Usability risks

- **Scheduling irrigation without noticing a failed or unpowered pump** - prevention: the order preview checks the pump and power; recovery: the blocked-order strip offers `Repair pump`, `Queue` and `Cancel order`.
- **Assuming a dispatched order delivered water** - prevention: a post-dispatch notice emitted once; recovery: it names the pump and offers repair and resume instead of skipping the day silently.
- **Panicking at the gauge** - prevention: `low`, `off` and `unknown` carry a plain sentence; recovery: the card links to repair, or to the generator when power is out.
- **Trust risk: a missing pressure reading drawn as `off`** - prevention: `unknown` is a fourth state with `Not published`; recovery: the card links to the power state to disambiguate.
- **Trust risk: the due-day countdown disagreeing with the engine across a year boundary** - prevention: compute `daysUntil` from the same year-aware overdue helper; recovery: show `overdue` rather than a negative countdown (`water-desk.tsx:2046-2049`; `infrastructure-service.ts:87-99`).
- **Reading the `Irrigation` chip as the pump's only service** - prevention: add `Stock water`; recovery: the herd card names the same pump when stock water fails (`livestock-tick.ts:427-437`).
- **Confirming a repair with no machine assigned** - prevention: `Confirm` is disabled with `No machine assigned` on its face; recovery: `Queue the work order` stays available.

## Emotional experience and pacing

- **Before:** a hot week and a field or herd that needs water - a low hum of urgency.
- **During:** diagnostic focus on the pump card, the pressure and the service list.
- **After:** relief as the tank fills and the irrigation runs again.
- **Peak and ending:** water returning after the repair is the peak; the recovered-service receipt is the ending, showing exactly what came back.

## Juice and feedback moments

- **Pressure gauge recovers** (level 2): the meter eases from `low` to `normal` and the field card chip clears; reduced motion: instant value with the word; sound: a soft pump hum, opt-in.
- **Blocked-order strip** (level 1): a compact strip naming the field, the pump and the reason; reduced motion: same; sound: none.
- **Stock tank refills** (level 2): the trough level rises and the freeze-exposure chip fades; reduced motion: final level shown; sound: none.

## Open questions

- Should a failed pump block new irrigation orders, or let them queue with a clear pause?
- Is stock water more urgent than irrigation to a student, and should the herd card rank it first?
- What pressure vocabulary (`low`, `derated`, `off`, `unknown`) is clearest without teaching hydraulics?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a pump failure stops, including stock water.
- [ ] A blocked irrigation order names the pump and offers a fix.
- [ ] Repair restores irrigation and stock water visibly.
- [ ] A post-dispatch failure is reported rather than silently delivering no water.
- [ ] The 110-day inspection clock and condition are visible, and the countdown agrees with the engine across a year boundary.
- [ ] A rejected action changes nothing.
- [ ] Repair previews cost, days, condition after and the orders it will unblock before confirm.
- [ ] The blocked-order surface names the pump and the field and offers `Repair pump`, `Cancel order` and `Queue`.
- [ ] Pressure is a word and a number, with `unknown` distinct from `off`; a missing value is never shown as `off`.
- [ ] The pump's affect chips include both irrigation and stock water.
- [ ] A post-dispatch blocked notice is emitted once and pauses the order instead of skipping the day.
- [ ] A test names the behaviour: a failed pump pauses an active irrigation order and the repair resumes it.

## Core dependencies (out of scope)

- Pump-dependent order gating before and after dispatch is engine-owned (`field-work-irrigation-gates.ts:40-60`; `infrastructure-assets.ts:2792-2837`).
- Water service effects on irrigation and stock water must be exposed as structured status (`water-operations.ts:269-316`).
- Power availability and its interaction with the pump come from the power seam (`power-system.ts:232-241`).
- Storm damage and NAV pricing come from the engine (`infrastructure-service.ts:330-342`).
- The 110-day clock and inspection risk are engine rules (`infrastructure-service.ts:41-99`).
- A pressure model is engine work; the UI must not invent one.
