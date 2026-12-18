# Gate 10 - Repeatable and economical

**Verdict: PARTIAL.** The mechanics look repeatable and bounded enough for a second season, and guards fail closed rather than crashing. The economics are the problem: construct is a repeatable, near-free condition pump, and attachment ownership is modelled as self-sufficient power units, so the loader's apparent profitability is not the intended construct economics.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | Everything in gates 1-9; the repeat unit is `start_work_order` (construct) -> `activate_work_order` -> Night dispatch -> completion -> `repair_structure`/`repair_infrastructure_asset` |
| Registration/availability predicate | Phase gates; ownership; condition < 100; attachment/service/fuel gates for the bound machine |
| Handler | `createOperationWorkOrder`; `activateOperationWorkOrder`; `applyFieldOperationCompletion`; `repairToolEntries` |
| Engine mutation | +10 condition and resale per completed order; fuel/wear debit per worked tick |
| Scheduler/Night caller | `runScheduler`; `createMachinerySystem` |
| Persisted state | Structure/asset condition and resale, loader condition/hours/fuel, ledger |
| Observation/alert | `get_structure_status` condition/resale; `get_infrastructure_status` conditionPct |
| Recovery action | Repair, service, refuel, construct rework |
| Buyer/disposal gate | Sale/auction on condition; NAV reads the same resale |
| Ledger/NAV settlement | Fuel/repairs debits; NAV uplift booked through the condition/resale write, not through cash |
| Exact source symbol(s) | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`, `#applyInfrastructureConstruction`, `#CONSTRUCT_CONDITION_GAIN_PCT`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`; `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` |
| Evidence class | source-verified (economics arithmetic); repeatability source-derived, not re-probed |

## Economic arithmetic (source-verified inputs)

- Capital: loader 3,000,000c + bucket 150,000c = 3,150,000c.
- One honest 40-acre construct pass with the 1.8 m bucket at 6 kph and 0.8 efficiency: area rate 1.8 x 6 x 0.8 / 10 = 0.864 ha/h = 2.135 ac/h; 40 ac / 2.135 = 18.7 h; fuel 18.7 x 5 L/h = 93.6 L at 135 c/L = 12,636c; wear ledger 18.7 h x 100c = 1,870c; total roughly 14,500c plus operator hours.
- The same order with `acres: 0.01` still completes in one scheduler tick and is charged the full tick hours (`advanceWorkOrder` stores `lastProgressHours: hours` even when only 0.01 acre was needed), roughly 8 h = 40 L = 5,400c fuel plus 800c wear = 6,200c.
- Gain: +10 condition on the opening machine shed. Basis = 2,000,000 x 100 / 70 = 2,857,143c; +10 points = 285,714c resale/NAV uplift.
- Comparison: `repair_structure` charges `basis x gain / 100`, i.e. 28,571c per condition point; construct costs roughly 500-1,450c per point. Construct is roughly 20-55x cheaper per point than the paid repair.
- The order is repeatable: `applyStructureConstruction` refuses only at condition 100 or for the *same* `workOrderId`. A new order id applies another +10. Three orders take the shed from 70 to 100 for under 50,000c while booking about 857,000c of NAV.
- Infrastructure assets: each new construct order plus one `repair_infrastructure_asset(workOrderId)` call gives +10 `conditionPct` at no cash repair; registration is 100,000c per asset, so the same pump applies to any ditch/culvert/lane/entrance/fence/gate.

## Repeatability and guard behaviour

- Concept: service resets its own interval, fire and repair use once keys, construct uses per-order stamps, the annual clock advances with no year reset, and the season runner has a fixed 365-day horizon plus attempt/round budgets, so a second season has no unbounded loop. The 730-day horizon was not executed.
- Guards fail closed: unknown machine/asset, laid-up, leased-expired, undelivered, grounded, service-overdue, fuel-reserve, cold-start, lien, in-use and full-condition all return explicit refusals instead of proceeding.
- Bounds: `MAX_INFRASTRUCTURE_ASSETS` 100, machine auctions 32, work-order mask caps, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` 6, `MAX_STORM_STRUCTURE_DAMAGE_PCT` 40, spill/litre caps.
- The construct pump is bounded per asset (condition 100) and by the infrastructure inventory cap, but it repeats across every structure and asset, and each order returns roughly 20x its fuel/wear cost, so the loader's capital is recovered faster through the pump than through any intended construct value.

## Support cost versus economic viability

| Layer | Cost |
|---|---|
| Loader capital | 3,150,000c with bucket |
| Annual ownership drag | hours/age depreciation plus 0.25 used-sale haircut on resale, 100 h service quote, fuel |
| Construct revenue (NAV) | 285,714c per 10 points on the machine shed; 857,143c for 70 -> 100 |
| Net | Strongly positive per order (roughly 20x the fuel/wear cost of a 40-acre pass and far more with small acres), but because of the pump, not because construct quality or capacity is priced |

A loader used only for honest, capped construct work still pays for itself; a loader with no construct target is a pure capital and depreciation loss. That inversion is the economic finding: the audit cannot certify the loader's economics as balanced, only that the current pump makes it profitable.

## Positive/negative scenarios

- Positive: after buying the loader, run one construct order on the shed and `get_structure_status` shows 70 -> 80 with resale up by the basis share; `get_nav_breakdown` moves the machinery/structures bucket once.
- Positive (repeat): a second order 80 -> 90 and a third 90 -> 100, each with a fresh ledger fuel/wear debit and no double count of the same order.
- Negative: with no damaged structure and no asset below 100, construct orders return at full condition (no gain) and the loader only depreciates.
- Negative (guard): a second season attempt with the loader laid up is refused `MACHINE_LAID_UP` until `unlay_machine`, not a harness fault.
