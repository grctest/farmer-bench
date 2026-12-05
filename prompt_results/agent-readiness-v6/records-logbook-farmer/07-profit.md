# Stage 7 - Profit

## Scope

Reconcile avoided penalties, audit credits, rework, filing fees, cash, liabilities
and NAV across a complete-record season and a deliberate-gap season; separate
recordkeeping support from persona economics.

## Source-verified reconciliation mechanisms

| Flow | Mechanism | File:symbol | Evidence class |
| --- | --- | --- | --- |
| Avoided fixed-deadline penalty | filing before the due day yields `on_time` and no Night penalty; late/missing pays `min(cap, daysLate * daily)` | `engine/compliance-system.ts#evaluateComplianceFiling`; `engine/compliance.ts#sweepComplianceFilings` | source-verified |
| Never-filed dynamic filing | `movement_records` missing is skipped after a due-day fallback warning, so no penalty posts | `engine/compliance.ts:270-295` | source-verified |
| Missing-record rework | bounded 5,000c cap, 2h per finding up to two findings, posted `labor` debit / `cash` credit | `engine/operations-log.ts#missingRecordCostCents`; `tools/registry/scheduler-verification.ts#priceMissingRecord`; caller `scheduler.ts:929` | source-verified |
| Verification labour | checker earns (0.5 + rework hours) x hourly wage accrued to the worker | `tools/registry/scheduler.ts:890-907` | source-verified |
| Clean-audit credit | 5,000c once per year when every evidence gate is clean, posted `cash` debit / `other_income` credit | `engine/verification.ts#recordVerificationOutcome` (`:796-837`) | source-verified |
| MMP late penalty | 10% of annual fee capped at 45,000c once per overdue year | `engine/compliance.ts#sweepMmpDeadlines` | source-verified |
| Filing fees | NMP/MMP/application-record paths return fee data; where a fee posts it is ledger-backed | `tools/registry/compliance.ts#file_report` | source-verified (paths differ by report type) |
| NAV | verification credit bucket, compliance liability and cash are part of `assembleNav`/`scoreFarmRun` | `engine/scoring.ts#scoreFarmRun` | source-verified |

## Complete-record season

Every recordable work order is bound to a log row, every fixed deadline is filed on
time, and verification checks pass. Source-only arithmetic: the season avoids the
published caps (75,000c acreage, 100,000c application records, 150,000c movement,
45,000c MMP) and can earn one 5,000c clean-audit credit per year. It still pays
re-filing costs only if a record is missing, so a complete season pays none.

## Deliberate-gap season

A gap season pays the re-filing cost per verified missing record (capped at 5,000c
per check), the fixed-day penalties when missed, and the worker's rework hours.
Because never-filed `movement_records` is not penalized (FS38-H1), the deliberate-gap
season can be cheaper than a late-filed one for that obligation - a perverse
incentive.

## Verdict

- **Technical support:** partial - penalty, credit, rework and NAV seams are live and
  once-keyed, but the dynamic-filing gap and non-idempotent re-filing distort the
  economics.
- **Economic viability:** **not established**. No fixed-seed 365-day run was
  executed; the arithmetic above uses published constants only and does not prove a
  profitable season.
