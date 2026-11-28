# Stage 5 — Operation and capacity

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_storage action=dry_batch`; controller automation | source-verified |
| Handler | `registry/storage.ts:1375`; `automation-effects.ts:388-392` | source-verified |
| Engine mutation | `drying.ts#planDryerBatch`, `#dryerBatchHours:500`, `#dryerBatchFuelGallons:538`, `#dryingCostCents`; `MAX_DRYER_BUSHELS_PER_CALL` (`:620`) | source-verified |
| Controller math | `automation-effects.ts:388-392,442` (same capacity/fuel) | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` (fuel) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Hours/gallons/cents agree with capacity + fuel | `drying.ts:500,538`; `storage.ts:1375` | source-verified | Effective | PASS |
| 500 bu/h ceiling throttles throughput | `drying.ts:500-508,620-624` | source-verified | Effective | PASS |
| Controller runs same math | `automation-effects.ts:388-392` | source-verified | Executed | PASS |
| Operator hours + fuel inventory bound | `storage.ts` work-order binding | source-verified | Executed | PASS |
| Idempotent completion / interrupted batch rollback | batch stamp + handler rejection | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** none unique.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
