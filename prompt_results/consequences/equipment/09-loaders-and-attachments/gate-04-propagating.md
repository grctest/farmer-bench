# Gate 4 — Propagating

Real coupling reaches fields, crops, ditches/culverts/lanes/fences, drainage, workers, neighbors and shared capacity; hydraulic-contamination spread has no writer.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Construct orders target infrastructure assets and fields | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` |
| Registration/availability | Infrastructure tool entries expose asset lifecycle | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` |
| Handler | Structure/infra construction mutates asset condition | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` |
| Engine mutation | Storm damage reaches machines and freshly built assets | `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage` |
| Scheduler/Night caller | Night infrastructure pass advances defects and failures | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` |
| Persisted state | Flood exposure and failed-asset flags block field access | `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` |
| Observation/alert | Failed-asset count and drainage status surface spread | `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureCount` |
| Recovery | Inspect/repair asset plus drain and cleanup paths | `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Buyer/disposal | Field/crop damage from bad grade flows to crop valuation | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` |
| Ledger/NAV settlement | Labor fatigue and violation liability post to ledger/NAV | `src/farmbench/engine/labor.ts#fatigueGainForHours` |

MISSING — hydraulic-fluid contamination writer to ditch water or crops: flood writer
`src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` moves water,
but no spill/contamination reader carries fluid into water/crop state with refusal.

Verdict: Partial
Evidence class: source-verified
