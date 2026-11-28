# Stage 2 — Capability and compatibility

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `store_grain`, `configure_bin`, entry actions (`registry/storage.ts`) | source-verified |
| Handler | `registry/storage.ts:679,1197` (capacity), `:1432` (safe moisture) | source-verified |
| Engine mutation | `storage-logistics.ts#storageCapacityAvailable:371`; `drying.ts#safeStorageMoisture:91`, `#binEntryAllowed:1000` | source-verified |
| Distinct state | `storage-state.ts#StructureState`; `scenario.ts:83-132` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Persisted 1000 bu refuses overfill | `storage-logistics.ts:371`; `registry/storage.ts:679` | source-verified | Executed | PASS |
| Grain/moisture accepted only by compatible structure | `registry/storage.ts:1432`; `drying.ts:91` | source-verified | Effective | PASS |
| Physical entry gated by `binEntryAllowed` | `drying.ts:1000`; `bin-entry.ts:175` | source-verified | Executed | PASS |
| Silo heating not applied to hopper bin | distinct `StructureState` IDs | source-verified | Effective | PASS |
| Caller cannot choose unowned capacity/ID | `registry/storage.ts` state lookups | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
