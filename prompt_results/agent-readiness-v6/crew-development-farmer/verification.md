# Verification record — crew-development farmer

## What was verified

- `manage_workforce` is one registry entry with hire/roster/spray_duty/run_round/gaps/spend_limit/specialty/status/certify branches (`tools/registry/workforce.ts:33-289`).
- `setWorkerSpecialty` requires employment and the published skill floor before writing the seam (`engine/workforce.ts:944-964`).
- `attemptCertification` charges `CERT_EXAM_COST_CENTS`, enforces attempt cap and retry cooldown, rolls a seeded pass, and on success adds +0.1 skill plus the certificate (`:970-1113`); it does not check employment (CW-05).
- `setSpendLimit` rejects limits above `MAX_SPEND_AUTHORITY_CENTS` with `AUTHORITY_EXCEEDED` (`:845-847`) — the prompt's open CW-01 is resolved.
- `withinSpendAuthority` returns true when no limit is set and otherwise compares `delegatedJobCostCents` (`:930-941`).
- `delegateWorkOrder` checks the manager's authority and then the operator via `operatorQualifiedForOperation` (`engine/delegation.ts:707-716`; `tools/registry/delegation.ts:291-298`).
- `operatorQualifiedForOperation` requires specialty and skill for mapped operations but only requires certificates for spray and CDL for haul (`engine/scheduler/index.ts:330-389`) — CW-03.
- `advanceStandingDuties` runs from `advanceDelegationNight` (`engine/delegation.ts:420-424`), rotates on each duty's own completion history, and stamps `lastDone` even on no-show (`engine/workforce.ts:708-805`).
- `advanceWorkerPerformanceNight` folds verified/done/failed/refused tasks with an EWMA weight and dedupes by lexicographic id (`engine/worker-performance.ts:232-293`); task ids are unpadded (`engine/task-assignments.ts:739-741`) — CW-01.
- `coach_worker`/`warn_worker`/`set_autonomy_policy` mutate bounded seams (`worker-performance.ts:132-229`).
- `resignationRisk` and `moraleBand` are consumed by `workerPerformanceReport` (`crew-morale.ts:6-15`, `worker-performance.ts:353-357`).

## What was NOT verified

- No dispatcher probe, model provider, `bun test`, check chain or `lat` CLI. Runtime is **not re-probed**.
- A full 365-day crew-development season, assignment-review-payroll cycles across a year boundary, terminal NAV or persona profitability.

## rg / grep queries used

- `dutyHoursReservedForState|reserveHoursForState|crewHoursAfterReserve|dutyHoursForWorkerOnDay`
- `export function trainWorker|export function hireMarketCandidate|export function hireMarketPoolSize|export function hireSurgeMultiplier|export function externalLaborAllowed`
- `id: \`TASK|TASK-|nextTaskId|taskAssignments\)\.length`
- `export function operatorQualifiedForOperation|specialty|certification`
- direct reads of `engine/workforce.ts`, `engine/delegation.ts`, `engine/worker-performance.ts`, `engine/crew-morale.ts`, `engine/labour-management.ts`, `engine/labour-ramp.ts`, `engine/scheduler/index.ts`, `tools/registry/workforce.ts`, `tools/registry/delegation.ts`.

## Evidence summary

| Class | Use |
|---|---|
| source-verified | specialty floors, exam seeding, spend ceiling, delegation/activation checks, roster Night pass, performance scoring, findings CW-01…CW-07 |
| committed-artifact | `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/compliance-trade.md` |
| runtime-probed | none |
| historical | prior CW-01/CW-02/CW-03 notes in the prompt |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

**Re-verified (source-verified):** CW-01 (`worker-performance.ts:250-255,289`; `task-assignments.ts:739-741`), CW-02 (`tools/registry/workforce.ts:53-91`), CW-03 (`scheduler/index.ts:278-392`; `equipment-acquisition.ts:38-50`; `registry-work-order-activation.ts:364-399`), CW-04 (`workforce.ts:701-705,719-802,628-633`), CW-05 (`workforce.ts:977-984`), CW-06 (`registry/delegation.ts:284`; `delegation.ts:707-716`), CW-07 (`lat.md/` listing).

**New:** NEW-01 (Critical) - `appendTaskAssignment` throws at `FOUNDATION_BOUNDS.maxTaskAssignments` (120) with no pruning; dispatcher turns the `RangeError` into `HARNESS_ERROR` and any harness error fails the day (`providers/session.ts:1120-1122`).

**Could not re-verify:** no dispatcher probe, model provider, `bun test`, check chain or lat CLI was run; runtime is not re-probed, so the chore-cap failure is argued from source reachability, not observed.

**Queries used:** `advanceWorkerPerformanceNight|lastScoredTaskId`, `TASK-`, `operatorQualifiedForOperation`, `equipment_training`, `advanceStandingDuties|advanceSprayStandingDuties|lastDoneDay|no_show`, `attemptCertification|setWorkerSpecialty|setSpendLimit|MAX_SPEND_AUTHORITY_CENTS|withinSpendAuthority`, `APPROVAL_REQUIRED|OPERATOR_NOT_QUALIFIED|isQualified`, `nextTaskId|appendTaskAssignment|maxTaskAssignments`, `taskAssignments:`.

**Evidence-class summary:** source-verified - all re-checks and NEW-01; committed-artifact - the named `lat.md` docs; runtime-probed - none; historical - the prompt's CW notes.
