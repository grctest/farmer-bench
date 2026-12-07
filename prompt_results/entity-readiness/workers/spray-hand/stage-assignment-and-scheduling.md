# Stages 2, 4 and 5 — Working conditions, scheduling/capacity/fatigue, task assignment

## Verdict
- Stage 2 (conditions/assignment): **Partially functional**.
- Stage 4 (scheduling/capacity/fatigue): **Partially functional**.
- Stage 5 (task assignment/review/delegation): **Fully functional** at the source level.

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 2 | `spray_field` | label policy from `sprayLabelPolicy` | `checkApplicationLabel` | refuses with `LABEL_VIOLATION` + reason | work-window gate | field history | `LABEL_VIOLATION` reasons | chemical cost | `application-constraints.ts:521` | source-verified |
| 2 | `spray_field` | wind/drift | `driftOffTarget`, `sprayDriftDecision` | hold/proceed | — | — | `DRIFT_RISK_EXCEEDED` | — | `application-constraints.ts:43,463` | source-verified |
| 4 | `manage_workforce` | `setSprayStandingDuty` / `workerCommittedToSprayDuty` | workforce | roster stamp, round rotation | `advanceSprayStandingDuties` | `sprayStandingDuties` | `DUTY_NO_SHOW`, `DUTY_LATE` notices | morale/reliability dock | `workforce.ts:467,551` | source-verified |
| 4 | task binding | `workerAvailable` | `operatorQualifiedForOperation` | rejects unavailable | per tick | injury/illness/timeOff/fatigue | generic | none | `labor.ts:452` | source-verified |
| 4 | daily cap | `withinOperatorDailyShiftCap` | `operatorQualifiedForOperation` | rejects over-cap | per tick | `workerSeams.hoursWorkedToday` | generic | none | `labor.ts:523` | source-verified |
| 5 | task kinds | `TASK_KIND_SPECS.spray = {baseHours:2,minSkill:0.6,critical:true,requiredCertifications:['sprayer_applicator','wps_handler']}` | assignment validator | binds worker | scheduler | task assignment | critical review withholding | payroll | `task-assignments.ts:114` | source-verified |
| 5 | delegation | `ORG_OWNER_ID='W-owner'` | delegation handler | authority check | — | — | rejection | none | `delegation.ts:32` | source-verified |
| 5 | reliability | `noShowProbFor`, `reliabilityScoreFor` | attendance roll | seam reliability update | Night | `workerSeams.reliabilityScore` | `DUTY_NO_SHOW` | unpaid wage portion | `task-assignments.ts:425,438` | source-verified |

## Trace
Spray acceptance is governed by the label engine: `checkApplicationLabel` refuses on wind, drift
off target, inversion, rainfast, temperature, max/annual rate, RUP certification, stage cutoff,
unlabeled crop, stage window, plant-back, pollinator and buffer, and on PHI/REI when the relevant
days are supplied (`application-constraints.ts:521-649`). The standard policy hard-blocks the legal
mirror reasons plus compliance-critical reasons (`application-constraints.ts:148-178`).
Scheduling uses `workerAvailable` (fatigue < 90, no injury/illness/time-off, hours ≤ 1.5× shift)
and the absolute-day shift cap (`labor.ts:452-542`). The spray roster reserves a hand and blocks a
second spray order in the same duty window (`scheduler/index.ts:323`).

## Defects / limits
- The spray roster's Night advance explicitly applies **no crop chemistry**; it only advances the
  window, rotates assignees and docks reliability/morale on no-show/late (`workforce.ts:547-642`).
  A rostered "spray duty" therefore never becomes an actual application. See SH-03.
- `workerAvailable` is generic labour availability; there is no spray-specific best/worst
  condition predicate beyond the label engine and drift decision (which are application-time, not
  binding-time). Assignment under high wind is handled by the label/work-window path rather than a
  pre-bind rejection. Marked Partial, not a hard defect.
