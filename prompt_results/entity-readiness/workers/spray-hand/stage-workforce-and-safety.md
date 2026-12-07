# Stages 6, 7 and 8 — Payroll/morale/retention, safety/PPE/health, performance/coaching

## Verdict
- Stage 6 (payroll/morale/retention): **Fully functional** at the source level.
- Stage 7 (safety/PPE/health): **Fully functional** at the source level.
- Stage 8 (performance/coaching/autonomy): **Partially functional**.

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 6 | payroll at Night | `settleWorkerPay` | Night labour loop | `payAccruedCents→0`, `lastSettledPayCents`, escrow | `runNightDomainPasses` | `labour.wagesPayableCents`, worker pay fields | `CRITICAL_TASK_REVIEW_FAILED` | `postLedgerEntry` wage posting | `labor.ts:351`, `labor-system.ts` | source-verified |
| 6 | hiring | `hireWorker`, `hireMarketCandidate` | labour-management | creates WorkerState | — | `labour.workers` | hire data | cash/accrual | `labour-management.ts:22,717` | source-verified |
| 7 | PPE | `PPE_PROFILES`, `ppeStatus` | labour-compliance | ppe stock status | Night compliance | PPE inventory | ppe status | PPE cost | `labour-compliance.ts:132` | source-verified |
| 7 | filings | `LABOUR_FILING_IDS` | labour-compliance | filing requirement | `advanceLabourComplianceNight` | compliance filings | violation | penalty | `labour-compliance.ts:20` | source-verified |
| 7 | heat/injury | `heatInjuryFactor`, `ergonomicInjuryRate`, `safetyIncidentRate` | safety-system | injury roll | Night (`labor-system.ts:798`) | `worker.injury`, comp claim | injury notice | workers-comp cost | `safety-system.ts:73`, `labor-system.ts:62` | source-verified |
| 8 | skill/performance | `workerSkillFactor` | settlement consumers | quality multiplier from skill/performance/fatigue | — | `workerSeams.performanceScore` | via settlement | lot value | `workforce.ts:1127` | source-verified |
| 8 | training | `attemptCertification` (+0.1 skill) | workforce | skill gain | — | worker skill | pass/fail | exam cost | `workforce.ts:1085` | source-verified |

## Trace
Night settlement zeroes accrued pay, records released pay and escrows pay for failed critical work,
emitting an agent-visible notice with the `verify_task` enabling tool (`labor.ts:351-393`).
Withholding is reconciled by `assertWithholdingReconciled` (`labor.ts:403`). PPE profiles and
labour filing ids are first-class (`labour-compliance.ts:20,132`), and heat injury is consumed in the
Night injury roll (`labor-system.ts:798` → `safety-system.ts:73`). Skill feeds settlement quality
through `workerSkillFactor` (`workforce.ts:1127-1145`).

## Limits
- Coaching is only the certification exam's +0.1 skill. There is no separate coaching tool traced
  here; the prompt's "coaching raises skill measurably" is satisfied only by exams. Stage 8 is
  therefore Partial.
- I did not trace a spray-specific performance score separate from the generic worker seam.
