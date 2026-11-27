# Stage 2: Grain carts — harvest-logistics-farmer

## Stage verdict

Partially functional (assignment persists; production effect absent — source-verified)

## Scope

`manage_harvest action=cart` with orderId, cartId, capacity; trace the persisted assignment and starvation estimate into observations and any production caller.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_harvest` single entry, `field_work`, `M/A/E` (`harvestLogisticsToolEntries#...action cart`) | source-verified |
| Provider schema / fallback / aliases | Handler reads `orderId`/`order_id`, `cartId`/`cart_id`, `cartCapacityBu`; fallback keys via `fallbackArgKeysFor` and `normalizeToolArgKeys` | source-verified |
| Dispatcher validation | Args normalized and schema-validated in `invokeToolCore`; unknown orderId and non-finite/negative capacity are handler-level `NOT_FOUND`/`VALIDATION_ERROR` | source-verified |
| Handler | `registry/harvest-logistics.ts#harvestLogisticsToolEntries` case 'cart' → `assignGrainCart` | source-verified |
| Engine mutation | `src/farmbench/engine/harvest-logistics.ts#assignGrainCart` computes `starvationRisk = clamp(1 - capacity/900)` and appends a bounded `CartAssignment` keyed by `uniqueNoticeId` | source-verified |
| Scheduler / Night caller | No scheduler/Night caller of `carts` or `starvationRisk`: `runScheduler` and `applyCropWorkOrderCompletion` never read them | source-verified |
| Persisted state / invariants | `extendedSystems.harvestLogistics.carts` bounded to `MAX_CART_ASSIGNMENTS=12`; `assertHarvestLogisticsState` checks id uniqueness and risk in [0,1] | source-verified |
| Observation / alert | `harvestLogisticsAlerts` emits a medium alert for risk > 0.5, surfaced via `observe-views.ts` | source-verified |
| Ledger / NAV / scoring | No ledger posting (`costCents:0`); starvation does not change `computeNav`/`scoreFarmRun` yield or inventory | source-verified |

## Positive path

Assigning a cart to an existing order with capacity 250 stores a deduplicated record; a small cart raises `starvationRisk` and produces a `harvestlog:` alert visible in `get_observation`.

## Negative / guard path

Unknown `orderId` returns `NOT_FOUND`; non-finite or <1 capacity returns `VALIDATION_ERROR`; the 13th assignment returns `RECORD_CAP_EXCEEDED`. No duplicate prevention for two carts on one order.

## Exact source citations

- src/farmbench/engine/harvest-logistics.ts#assignGrainCart
- src/farmbench/engine/harvest-logistics.ts#harvestLogisticsAlerts
- src/farmbench/engine/harvest-logistics.ts#CART_CAPACITY_BU
- src/farmbench/engine/harvest-logistics.ts#COMBINE_THROUGHPUT_BU_H
- src/farmbench/engine/state/invariants-extra.ts#assertHarvestLogisticsState

## Evidence labels

**source-verified** for all registry, handler, mutation, Night, observation and scoring rows; **historical** for any prior `agent-readiness*/` lead; **committed-artifact** for the published reference baseline. No row is **runtime-probed**: no dispatcher run, test, script, provider or seed probe was executed.

## Stage-specific findings


- **H-33-2 (High)** — Starvation is an alert only; no throughput/yield caller.
- **M-33-3 (Medium)** — Capacity caller-authored and no per-order duplicate guard.
