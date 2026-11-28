# Stage 3 — Best and worst conditions

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Mostly functional** (GD-01)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_storage action=dry_batch`, `get_storage_status` | source-verified |
| Handler | `registry/storage.ts:1375` price/dry; `:731` heat share | source-verified |
| Engine mutation | `drying.ts#estimateDrying:132`, `#safeStorageMoisture:91`, `#aerationEquilibriumMoisturePct:642`, `#heatDamageShare:1053` | source-verified |
| Weather / wet holding | `drying.ts:1268`; `storage-logistics.ts#advanceWetHoldingClocks:405` | source-verified |
| Observation | `observe-views.ts:239` (equilibrium); `observe.ts:2377` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Ambient temp/humidity reach estimate + equilibrium | `drying.ts:132,642,1268` | source-verified | Effective | PASS |
| Wet-holding delay punished | `storage-logistics.ts:405`; `market-system.ts:302` | source-verified | Effective | PASS |
| Heat damage only above published ceiling | `drying.ts:1030,1053` (35 °C) | source-verified | Effective | FAIL vs 60 °C prompt (GD-01) |
| Observation publishes moisture/ambient/enabling batch | `observe.ts:2377`, `observe-views.ts` | source-verified | Observable | PASS |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable/Settled PASS · Repeatable PARTIAL.

**Findings:** GD-01 (High).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
