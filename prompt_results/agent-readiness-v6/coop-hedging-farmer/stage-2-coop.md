# Stage 2 - Co-op

Verdict: **Fully functional**.

Goal: membership shares, cash/equity postings, payable scheduling, Night settlement, patronage split, failure write-down and NAV haircut.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `join_coop`, `coop_capital_call`/`schedule_coop_capital_call`, `record_coop_failure`, `leave_coop` (`src/farmbench/tools/registry/community.ts#communityToolEntries`) | source-verified |
| Membership | `COOP_MEMBERSHIP_SHARE_CENTS` 100,000; `coopEquityValueCents` (`src/farmbench/engine/coop.ts`) | source-verified |
| Patronage | `PATRONAGE_CASH_PCT` (half cash) and `COOP_PATRONAGE_CENTS_PER_BU` 5; `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts`) once per year | source-verified |
| Capital calls | `capitalCallCents` = 10% of equity; issued day 30 with a 14-day notice (`COOP_CAPITAL_CALL_ISSUE_DAY`, `COOP_CAPITAL_CALL_NOTICE_DAYS`); `settleDueCoopCapitalCalls` then `scheduleEngineCoopFailure`/`writeDownCoopFailure` run in the Night lending pass | source-verified |
| Deferral | `defer: true` shifts the call seven days and increments the per-call count | source-verified |
| Failure | `coopFailureLossCents` advisory in the notice; `writeDownCoopFailure` posts the real write-down | source-verified |
| NAV | 15% equity haircut (`COOP_EQUITY_HAIRCUT_PCT`); invariant requires `coop_equity` ledger balance to match persisted equity exactly | source-verified |
| Standing | departure -5, failure -15, call default -10 plus 5% equity write-down; rejoin cooldown 30 days | source-verified (doc + symbol) |

## Gate Results

All applicable gates pass: cash and equity post once, calls settle on Night, and NAV and the ledger are reconciled by invariant.

No findings at this stage.
