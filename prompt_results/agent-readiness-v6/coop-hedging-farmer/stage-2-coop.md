# Stage 2 — Co-op

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`, `leave_coop` resolve once in finance group. | src/farmbench/tools/registry/finance.ts#financeToolEntries | source-verified | Pass |
| Reachable | Membership and scheduled calls gated by co-op state and published due days. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `capitalCallCents` posts cash/equity; `settleDueCoopCapitalCalls` posts scheduled calls at Night. | src/farmbench/engine/coop.ts#capitalCallCents; src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls | source-verified | Pass |
| Effective | `PATRONAGE_CASH_PCT` splits patronage; `writeDownCoopFailure` applies the failure haircut; `patronageNight` settles once per year. | src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT; src/farmbench/engine/finance/transfers-night.ts#patronageNight | source-verified | Pass |
| Observable / recoverable | Capital calls appear on `get_upcoming_obligations`; equity readouts expose member value. | src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems | source-verified | Pass |
| Settled / durable | Balanced ledger postings; co-op state validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Repeatable membership/call cycle; persona economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional; no co-op finding remains.

## Findings touching this stage

None in current source.
