# Stage 6 — Execution — spray-ticket writer

## Stage verdict

Partially functional.

## Scope

Follow activation through `runScheduler`, operator qualification, machine wear/fuel, coverage/zone commits, `applySprayWorkOrder`, agronomy efficacy and Night complaint/inspection passes; exercise `verify_field` with `coverage_check`/`spray_card`, pause/resume/cancel and `manage_sprayer` prerequisites.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `activate_work_order`, `verify_field` in `schedulerToolEntries` `registry/scheduler.ts:161`; M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `checkKind` values incl. `coverage_check`, `spray_card` | Admits alternatives | source-verified |
| Dispatcher validation | `validateToolArgs`, phase gating | Enforced | source-verified |
| Handler | `activateOperationWorkOrder` `registry-work-order-activation.ts:60`; `evaluateVerificationCheck` `scheduler.ts:622` | Real handler | source-verified |
| Engine mutation | `applySprayWorkOrder` `crop-operations.ts:867`; `sprayCoverageEfficacy` `:629` | Mutates | source-verified |
| Scheduler / Night caller | `runScheduler` `scheduler/index.ts:343`; `operatorQualifiedForOperation` `:218` | Runs | source-verified |
| Persisted state / invariants | `assertSprayerHygieneState` `invariants-extra.ts:1141`; `assertStateInvariants` | Guarded | source-verified |
| Observation | coverage/zone alerts | Observable | source-verified |
| Ledger / NAV / scoring | fuel, wear and ticket costs via `postWorkOrderCosts` | Settled | source-verified |

## Positive path

Activation binds a serviceable machine and a `sprayer_applicator`-qualified operator; `runScheduler` posts fuel/wear and completes through `applySprayWorkOrder`. `verify_field` with `coverage_check` or `spray_card` uses `evaluateVerificationCheck` and records an outcome. Sprayer hygiene is guarded by `assertSprayerHygieneState` at commit.

## Negative / guard path

`workerSkillFactor` (`workforce.ts:534`) is called at `crop-completion.ts:1130` and `registry/labor.ts:800`, but `applySprayWorkOrderCore` never reads it: `sprayCoverageEfficacy` (`crop-interventions.ts:188`) receives stock efficacy, setup, drift, scouting and sub-label factors, not operator skill. A qualified low-skill applicator executes with the same efficacy as a high-skill one.

## Exact citations

- `src/farmbench/engine/scheduler/index.ts#runScheduler` (`:343`)
- `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (`:218`)
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (`:867`)
- `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy` (`:188`)
- `src/farmbench/engine/workforce.ts#workerSkillFactor` (`:534`)
- `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` (`:1141`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| S-02 | High | Applicator skill does not feed spray efficacy despite `workerSkillFactor` being live elsewhere. |
