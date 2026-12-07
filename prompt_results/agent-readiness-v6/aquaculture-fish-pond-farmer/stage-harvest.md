# Stage 5: Harvest

Harvest a mature pond into a saleable lot against an active harvest work order.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `harvest_fish_pond`, `create_fish_harvest_work_order`, `activate_work_order`. |
| Schema | `pondId`, optional `workOrderId`. |
| Registration/availability | `crop-animal-expansion.ts:586` (harvest), `:517` (create order), phase `M/A/E`. |
| Handler | `harvestFishPond` (`animal-enterprises.ts:1304`), `createFishHarvestWorkOrder` (`:783`). |
| Engine mutation | fish inventory lot created; pond cleared/marked matured; work order completed. |
| Scheduler/Night caller | `runScheduler` (`engine/scheduler/index.ts`); `schedulerToolEntries`. |
| Persisted state/invariants | work order status; fish lot id; `assertExpansionState`. |
| Observation/alert | harvest-ready notice; enabling `activate_work_order` or `sell_fish`. |
| Ledger/NAV | fish inventory value; pond asset drops. |
| Source symbol | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` (1304). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: pondId + optional order id.
2. Registration: single.
3. Availability: phase-based.
4. Handler: requires stocked pond, in season, an existing `harvest` order bound to the pond field and `status === 'active'` (`1310-1341`); without a supplied order it books a proposed order and returns `QUEUED` with `activate_work_order` (`crop-animal-expansion.ts:597-623`).
5. Engine mutation: lot + pond update.
6. Scheduler: order must be activated; `runScheduler` completes it.
7. Invariants: validated.
8. Observation: enabling tool disclosed; maturity gate drives grade (`1350-1359`).
9. Ledger: one lot valuation.
10. Evidence: source-verified.

Crew is required when a labour system exists and has no workers (`NO_CREW`, enabling `hire_worker`) (`625-631`).

## Verdict

Fully functional in source. The rejection's enabling tool names a registered tool. Runtime not re-probed.
