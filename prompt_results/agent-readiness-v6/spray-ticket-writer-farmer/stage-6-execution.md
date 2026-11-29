# Stage 6: execution (spray-ticket writer, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Executed | `runScheduler`, `postWorkOrderCosts` | `engine/scheduler/index.ts` | binds qualified operator/machine or queues | source-verified |
| Effective | `applySprayWorkOrder`, `sprayEfficacyForField` | `engine/crop-operations.ts`, `engine/agronomy-spray-efficacy.ts` | coverage/zone commits, efficacy | source-verified |
| Effective | `evaluateVerificationCheck` | `engine/verification.ts:285-287` | `coverage_check`/`spray_card` priced | source-verified |
| Recoverable | pause/resume/cancel, `manage_sprayer` | scheduler + machinery tools | non-destructive retry | source-verified |
| Operator skill | `workerSkillFactor`, `operatorQualifiedForOperation` | `engine/workforce.ts`, `scheduler/index.ts` | qualification gate | source-verified |

## Trace

Activation routes through `runScheduler`, which binds an `operatorQualifiedForOperation` operator and serviceable machine (or queues with an activation path), posts `postWorkOrderCosts`, and calls `applySprayWorkOrder` at completion. `sprayEfficacyForField` and coverage/zone commits consume the persisted ticket effect data; `verify_field` with `checkKind=coverage_check`/`spray_card` reads the same truth through `evaluateVerificationCheck`. Sprayer hygiene/contamination prerequisites can block the pass through `manage_sprayer`. The stage is partially functional because the scheduler never re-evaluates the stop cutoff (T-02); applicator qualification does gate execution, so a low-skill hand cannot substitute for a qualified applicator. No runtime probe was executed.

Finding link: [T-02](../findings-and-fixes.md#t-02--stop-breach-consequences-are-discovered-at-completion-rather-than-before-execution).
