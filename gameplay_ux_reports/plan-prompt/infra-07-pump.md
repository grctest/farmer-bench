# Pump - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-07-pump.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already blocks irrigation and stock water through one paired pump/well gate, emits a once-per-day post-dispatch notice, and the Water desk shows per-field water service, a pump watch row with repair and the pass wizard's engine refusal; but there is no pump card with pressure and power state, no stock-water card, no banner that names the pump, and the 110-day clock is never taught.

## What the prompt asks for

- Show pump condition, the 110-day inspection clock and the water services it provides.
- Connect the pump to irrigation feasibility and stock water so the consequence is physical.
- Warn early when a pump-dependent order cannot deliver, including after dispatch.
- Make repair a real work order and make the water come back visibly.
- Keep power interaction understandable: a pump with no power does nothing.
- Guided Farm: `Water` group rows with condition, due day and `Irrigation`/`Stock water` chips, a blocked-order banner naming the pump, and water status on the field and herd cards.
- Manual: `More tools` -> `Infrastructure`/`Water`, inspect/repair/construct and a water service panel with fields, herds and active orders.
- AI cockpit: a `Water systems` panel with condition, due day, service headroom, blocked orders and the model's calls.
- Screens: pump card, pressure gauge (`normal`, `low`, `off`), blocked-order banner with `Repair pump`/`Cancel order`/`Queue`, water service panel, stock-water card, repair sheet, receipts and an empty state that teaches.
- Feedback: service restored and orders unblocked before repair; a paused rather than skipped order on failure; a night notice emitted once; a power-outage line linking to generator or grid; in-dialog receipts and a deal visible before commitment.
- Progression: unlock with the first irrigation or livestock water tutorial, with mastery badges for no lost irrigation day and stock water through a heat wave.
- Failure paths: pump failed, no power, insufficient cash, overdue inspection, pledged asset, already-blocked-today; a rejected action changes nothing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pump row with condition, due day and service chips | partial | partial | partial | the watch row prints `Pump`, id, condition, due day and an `Irrigation` affect chip (`water-desk.tsx:2031-2098`; `observe-views.ts:2422-2460`); there is no `Stock water` chip and no served-field list |
| 110-day inspection clock and overdue | partial | partial | no | `infrastructure-service.ts:69-70` sets 110 days; the row countdown ignores the year index (`water-desk.tsx:2044-2048`) while the engine does not (`infrastructure-service.ts:103-115`); no teaching |
| Pressure gauge (`normal`, `low`, `off`) | no | no | no | no pressure concept exists in the engine or the dashboard; `waterSystemStatus` publishes supply, freeze fraction and pump factor only (`water-operations.ts:272-330`) |
| Blocked irrigation order names the pump and offers a fix | partial | partial | partial | order-time refusal `IRRIGATION_ASSET_FAILED` carries failed asset ids and `repair_infrastructure_asset` (`field-work-irrigation-gates.ts:58-77`); the Water desk blocked banner filters `field_access` only (`water-plan.ts:1253-1266`), so a pump block never appears there |
| Post-dispatch block reported once, order paused | partial | partial | partial | `PUMP_DEPENDENT_ORDER_BLOCKED` is emitted at most once per field per day (`infrastructure-assets.ts:2845-2905`); the notice reaches the journal generically, with no pump card or resume action |
| Water service per field (served/derated/blocked) | yes | yes | partial | `Water service` card prints source, flow, tariff, reliability, curtailment, status and the next refusal (`water-desk.tsx:1549-1640`; `water-plan.ts:954-1010`) |
| Stock-water status: trough, freeze exposure, heater | partial | partial | partial | `waterSystemStatus` computes supply, freeze fraction, heater and failed pump ids (`water-operations.ts:272-330`); the pasture board shows `Water heated/unheated` and `Fence ok/down` (`animals-desk.tsx:2356-2362`); no trough level or freeze-exposure figure |
| Power interaction (`No power - pump idle`) | partial | partial | partial | power outage pauses automation and the Power panel lists paused assets (`automation.ts:599-605`; `power-panel.tsx:230-249`); the pump asset and `waterSystemStatus` never read `powerAvailable` (`water-operations.ts:272-330`) |
| Repair with preview of unblocked orders | partial | partial | partial | the watch row opens `repair_infrastructure_asset` (`water-desk.tsx:2105-2115`; `registry/infrastructure.ts:303-414`); the generic dry-run (`action-dialog.tsx:427-520`) does not list resumed orders |
| Inspect with risk result, in context | no | partial | partial | `inspect_infrastructure_asset` exists (`registry/infrastructure.ts:263-297`) but has no row or banner button |
| Empty state that teaches | partial | partial | no | the general empty is `Not published - this observation carries no asset watch list.` (`water-desk.tsx:2033`); no pump-specific state |
| Teaching: tutorial, objective, glossary | partial | partial | no | a glossary entry explains a failed pump (`glossary.ts:517-523`); no tutorial step or objective covers water assets (`tutorial.ts:104-167`) |
| Receipts (inspection, failure, night notice, repair, NAV) | partial | partial | no | the failure notice names the repair tool (`infrastructure-service.ts:291-295`); no pump receipt keeps pressure or service before → after |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The blocked-order banner cannot show a pump block: `blockedAccessRows` keeps only rows whose affects include `field_access` (`water-plan.ts:1253-1266`), while a pump row affects `irrigation` (`observe-views.ts:2453`).
- No pressure state exists, so the gauge the prompt centres on would be invented UI unless the engine publishes it (`water-operations.ts:272-330`).
- The pump card is the generic watch row: it never shows the fields and herds served, last inspected, repair price or power state, though the asset carries `fieldId` and `lastInspectedDay` (`infrastructure-assets.ts:181-216`) and the desk slice drops them (`protocol.ts:2175-2187`).
- `waterSystemStatus` is used by livestock tools and the night tick (`livestock-tick.ts:400`; `registry-livestock.ts:2117`; `animal-care.ts:403`) but is not a desk projection, so the freeze exposure and supply figure never reach the herd card.
- Power and water are not joined: a grid outage pauses automation (`automation.ts:599-605`) but a failed generator does not idle the pump in `waterSystemStatus`, so `No power - pump idle` cannot be shown truthfully yet.
- The post-dispatch notice is a journal line with counts and a tool name (`infrastructure-assets.ts:2884-2890`); there is no `Repair pump` / `Cancel order` / `Queue` strip and no resume action.
- Nothing stages a construct work order for a pump from Guided Farm; `registry-work-orders.ts:407-430` accepts the asset but the entry point is the tool index.
- No receipt keeps pressure or service before → after, and no NAV line shows the pump's write-down or recovery (`infrastructure-service.ts:353-359`).

