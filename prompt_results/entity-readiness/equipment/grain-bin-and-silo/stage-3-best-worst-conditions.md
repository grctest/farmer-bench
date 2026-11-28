# Stage 3 — Best and worst conditions

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Functional** (heating notice assumption — GB-02)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `store_grain`, `aerate_grain`, `get_storage_status` | source-verified |
| Handler | `registry/storage.ts` storage handlers; `market-system.ts:386,388` Night pass | source-verified |
| Engine mutation | `storage-logistics.ts#binPrepSpoilageMultiplier:276`, `#binMixingSpoilageShare:776`, `#siloHeatingRisk:603`, `#grainQualityDecayBu:557` | source-verified |
| Observation | `observe-views.ts:434,491` (heating readout); `observe.ts:2377` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Safe moisture / aeration equilibrium live | `drying.ts:91,642` | source-verified | Effective | PASS |
| Prep multiplier and mixing spread change bushels/grade | `storage-logistics.ts:276,776`; `market-system.ts:386` | source-verified | Effective | PASS |
| Heating changes persisted bushels at Night | `market-system.ts:411`; `storage-logistics.ts:603` | source-verified | Effective | PASS |
| Observation publishes moisture/temp/prep/enabling tool | `observe-views.ts`, `observe.ts:2377` | source-verified | Observable | PASS |
| Heating notice uses persisted lot temp | `siloHeatingRiskLots(inventory, 25)` | source-verified | Observable | FAIL (GB-02) |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PARTIAL.

**Findings:** GB-02 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
