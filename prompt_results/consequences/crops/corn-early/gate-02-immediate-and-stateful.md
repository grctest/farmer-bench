# Gate 2 — Immediate and stateful (`corn_early`)

Gate verdict: **Pass**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` (plant_crop) |
| Registration / availability | Occupied/failed gates `registry-work-order-planting.ts:757-796` |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760-1272`) |
| Engine mutation | Persists `cropStand` (GDD target 1250, stage, quality, valuation), compaction, seedbank (`:1223-1239`) |
| Scheduler/Night caller | `advanceFieldCrop` (`crop-completion.ts:1773`) |
| Persisted state / invariants | `qualityHistory`, `cumulativeQuality` |
| Observation / alert | Stand telemetry (`crop-zones.ts:1513`) |
| Recovery action | Replant (if recommended) |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Seed cost at order time (`registry-work-order-planting.ts:1044-1058`) |
| Source symbol | `crop-completion.ts#applyPlantCompletion` |
| Evidence class | source-verified |

## Assessment

The hybrid's first effect is a persisted stand with its own 1250-GDD target, not the full-season
1425 target. Identity is preserved in `cropStand.cropId`.