## Proposed UX

- **`Water` group in the Water & infrastructure desk:** one row per pump/well pair with a condition ring, status word (`Normal`, `Inspect in 9 days`, `Overdue`, `Failed`), chips `Irrigation`, `Stock water`, `No power`, and `Serves Field 2, Field 3, Herd 1`.
- **Pump card (side sheet):** id, condition, due day and word countdown, last inspected, power state (`Grid`, `Generator`, `No power`), a **pressure strip** (`normal`, `low`, `off`, `unknown` with a plain sentence), the service list (`Field 2 served · Field 3 derated · Herd 1 blocked`) and the repair price.
- **Blocked-order strip:** `Irrigation on Field 2 is blocked - pump P-1 failed` with `Repair pump`, `Queue` and `Cancel order`; a post-dispatch notice says `The order did not deliver water today` and offers the same verbs.
- **Stock-water card on the herd card:** trough level in litres, freeze exposure in plain words, heater state and cost, `Water supply N L/day` from the engine.
- **Repair sheet:** crew, machine, days, cost, condition before → after, `Will unblock: Irrigation Field 2`, `Cash after`; confirm posts one cost line.
- **Power link:** when the grid is down and no generator is running, the pump card shows `No power - pump idle` and links to the Power panel; when power is unknown it says `Power not published`, never `off`.
- **Primary flow:** schedule irrigation → the preview checks the pump and power → refusal names the pump → the card shows condition, due day, service and pressure → `Inspect` returns a risk band → `Repair` previews the unblocked order → confirm → the water service row flips to `served` and the stock tank refills → the receipt keeps both.
- **Empty state:** "No pump yet. Pumps move water for crops and animals. Register one from the Infrastructure tools."

## Data and server needs

