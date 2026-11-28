# Stage 11 — Failure modes and recovery

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `store_grain`, `configure_bin`, `repair_structure`, `sell_structure`, status | source-verified |
| Rejection codes | overfill (`storage-logistics.ts:371`), mixing spread (`binMixingSpoilageShare:776`), unsafe entry (`drying.ts:1000`), failed structure (`infrastructure-assets.ts:700`), heating (`:603`), storm/flood (`:751,1070`), double-sale guard | source-verified |
| Recovery | aerate, re-bin, repair, protect, re-list | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Each failure has a specific non-destructive code | cited gates | source-verified | Observable | PASS |
| Failed bin not silently storing at healthy rates | `market-system.ts:388` | source-verified | Effective | PASS |
| Double sale of structure/grain prevented | sale guard + `assertStateInvariants` | source-verified | Settled | PASS |
| Bushels conserved across tick | `assertStateInvariants` | source-verified | Settled | PASS |
| Rejected op leaves cash/condition/inventory unchanged | handler rejection paths | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
