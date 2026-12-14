# Three-enterprise shared capacity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/105-three-enterprise-shared-capacity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - herds, workers, the dairy cooler, power assets and contractor capacity are each shown somewhere, and the engine already computes one shared capacity, but there is no Capacity board with enterprise lanes, a shared-resource strip, a contention dialog, a shared-asset card or a settlement split table.

## What the prompt asks for

- Three enterprise lanes (Dairy, Greenhouse, Apiary), each with today's needs, queued orders, hours wanted, output and a "waiting since" chip.
- One shared strip for hands-hours, fleet-hours and power kW, with committed and free segments plus a text total.
- A contention dialog: two orders side by side, the resource both want, the arbitration result, the reason and the loser's resume time.
- An arbitration timeline of the day with preempted gaps and queued tails.
- A shared-asset card: cooler litres used and capacity, generator kW draw and fuel, wear since service, and enterprise tags.
- A settlement split table: each enterprise's revenue and direct costs, with shared costs as a farm-level line marked "not split per enterprise" when the engine publishes no split.
- Warnings before loss: cooler over capacity, draw above service, a lane waiting more than a day, an order about to miss its window.
- Every refusal in the journal with order id, resource and next valid action; one debit per shared asset; no double-counted NAV bucket.
- Accessibility: a text equivalent for the strip, numeric priority ranks, units with tabular figures, a dialog readable without the timeline graphic, reduced motion and 8th-grade explanations of arbitration, preemption and shared capacity.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Three enterprise lanes with needs, queue, hours, output, waiting chip | no | no | no | `office-dialog.tsx:53-189` has no Enterprises or Capacity tab; no lane component exists |
| One shared strip: hands-hours, fleet-hours, power kW | partial | partial | no | Crew card lists workers but no hours pool (`workforce-panel.tsx:44-129`); power assets in `power-panel.tsx:160-207`; `get_action_capacity` returns crewHours/windowHours/machines (`scheduler.ts:192-197,262-290`) but is specialist-only |
| Contention dialog with winner, reason and resume time | partial | partial | no | Task queue shows a priority column (`people-desk.tsx:930-952`, `crew-plan.ts:266-319`); no contention reason or resume estimate |
| Arbitration timeline with preempted gaps | no | no | no | No timeline; `get_action_capacity` reports paused orders and predicted clear ticks as raw data (`scheduler.ts:242-261`) |
| Shared-asset card: cooler, generator, wear, enterprise tags | partial | partial | no | Cooler status and tank temperature (`dairy-desk.tsx:79-83,232-290`); power assets (`power-panel.tsx:160-207`); no usage log tagged by enterprise |
| Settlement split table with farm-level shared cost | partial | partial | no | Only the flower enterprise budget is typed and shown (`protocol.ts:1105-1125`, `finance-desk.tsx:728-761`); no split table and no shared-cost line |
| Warnings: cooler over capacity, power over service, waiting lane, missed window | partial | partial | no | Dairy cooler-down summary (`dairy-desk.tsx:259-290`); outage risk (`power-plan.ts:327-331`); no lane-wait or window warnings |
| One debit per shared asset, NAV buckets once | partial | partial | no | Housing gauges aggregate assigned head (`animals-desk.tsx:868-889`); NAV is a single HUD line (`view-model.ts:284-290`); no per-asset usage ledger |
| Retire an enterprise and release its share | partial | partial | no | `retire_enterprise` (`diversification.ts:644-...`) is specialist-only; no lane view |
| Accessibility of a capacity strip | no | no | no | No strip exists; the dialog would need the text alternative the prompt asks for |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- No Capacity board or enterprise lanes. The office tabs cover Fields, Animals, Dairy, Perennials, Equipment, People, Money, Market and more (`office-dialog.tsx:53-189`), but nothing groups three enterprises against one pool.
- The shared pool is invisible. `get_action_capacity` already returns `windowHours`, `crewHours`, `milkingHoursReserved`, `dutyHoursReserved`, `overheadReserveHours`, `availableCrewHours`, machines and trucks (`scheduler.ts:262-290`), but it is not in `action-catalog.ts`, so Guided Farm never shows it.
- `activate_work_order` (`scheduler.ts:372-...`) and `get_enterprise_status` / `retire_enterprise` (`diversification.ts:424-470,644`) are specialist-only rows, not lane verbs.
- No contention dialog: the task queue exposes priority as a raw column (`crew-plan.ts:266-319`, render at `people-desk.tsx:947`), but not who lost, why, or when it can resume. `get_action_capacity` computes paused orders and predicted clear ticks (`scheduler.ts:247-261`) that nothing displays.
- Shared assets are separate cards in separate desks: the dairy cooler in `dairy-desk.tsx:79-83,232-290`, power in `equipment-desk.tsx:1438`, housing in `animals-desk.tsx:868-889`. No card shows one asset, its load, its wear and which enterprise used it.
- No settlement split. `desks.finance` is `unknown` (`protocol.ts:934`); the only typed enterprise budget is the flower budget (`protocol.ts:1105-1125`), so per-enterprise revenue, direct cost and shared cost cannot be compared.
- No shared-cost line marked "not split per enterprise"; the Finance desk shows totals, not allocations (`finance-desk.tsx:538-674`).
- No lane-wait or window warnings; `suggestions.ts` has a general fatigued-worker nudge (`:276-289`) but nothing about contention.
- `glossary.ts` defines "Crew day", "Fatigue" and "Engine hours" but not arbitration, preemption or shared capacity.

