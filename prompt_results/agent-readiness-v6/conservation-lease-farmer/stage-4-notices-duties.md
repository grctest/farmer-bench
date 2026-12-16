# Stage 4 — Notices and duties

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does `honour_land_enterprise_duty` with `enrollmentId` and `dutyCode` enforce due-day timing, one-time acknowledgement, observable alerts and Night breach detection with clawback?

## Trace

| Element | Value |
|---|---|
| Public tool | `honour_land_enterprise_duty` |
| Engine | `src/farmbench/engine/land-enterprises.ts#honourLandEnterpriseDuty` (428), `#advanceLandEnterpriseNight` (498), `#landEnterpriseAlerts` (604) |
| Duty | created at enrollment with `dueDay` = first duty day, `breached: false` |
| Breach | Night marks a missed duty breached and books a clawback share (`EARLY_EXIT_CLAWBACK_SHARE × payment`, line 518) |
| Alert | alerts report live duties; observation merges them |
| Persisted state | duties and breach flags
| Ledger/NAV | clawback posts
| Invariant | `assertLandEnterpriseState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
