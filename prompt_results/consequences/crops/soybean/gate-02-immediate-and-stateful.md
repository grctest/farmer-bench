# Gate 2 — Immediate and stateful (`soybean`)

Gate verdict: **Pass**

| Trace | Value |
|---|---|
| Public tool/action and schema | `plant_field` |
| Registration / availability | `registry-work-order-planting.ts:757-796` |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760-1272`) |
| Engine mutation | Persists stand with GDD target 1200, stage, quality, valuation; compaction/seedbank (`:1205-1239`) |
| Scheduler/Night caller | `advanceFieldCrop` (`crop-completion.ts:1773`) |
| Persisted state / invariants | `qualityHistory`, `cumulativeQuality` |
| Observation / alert | Stand telemetry (`crop-zones.ts:1513`) |
| Recovery action | Replant |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Seed cost at order time |
| Source symbol | `crop-completion.ts#applyPlantCompletion` |
| Evidence class | source-verified |

## Assessment

The first effect of any exposure is persisted stand/field state; kill gates write
`stage: failed`, `dailyQuality: 0` and a death cause (`agronomy.ts:1915-1929`).
