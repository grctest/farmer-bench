# Stage 11 — Failure modes and recovery

**Entity:** `grain_header_20ft` · **Verdict: Functional** (setting gate looser — GH-01 carries)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `configure_machine`, `harvest_field`, `repair_machine`, `sell_machine`, `get_machinery_status` | source-verified |
| Rejection codes | `machinery.ts#checkMachineConfigure:701` (mount/scope), `harvest.ts#combineSettingsInBounds:309` (`COMBINE_SETTINGS_OUT_OF_BOUNDS`), mismatch override branch, sale-already-sold guard | source-verified |
| Engine mutation | rejected orders do not partially credit grain; `withRecomputedResale:453` keeps value consistent | source-verified |
| Recovery | remount correct header, repair, re-schedule, re-list (`repair_machine`, `configure_machine`, scheduler) | source-verified |
| Invariant | `assertStateInvariants` (`tick.ts:103`) prevents grounded use, double credit and sold asset in NAV | source-verified |
| Ledger | `ledger.ts#postLedgerEntry:141` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Wrong header / non-combine → specific non-destructive code | `checkMachineConfigure:701` | source-verified | Observable | PASS |
| Missed switch window / rock / breakdown → repair path | `repair_machine`, `breakdownHazard:266` | source-verified | Recoverable | PASS |
| Storm-damaged lay-up → protect/repair | `infrastructure-assets.ts:751,1070` | source-verified | Recoverable | PASS |
| Sale of sold header refused | sale handler guard + invariant | source-verified | Observable | PASS |
| Published window enforced by live gate | `combineSettingsInBounds` bounds wider than `COMBINE_SETTING_WINDOWS` | source-verified | Observable | PARTIAL (GH-01) |

**Gates:** Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PARTIAL · Settled PASS · Repeatable PASS.

**Findings:** GH-01 (Medium, carries from stage 4).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
