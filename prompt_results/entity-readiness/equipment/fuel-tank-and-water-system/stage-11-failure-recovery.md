# Stage 11 — Failure modes and recovery

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `refuel`, `manage_water_ops`, `repair_structure`, `sell_structure` | source-verified |
| Rejection codes | below reserve (`machinery.ts:1232`), elevator premium quote (`:1118`), unclaimed delivery (`scheduleFuelDelivery`), frozen water (`livestock-reserves.ts:100`), flooded pump (`infrastructure-assets.ts:1070`), double delivery (`uniqueNoticeId`), double sale guard | source-verified |
| Recovery | reduce work, order bulk, wait for morning, heat/rotate, repair, re-list | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Each failure has specific non-destructive code | cited gates | source-verified | Observable | PASS |
| Litres conserved across tick | `assertStateInvariants` | source-verified | Settled | PASS |
| Delivery posts cash once | `uniqueNoticeId` + `postLedgerEntry` | source-verified | Settled | PASS |
| Disposed utility cannot supply | sale guard + livestock gates | source-verified | Settled | PASS |
| Rejected op leaves levels/cash/inventory unchanged | handler rejection paths | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
