# Stage 1 — Identity and authority (co-op capital call)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Engine issues the call | `scheduleEngineCoopCapitalCall` on `COOP_CAPITAL_CALL_ISSUE_DAY` (day 30) from persisted `coop.equityCents` | Pass |
| Once per year | Year-derived `coop_call_scheduled:<year>` marker and `COOPCALL-ENGINE-<year>` id | Pass |
| Membership required | No-op without `extendedSystems.coop` or positive equity | Pass |
| Caller label cannot create it | `schedule_coop_capital_call` is a separate explicit tool; caller `callPct`/dates are echoed as ignored by `coop_capital_call` | Pass |
| Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | Pass |

Trace: `scheduleEngineCoopCapitalCall`; `coop_capital_call`; `schedule_coop_capital_call`. No finding.
