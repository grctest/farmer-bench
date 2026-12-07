# Gate 2 — Immediate and stateful (`oats`)

Gate verdict: **Pass**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` |
| Registration / availability | `registry-work-order-planting.ts:757-796` |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760-1272`) |
| Engine mutation | Stand with 1100 GDD and 4.4 °C base; compaction/seedbank (`:1205-1239`) |
| Scheduler/Night caller | `advanceFieldCrop` (`crop-completion.ts:1773`) |
| Persisted state / invariants | `qualityHistory`, `cumulativeQuality` |
| Observation / alert | Stand telemetry (`crop-zones.ts:1513`) |
| Recovery action | Replant |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Seed cost (bushels) at order time |
| Source symbol | `crop-completion.ts#applyPlantCompletion` |
| Evidence class | source-verified |

## Assessment

The first effect of any exposure is a persisted stand/field mutation; kill gates write a failed stand with cause (`agronomy.ts:1915-1929`).
