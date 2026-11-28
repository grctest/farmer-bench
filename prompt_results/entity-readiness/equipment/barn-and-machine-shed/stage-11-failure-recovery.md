# Stage 11 — Failure modes and recovery

**Entity:** `barn` / `machine_shed` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `protect_assets`, `repair_structure`, `place_livestock`, `sell_structure` | source-verified |
| Rejection codes | storm (`infrastructure-assets.ts:751`), flood (`:1070`), 20-head capacity loss (`:675`), overstock (`registry/housing.ts:326`), double repair (repair stamp), double sale guard | source-verified |
| Recovery | protect, repair, restock within capacity, re-list | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Each failure has specific non-destructive code | cited gates | source-verified | Observable | PASS |
| Failed barn cannot house full capacity | `infrastructure-assets.ts:675`; `registry/housing.ts:326` | source-verified | Effective | PASS |
| Double sale prevented | sale guard + invariant | source-verified | Settled | PASS |
| Head counts + machine inventory conserved | `assertStateInvariants` | source-verified | Settled | PASS |
| Rejected op leaves cash/condition/inventory unchanged | handler rejection paths | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