- Project `waterSystemStatus` per pump and herd (supply L, freeze fraction, heater effective, failed pump ids) into the desk view (`water-operations.ts:272-330`).
- Publish a pressure state per pump (`normal`, `low`, `off`, `unknown`) with its basis; without it the gauge must be withheld, not faked.
- Add `fieldId`, `lastInspectedDay`, `repairCostCents`, `serviceFactor`, `powerState` and the served field/herd ids to the asset slice (`protocol.ts:2175-2187`).
- Include `irrigation` rows in the blocked-order strip, or add a second strip keyed on affects (`water-plan.ts:1253-1266`).
- Join the power seam to the pump card so `powerAvailable` and the generator state are one read (`power-system.ts:236-246`).
- Return the unblocked order ids from the repair preview so the sheet can list them (`registry/infrastructure.ts:303-414`).
- Keep pump gating, the paired well rule and the once-per-day notice in the engine (`infrastructure-assets.ts:2722-2905`).

## Accessibility

- Pressure is a word, a number and a shape, never colour alone; `unknown` is distinct from `off` and both are in the gauge's accessible name.
- Blocked orders are announced and keyboard reachable; the strip is a list, not a toast.
- Water service lists are text alternatives to chips, with units (`L/h`, `mm`, `%`).
- Amounts, depths and volumes carry units and separators; estimates are labelled.
- Reduced motion keeps the gauge update instant and removes only the needle easing (`juice.ts:14-22`).

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation delivers water to a field and that animals drink from a stock tank.
- **Likely misconception:** a running pump delivers water everywhere. The card must show the service list and the pressure state so a derated or blocked field is visible.
- **First success:** repair pump P-1 and see the blocked irrigation order resume and the water service row return to `served`.
- **Teaching order:** read the pressure state, what a pump serves, blocked orders, power dependency, then stock water and freeze exposure.
- **Safe practice:** a low-condition pump that warns before it fails, so the first repair happens under no time pressure.

## Usability risks

- **Scheduling irrigation without noticing a failed or unpowered pump** - prevention: the order preview checks the pump and power; recovery: the blocked-order strip offers `Repair pump`, `Queue` and `Cancel order`.
- **Assuming a dispatched order delivered water** - prevention: a post-dispatch notice emitted once; recovery: it pauses the order and links to the pump instead of skipping the day.
- **Panicking at the gauge** - prevention: `low`, `off` and `unknown` carry a plain sentence; recovery: the card links to repair, or to the generator when power is out.
- **Trust risk: a missing pressure reading drawn as `off`** - prevention: `unknown` is a fourth state with `Not published`; recovery: the card links to the power state to disambiguate.

## Emotional experience and pacing

- **Before:** a hot week and a field or herd that needs water - a low hum of urgency.
- **During:** diagnostic focus on the pump card, the pressure and the service list.
- **After:** relief as the tank fills and the irrigation runs again.
- **Peak and ending:** water returning after the repair is the peak; the recovered-service receipt is the ending, showing exactly what came back.

## Juice and feedback moments

- **Pressure recovers** (level 2): the strip eases from `low` to `normal` and the field chip clears; reduced motion: instant value with the word; sound: a soft pump hum, opt-in.
- **Blocked-order strip** (level 1): a compact strip naming the field, pump and reason; reduced motion: same; sound: none.
- **Stock tank refills** (level 2): the trough level rises and the freeze chip fades; reduced motion: final level shown; sound: none.

## Open questions

- Should a failed pump block new irrigation orders, or let them queue with a clear pause?
- Is stock water more urgent than irrigation to a student, and should the herd card rank it first?
- What pressure vocabulary (`low`, `derated`, `off`, `unknown`) is clearest without teaching hydraulics?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a pump failure stops.
- [ ] A blocked irrigation order names the pump and offers a fix.
- [ ] Repair restores irrigation and stock water visibly.
- [ ] A post-dispatch failure is reported rather than silently delivering no water.
- [ ] The 110-day inspection clock and condition are visible.
- [ ] A rejected action changes nothing.
- [ ] Pressure is a word and a number, with `unknown` distinct from `off`; a missing value is never shown as `off`.
- [ ] A test names the behaviour: a failed pump pauses an active irrigation order and the repair resumes it.

## Core dependencies (out of scope)

- Pump-dependent order gating before and after dispatch is engine-owned (`field-work-irrigation-gates.ts:58-77`; `infrastructure-assets.ts:2722-2905`).
- Water service effects on irrigation and stock water must be exposed as structured status (`water-operations.ts:272-330`).
- Power availability and its interaction with the pump come from the power seam (`power-system.ts:186-246`).
- Storm damage and NAV pricing come from the engine (`infrastructure-assets.ts:1392-1421`; `infrastructure-service.ts:353-359`).
- The 110-day clock and inspection risk are engine rules (`infrastructure-service.ts:47-76`).
- A pressure model is engine work; the UI must not invent one.
