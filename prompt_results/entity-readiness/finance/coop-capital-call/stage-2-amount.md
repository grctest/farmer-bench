# Stage 2 — Amount (co-op capital call)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Sized from equity | `capitalCallCents(equityCents, COOP_CAPITAL_CALL_PCT)` with 10% | Pass |
| Integer cents | `Math.round`, non-negative equity | Pass |
| Unique id | `COOPCALL-ENGINE-<year>`; a second call per year rejected (`CALL_ALREADY_SCHEDULED`) | Pass |
| Due date | Issue day + notice days, rolling to the next year when past 365 | Pass |

Trace: `src/farmbench/engine/coop-system.ts#coopCapitalCallTerms`; `COOP_CAPITAL_CALL_PCT`. No finding.