## Proposed UX

- **Capacity board** on the farmstead map (or as the first tab of a new Office "Capacity" desk): three lanes - Dairy, Greenhouse, Apiary - each with today's need chips, queued orders, hours wanted, output and a "waiting since" chip.
- **Shared strip** pinned above the lanes: three bars for hands-hours, fleet-hours and power kW, each with committed and free segments and a text total ("Hands 38 of 40 hours used; power 44 of 50 kW; cooler 720 of 900 L").
- **Contention dialog:** when two orders want the same resource, show them side by side with the resource, the arbitration result, a one-line reason ("milking has a fixed window; the greenhouse order can shift"), and the loser's resume time. Priority is a number, never a color.
- **Arbitration timeline:** the day as a sequence of order blocks with preempted gaps and queued tails, readable as a table without the graphic.
- **Shared-asset card:** cooler litres used and capacity, generator kW draw and fuel, wear since service, and enterprise tags for each use.
- **Settlement split table:** one row per enterprise with revenue and direct cost; a farm-level shared-cost row marked "not split per enterprise" when the engine publishes no split; the farm total always reconciles to the ledger.
- **Lane actions:** start/pause an order, set priority, activate or retire an enterprise, each with a preview of who waits and for how long.
- **Empty state:** "One enterprise active. Add a second to see shared capacity start to bind."

Primary flow: board -> read the strip -> see a lane waiting -> open the contention dialog -> set priority or pause -> confirm with the wait preview -> advance the day -> read the three settlement lines and the shared cost.

## Data and server needs

- A typed `CapacityDeskView` in `protocol.ts`: `pool {handsHours, fleetHours, powerKw, committed, free}`, `lanes[] {enterpriseId, label, hoursWanted, orders[], outputCents?, waitingSinceDay?}`, `contention? {resource, winnerOrderId, loserOrderId, reason, loserResumeDay}`, `assets[] {id, kind, capacity, used, wear, enterpriseTags[]}`, `settlement {byEnterprise[], sharedCostCents, splitAvailable}`.
- Project `get_action_capacity` (`scheduler.ts:262-290`), the cooler and tank state (`dairy-desk.tsx`), power assets (`power-panel.tsx`), housing capacity (`animals-desk.tsx`) and the task queue (`crew-plan.ts:266-319`) into it, bounded like the other desks (`observation.ts:109-111`).
- Add `activate_work_order`, `get_action_capacity`, `get_enterprise_status` and `retire_enterprise` to `action-catalog.ts` with guided verbs and real previews.
- Publish the arbitration reason and predicted resume from the scheduler, never re-rank in the client.
- Publish a per-enterprise settlement only where the engine can attribute it; otherwise `splitAvailable: false` and the farm-level total.
- Keep redaction: enterprise labels and totals survive; hidden seeds do not.

## Accessibility

- The shared strip needs a text equivalent, exactly as the prompt says: "Hands 38 of 40 hours used; power 44 of 50 kW; cooler 720 of 900 L."
- No color-only priority: ranks are numbers and the waiting chip carries a duration.
- Units everywhere: hours, kW, litres and dollars, with tabular figures.
- The contention dialog reads top to bottom without the timeline graphic.
- Reduced motion stops timeline blocks sliding; the final order is immediate.
- 8th-grade copy; arbitration, preemption and shared capacity explained on first use and added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** the student knows three enterprises exist, and that people and machines cannot be in two places at once.
- **Likely misconception:** three enterprises mean three crews and three budgets. The single shared strip corrects it: one pool, one cooler, one power budget.
- **First success:** resolving the first contention and seeing both enterprises still function.
- **Teaching order:** one enterprise -> add a second -> meet contention -> set priority -> read the shared asset -> read the split.
- **Safe practice:** practice mode with a small cooler and a generous crew; priorities are reversible before the day advances.

## Usability risks

