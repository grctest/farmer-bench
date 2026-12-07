# Stage 5 — Build, repair and condition restoration

Repair must restore the generator and power must resume; construction must restore a bounded 10 points idempotently; a rejected job must grant nothing.

## Verdict

**Fully functional for the repair/construct mechanics.** Repair sets condition 100 and clears failure, so `generatorInfrastructureFactor` returns 1 and backup power resumes if fuel and auto-transfer remain. Construction is idempotent and cash-safe.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `repairInfrastructureAsset` sets 100 and `failed:false`, posts recorded cost | `src/farmbench/engine/infrastructure-assets.ts:964-1021` | source-verified |
| `CONSTRUCT_CONDITION_GAIN_PCT = 10` | `src/farmbench/engine/infrastructure-assets.ts:110` | source-verified |
| `applyInfrastructureConstruction` idempotent on work-order id, caps at 100, no cash post | `src/farmbench/engine/infrastructure-assets.ts:1031-1117` | source-verified |
| Repair tool requires completed, asset-bound construct order for the work-order path | `src/farmbench/tools/registry/infrastructure.ts:265-325` | source-verified |
| Repair does not refuel; fuel is separate (`refuel_generator`) | `src/farmbench/tools/registry/infrastructure.ts:699-770`; `power-system.ts:132-152` | source-verified |
| `generatorInfrastructureFactor` returns 1 after repair | `src/farmbench/engine/power-system.ts:120-131` | source-verified |

## Trace

- **Public tool/schema:** `repair_infrastructure_asset`, `construct` work order, `refuel_generator`.
- **Registration/availability predicate:** asset exists; work-order path needs a completed bound order.
- **Handler:** `repairInfrastructureAsset`, `applyInfrastructureConstruction`.
- **Engine mutation:** asset condition/failure/idempotency stamps; power fuel via refuel.
- **Scheduler/Night caller:** construct order via scheduler; repair via tool.
- **Persisted state/invariants:** construct stamps.
- **Observation/alert:** success payload with `conditionGainApplied`.
- **Ledger/NAV settlement:** cash repair posts once; construct posts nothing.
- **Exact symbols:** `repairInfrastructureAsset`, `applyInfrastructureConstruction`.
- **Evidence class:** source-verified.

## Notes

A generator repaired to 100 but with an empty tank remains unusable (`generatorFuelL <= 0`), which is correct: the recovery path is repair then `refuel_generator`.
