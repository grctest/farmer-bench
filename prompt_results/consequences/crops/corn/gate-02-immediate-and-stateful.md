# Gate 2 — Immediate and stateful (`corn`)

Gate verdict: **Pass**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` (plant_crop), harvest, spray |
| Registration / availability | Planting/stand gates `registry-work-order-planting.ts:757-796` |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760-1272`) |
| Engine mutation | Persists `cropStand` with `gddAccrued`, `stage`, `cumulativeQuality`, `yieldPotentialPerAcre`, `plantingFitness`, `valuation` (`crop-completion.ts:1102-1167`, `:1223-1239`) |
| Scheduler/Night caller | `advanceFieldCrop` each phase (`crop-completion.ts:1773`); Night closes quality day (`phenology.ts:696-736`) |
| Persisted state / invariants | `CropStand.qualityHistory`, `dailyQuality`, `cumulativeQuality`; field `compaction`, `weedSeedbank` (`agronomy.ts:1425-1436`) |
| Observation / alert | Stand telemetry (`CropStandTelemetry`, `crop-zones.ts:1513`) |
| Recovery action | Replant (stand `failed`/`replantRecommended`) |
| Buyer / disposal gate | n/a at this gate |
| Ledger / NAV settlement | Seed expense at planting (`registry-work-order-planting.ts:1044-1058`) |
| Source symbol | `crop-completion.ts#applyPlantCompletion`; `phenology.ts#advanceCropStandTick` |
| Evidence class | source-verified |

## Assessment

The first effect of any exposure is a persisted stand mutation, not a transient notice. Frost/heat/
drown kill writes `stage: 'failed'`, `dailyQuality: 0`, `deathCause` and clamps
`cumulativeQuality` to ≤0.02 (`agronomy.ts:1915-1929`).
