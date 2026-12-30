# 03 — Best and worst conditions

## Scope

Ambient conditions feeding drying and equilibrium, wet-holding delay, spoilage,
heat damage and observation alerts before a lot spoils.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Ambient → aeration | `manage_storage action=aerate` (`lotId`, `airflowHours`) | `storageToolEntries` 25 | `aerateStorage` | `weatherForStateRead` → `storageAirForDay` → `aerationEquilibriumMoisturePct` | `aerationEquilibriumStamp` on lot | `storage:aeration:<lot>` alert; `aerationAirEquilibriumPct` | `utilities` debit / cash credit | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` | `source-verified` |
| Ambient → dryer | `dry_batch` | same | `dryBatch` | `estimateDrying` has **no weather parameter**; hourly throughput/fuel are pure functions of bu and points | n/a | no air-condition input published on batch | none | `src/farmbench/engine/drying.ts#estimateDrying` | `source-verified` |
| Wet-holding delay | Night `advanceWetHoldingClocks` | `market-system.ts` Night/evening pass | `createMarketSystem` | adds `elapsedHours`; `limitsReached` → `WET_HOLDING_LIMIT` notice | `wetHoldingHours`/`wetHoldingLimitHours` | `WET_HOLDING_LIMIT`; `grainStorageRiskReadout` status | none | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | `source-verified` |
| Spoilage | Night `grainNightShrinkLoss` | market Night pass | `wetBinNightHours` caps at 24 h; `wetBinSpoilageBu` | lot quantity reduced | `storageQuality` | `nextDaySpoilagePct` | inventory write-down | `src/farmbench/engine/drying.ts#grainNightShrinkLoss` | `source-verified` |
| Heat damage | engine `heatDamageShare` | `dryBatch` via `planDryerBatch` | `cropHeatDamageShare` only above ceiling; setpoint is clamped to ceiling | 0 in normal play | `heatDamageApplied` | `heatDamageShare` in batch | value haircut | `src/farmbench/engine/drying.ts#heatDamageShare` | `source-verified` |
| Pre-spoil observation | `get_storage_status` / `buildObservation` | observability / `observe` | `dryingRows`, `storage:aeration` alerts, `WET_HOLDING_LIMIT` | read-only | n/a | moisture, equilibrium, enabling tool | n/a | `src/farmbench/engine/observe.ts#buildObservation` | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | yes | aeration/dry/observe visible |
| Reachable | yes | wet lots carry a harvest wet clock via `withWetHoldingClockAtHarvest` |
| Executed | yes | wet clock advances every tick; aeration reads weather |
| Effective | partial | wet delay raises spoilage; ambient weather does **not** change drying throughput or fuel |
| Observable | yes | incoming moisture, equilibrium, next enabling tool published |
| Settled / durable | yes | clocks persist across ticks |
| Repeatable | partial | hot/humid "worst case" only affects aeration, not the dryer |

## Notable mechanics

- Best case (dry lot, clean spread, slow heat) is a proper dry-matter-conserving
  shrink to safe moisture.
- Worst case (warm wet lot held) is priced: `wetHoldingHours` drives
  `mycotoxinRiskIndex` and wet-bin spoilage; the limit notice fires at the
  short-term holding window.
- Heat damage above 60 °C cannot occur (GD-04).

## Status

- Outcome: **Partially functional**. Findings GD-04, GD-05.