- **The arbitration loser is assumed broken** - prevention: the card says "waiting for hands, resume at 14:00" with a resume chip; recovery: the contention dialog reopens.
- **Shared cost is assumed split per enterprise** - prevention: the split table labels shared cost farm-level when no split is published; recovery: the farm total reconciles to the ledger.
- **Capacity is assumed to refresh per enterprise** - prevention: one strip, one total, with the three demands shown against it; recovery: the strip explains the shortfall.
- **Trust risk: a per-enterprise profit number looks authoritative** - prevention: show "unavailable" rather than allocating shared cost by guess; recovery: the farm-level total is always shown.

## Emotional experience and pacing

- **Before:** ambition - three enterprises feel like three chances.
- **During:** triage pressure, then the satisfaction of a schedule that fits.
- **After:** a balanced day feels earned; a starved lane feels like a real cost.
- **Peak and ending:** the peak is the first day all three settle; the ending is the season split, where the player decides which enterprise stays. Remove the feeling that waiting is a bug.

## Juice and feedback moments

- **Contention resolves** (level 1): the winning order slides into its slot and the loser gets a waiting chip; reduced motion: both states change at once; sound: none.
- **Shared asset stays within limits** (level 2): the cooler and power bars settle under their limits with final numbers; reduced motion: static bars; sound: a soft hum, opt-in.
- **Three settlements post** (level 3, milestone): the three enterprise lines settle in sequence, then the shared-cost line; reduced motion: final table; sound: three soft chimes, opt-in.

## Open questions

- Is three enterprises the right teaching load, or does two produce the same lesson with less noise?
- Should priority be manual, automatic, or a hybrid the player can override?
- Would a per-enterprise shared-cost allocation be worth engine work, or is farm-level honesty the better lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Hands, fleet hours and power are shown as one shared pool across all three enterprises.
- [ ] A losing work order shows why it lost and when it can resume.
- [ ] The shared cooler or generator is debited once per use, visible in the card.
- [ ] Each enterprise settles once and NAV counts every asset bucket once.
- [ ] Per-enterprise shared cost shows "unavailable" if the engine does not publish a split.
- [ ] Retiring an enterprise releases its share and leaves no orphaned orders.

## Core dependencies (out of scope)

- Scheduler arbitration, capacity derivation and carry-over are engine rules (`scheduler/`); the UI explains their decisions and never re-ranks them itself.
- Labor hours, fatigue and qualification are engine rules (`labor-system.ts`); the UI displays the result.
- Power draw, cooler capacity and shared-asset wear are engine authority; the UI shows the same state to all three lanes.
- Per-enterprise settlement and NAV are engine and scoring authority; the UI reconciles receipts to the ledger.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; workspace tabs; ~75 code sentences.
- **Still open:**
  - No Capacity board or enterprise lanes. The office tabs cover Fields, Animals, Dairy, Perennials, Equipment, People, Money, Market and more (`office-dialog.tsx:53-189`), but nothing groups three enterprises against one pool.
  - The shared pool is invisible. `get_action_capacity` already returns `windowHours`, `crewHours`, `milkingHoursReserved`, `dutyHoursReserved`, `overheadReserveHours`, `availableCrewHours`, machines and trucks (`scheduler.ts:262-290`), but it is not in `action-catalog.ts`, so Guided Farm never shows it.
  - `activate_work_order` (`scheduler.ts:372-...`) and `get_enterprise_status` / `retire_enterprise` (`diversification.ts:424-470,644`) are specialist-only rows, not lane verbs.
  - No contention dialog: the task queue exposes priority as a raw column (`crew-plan.ts:266-319`, render at `people-desk.tsx:947`), but not who lost, why, or when it can resume. `get_action_capacity` computes paused orders and predicted clear ticks (`scheduler.ts:247-261`) that nothing displays.
  - Shared assets are separate cards in separate desks: the dairy cooler in `dairy-desk.tsx:79-83,232-290`, power in `equipment-desk.tsx:1438`, housing in `animals-desk.tsx:868-889`. No card shows one asset, its load, its wear and which enterprise used it.
  - No settlement split. `desks.finance` is `unknown` (`protocol.ts:934`); the only typed enterprise budget is the flower budget (`protocol.ts:1105-1125`), so per-enterprise revenue, direct cost and shared cost cannot be compared.
  - No shared-cost line marked "not split per enterprise"; the Finance desk shows totals, not allocations (`finance-desk.tsx:538-674`).
  - No lane-wait or window warnings; `suggestions.ts` has a general fatigued-worker nudge (`:276-289`) but nothing about contention.
  - `glossary.ts` defines "Crew day", "Fatigue" and "Engine hours" but not arbitration, preemption or shared capacity.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
