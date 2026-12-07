# Gate 2 — Immediate and stateful (`winter_wheat`)

Gate verdict: **Pass**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` |
| Registration / availability | `registry-work-order-planting.ts:757-796` |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760-1272`) |
| Engine mutation | Stand with `vernalizationIncluded: true`, `vernalizationHours` seeded to 0 (`phenology.ts:404-406`), valuation annual, straw flag on catalog |
| Scheduler/Night caller | `advanceFieldCrop` (`crop-completion.ts:1773`) |
| Persisted state / invariants | `vernalizationHours`, `qualityHistory`, stage |
| Observation / alert | Stand telemetry (`crop-zones.ts:1513`) |
| Recovery action | Replant |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Seed cost at order time |
| Source symbol | `phenology.ts#createCropStand` (`:374-436`) |
| Evidence class | source-verified |

## Assessment

The first persisted effect includes the vernalization counter, so an un-met chill requirement is visible state, not a hidden flag.
