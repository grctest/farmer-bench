# Stage 11 — Failure modes and recovery

**Entity:** `corn_header_8row` · **Verdict: Functional** (gate looser — CH-01 carries)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `configure_machine`, `harvest_field`, `repair_machine`, `sell_machine`, status | source-verified |
| Rejection codes | `machinery.ts:701` (mount/scope), `harvest.ts:309` (`COMBINE_SETTINGS_OUT_OF_BOUNDS`), `headerMismatchOutcome` on forced soybean, sale-already-sold guard | source-verified |
| Recovery | remount correct header, repair, re-schedule, re-list | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Wrong crop / non-combine → specific non-destructive code | `machinery.ts:701` | source-verified | Observable | PASS |
| Forced soybean mismatch priced, no silent correction | `harvest.ts:347` | source-verified | Effective | PASS |
| Rock/breakdown/storm → repair/protect paths | `repair_machine`, `infrastructure-assets.ts:751,1070` | source-verified | Recoverable | PASS |
| Sale of sold header refused | sale guard + invariant | source-verified | Observable | PASS |
| Published window enforced by live gate | bounds differ | source-verified | Observable | PARTIAL (CH-01) |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled/Repeatable PASS.

**Findings:** CH-01 (Medium, carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
