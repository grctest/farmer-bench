# Stage 5 — Harvest

Stage verdict: **Partially functional**.

## Scope

`harvest_fish_pond`; automatic proposed order, real `harvest` operation, field/capacity binding, activation path, crew, maturity, survivors, grade, lot id.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `harvest_fish_pond`; automatic proposed order, real `harvest` operation, field/capacity binding, activation path, crew, maturity, survivors, grade, lot id. | source-verified |
| Reachable | `harvest_fish_pond` (order 151) and `create_fish_harvest_work_order` (order 149.5) both registered once with `activate_work_order` hints. | source-verified |
| Executed | Auto-booking returns `QUEUED`; with a work order it checks hired crew before calling the engine. | source-verified |
| Effective | `createFishHarvestWorkOrder` binds field/acres/harvest effectData; `harvestFishPond` requires an `active` order on the same field, computes surviving fish and a catalog-priced graded lot. | source-verified |
| Observable/recoverable | Rejections name `harvest_fish_pond` or `activate_work_order`, both registered tools. | source-verified |
| Settled/durable | Harvest valuation uses `fishProvisionalPrice()`; no cash until `sell_fish`, inventory value enters NAV. | source-verified |
| Repeatable/economical | Book, activate and complete a fish harvest after 120 days; assert one integer-lb FISH lot and one completed order. / Complete a `proposed` order or harvest a pond with no survivors; assert `WORK_ORDER_NOT_ACTIVE`/`NO_SURVIVORS` with no lot and no ledger change (F14-07: early harvest is only grade-discounted). | source-verified |

## Complete trace

- **Public tool / action and schema:** `harvest_fish_pond`; automatic proposed order, real `harvest` operation, field/capacity binding, activation path, crew, maturity, survivors, grade, lot id.
- **Registration and availability predicate:** `harvest_fish_pond` (order 151) and `create_fish_harvest_work_order` (order 149.5) both registered once with `activate_work_order` hints.
- **Handler:** Auto-booking returns `QUEUED`; with a work order it checks hired crew before calling the engine.
- **Engine mutation:** `createFishHarvestWorkOrder` binds field/acres/harvest effectData; `harvestFishPond` requires an `active` order on the same field, computes surviving fish and a catalog-priced graded lot.
- **Scheduler / Night caller:** Scheduler owns activation of the proposed order; the engine completes the order only on a successful harvest.
- **Persisted state and invariants:** Lot id deduplicated with `uniqueNoticeId`; work-order status transitions to complete; pond stock cleared.
- **Observation / alert:** Rejections name `harvest_fish_pond` or `activate_work_order`, both registered tools.
- **Ledger / NAV / settlement:** Harvest valuation uses `fishProvisionalPrice()`; no cash until `sell_fish`, inventory value enters NAV.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder; src/farmbench/engine/animal-enterprises.ts#harvestFishPond; src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries; src/farmbench/engine/scheduler/index.ts#runScheduler.

## Positive path

Book, activate and complete a fish harvest after 120 days; assert one integer-lb FISH lot and one completed order.

## Negative / guard path

Complete a `proposed` order or harvest a pond with no survivors; assert `WORK_ORDER_NOT_ACTIVE`/`NO_SURVIVORS` with no lot and no ledger change (F14-07: early harvest is only grade-discounted).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
