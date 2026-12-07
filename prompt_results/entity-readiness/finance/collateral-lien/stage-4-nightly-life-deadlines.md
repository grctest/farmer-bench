# Stage 4 - Nightly life and deadlines

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Covenant deadline | `add('covenant_check', COVENANT_CHECK_DAY, 'get_lender_status')` | `tools/registry/finance.ts:240` | source-verified |
| Covenant evaluation | `covenantResults` + `covenantInputsFromState` | `engine/lender.ts:469-526`, `:928` | source-verified |
| Breach record | `covenant_breach_open:<year>:<covenant>` | `engine/lender.ts:576`, `:983-1005` | source-verified |
| Remedy | waiver fee, rate step-up, cure by Day 306 + 7 | `engine/lender.ts:529-558` | source-verified |
| Operating line rollover | Day 275 decision, freeze on failure | `engine/lender.ts:1128-1161` | source-verified |
| Deadline observation | `lender_covenant_check` in deadline wall | `engine/observe-alerts.ts:976` | source-verified |
| Pending pledge settlement | Night records pending pledge | `finance-credit.ts` pledge path; `lender.ts:653-681` | source-verified |

## Trace

Covenants are re-checked at the published review windows and Day 306; a breach is persisted with a year-scoped marker, and the remedy publishes a fee, a rate step-up and a cure date. The operating line is frozen at Day 275 if the package is incomplete or breaches are open. Both the deadline and the breach are visible to the agent.

## Stage verdict

**Fully functional.** Dated, non-destructive, and recoverable (waiver/cure).
