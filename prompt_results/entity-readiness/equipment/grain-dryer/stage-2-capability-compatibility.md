# Stage 2 — Capability and compatibility

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_storage action=dry_batch`; `store_grain` handoff | source-verified |
| Handler | `registry/storage.ts:667,685` (safe moisture) | source-verified |
| Engine mutation | `drying.ts#safeStorageMoisture:91`, `#estimateDrying:132`; `storage-logistics.ts#storageCapacityAvailable:371`; `drying.ts#binEntryAllowed:1000` | source-verified |
| Controller scope | `automation-effects.ts:388-392,442` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Only lots above safe moisture accepted | `storage.ts:685`; `drying.ts:91` | source-verified | Reachable | PASS |
| Already-dry lot / wrong crop refused with code | `dry_batch` gate in `storage.ts` | source-verified | Observable | PASS |
| Destination gated by capacity + entry | `storage-logistics.ts:371`; `drying.ts:1000` | source-verified | Reachable | PASS |
| Controller automates only supported batch | `automation-effects.ts:388-392,442` | source-verified | Executed | PASS |
| Storage handoff exposed | `storage.ts#storageToolEntries:1502` | source-verified | Exposed | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
