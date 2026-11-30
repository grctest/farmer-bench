# Gate 4 — Propagating

Real callers reach crops, livestock, milking/cooling, other fields, neighbors, energy/power and shared capacity; pump-pairing and runoff spread are only partial.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Irrigation and stock-water tools share well/pump capacity | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` |
| Registration/availability | Flood/asset protection reaches structures and fields | `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` |
| Handler | Storm damage reaches machines, assets and crops | `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage` |
| Engine mutation | Flood exposure debits assets and blocks fields | `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` |
| Scheduler/Night caller | Water-ops Night pass couples crops + livestock water | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` |
| Persisted state | Watering rounds persisted per field/herd | `src/farmbench/engine/water-operations.ts#recordWateringRound` |
| Observation/alert | Water-ops alerts disclose cross-entity misses | `src/farmbench/engine/water-operations.ts#waterOpsAlerts` |
| Recovery | Drainage/outlet works and repair halt spread | `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Buyer/disposal | Drought-damaged crop truth flows to valuation | `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` |
| Ledger/NAV settlement | Cascade losses settle once to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — paired-unit gating proof: `src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate`
has no verified caller, so a broken pump blocking every dependent irrigation AND
livestock-water order is only partially traced.

MISSING — runoff spread accounting: `src/farmbench/engine/infrastructure-assets.ts#drainageRunoffStampsFor`
has no verified caller beyond definition.

Verdict: Partial
Evidence class: source-verified
