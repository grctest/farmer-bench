# 21.2 Co-op — membership, patronage, capital calls, failure, exit
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Step | Tool/engine | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| Join | `join_coop` finance.ts:1803 | share 100,000c (coop.ts lat community-welfare.md:35), enabling `get_coop_equity` on error (:1829) | `engine/coop.ts` | source-verified | ✓ |
| Schedule call | `schedule_coop_capital_call` :1983 | engine-derived amount/due, caller pct/date ignored (finance.ts:1988 description) | source-verified | ✓ |
| Manual settle | `coop_capital_call` :1887 | finds scheduled COOP_CAPITAL_CALL_KIND item, cash→coop_equity ledger, equity+=call, removes schedule (:1909-1966) — Night cannot double-post | source-verified | ✓ |
| Night settle | `settleDueCoopCapitalCalls:341` | due-day+amount>0 filter; insufficient cash → +7d deferral, cap + notice w/ enablingTool (:360-410) | `engine/coop-system.ts#settleDueCoopCapitalCalls`, caller `finance/lending-night.ts:129` | source-verified | ✓ recoverable |
| Patronage | `patronageNight:54` | day365 only, once/year (`lastPatronageYearIndex`), eligible = delivered−patronized bushels, 50% cash (`PATRONAGE_CASH_PCT=0.5` coop.ts:14) / equity split, ledger post | `engine/finance/transfers-night.ts#patronageNight`, caller `finance-system.ts:183` | source-verified | ✓ settled once |
| Failure | Night `writeDownCoopFailure:465` (lending-night:132) + tool `record_coop_failure` finance.ts:2088 | write-down + standing penalty (lat :35) | `engine/coop-system.ts#writeDownCoopFailure` | source-verified | ✓ |
| Leave | `leave_coop` finance.ts:2125 | departure standing −5, 30d rejoin cooldown (lat) | source-verified | ✓ |
| NAV | equity at 15% haircut | `coopEquityValueCents:134` (coop.ts) used scoring.ts:177 + observe.ts:3441; invariant requires ledger coop_equity == persisted equity (lat :35) | source-verified | ✓ no double count found |

Payable-wall: `coop_capital_call` kind is in PAYABLE_SCHEDULED_KINDS (obligations-night.ts:54, cross-ref prompt20). **Verdict: Pass.**
