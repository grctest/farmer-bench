# Stages 6, 7 and 8 — Payroll/morale/retention, safety/PPE/health, performance/coaching

## Verdict
- Stage 6: **Fully functional** at the source level.
- Stage 7: **Fully functional** at the source level.
- Stage 8: **Fully functional** at the source level (corrected in the enhancement pass).

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 6 | payroll | `settleWorkerPay` | Night loop | pay zeroed, released, escrow | `runNightDomainPasses` | `wagesPayableCents`, pay fields | `CRITICAL_TASK_REVIEW_FAILED` | `postLedgerEntry` | `labor.ts:351` | source-verified |
| 6 | hiring | `hireWorker`, `hireMarketCandidate` | labour-management | create WorkerState | — | `labour.workers` | hire data | cash/accrual | `labour-management.ts:22,717` | source-verified |
| 7 | PPE | `PPE_PROFILES`, `ppeStatus` | labour-compliance | ppe status | Night compliance | PPE inventory | status | cost | `labour-compliance.ts:132` | source-verified |
| 7 | filings | `LABOUR_FILING_IDS` | labour-compliance | filing state | `advanceLabourComplianceNight` | filings | violation | penalty | `labour-compliance.ts:20` | source-verified |
| 7 | heat/injury | `heatInjuryFactor`, `ergonomicInjuryRate`, `safetyIncidentRate` | safety-system | injury roll | Night | `worker.injury` | injury notice | comp claim | `safety-system.ts:73`, `labor-system.ts:798` | source-verified |
| 8 | skill/performance | `workerSkillFactor`, `reliabilityScoreFor` | settlement/assignment | quality + reliability | Night | `workerSeams.performanceScore` | via settlement | lot value | `workforce.ts:1127`, `task-assignments.ts:425` | source-verified |

## Trace
Night payroll settles accrued wages once, escrows critical-review failures and reconciles withheld
pay (`labor.ts:351-428`). PPE and labour filings are modelled in `labour-compliance.ts` with a Night
advance, and heat/ergonomic/safety incident rates are consumed by the Night injury roll. Skill and
reliability feed settlement and attendance.

## Limits
- ~~Coaching is limited to exam skill gain; no separate coaching tool was traced. Stage 8 Partial.~~
  **Correction (enhancement pass):** `coachWorker` and `warnWorker` exist and adjust the persisted
  `performanceScore` (`worker-performance.ts:132-188`), `setAutonomyPolicy` sets the review floor
  (`:191-...`), and the score feeds `workerSkillFactor` (`workforce.ts:1127-1146`). The earlier
  "no separate coaching tool" statement was a coverage miss, not a defect.
- I did not trace a machine-operator-specific performance score distinct from the generic seam
  (still open as a coverage note, not a defect).
