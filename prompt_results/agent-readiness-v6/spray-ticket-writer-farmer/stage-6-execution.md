# Stage 6 — Execution

Activation through `runScheduler`, operator qualification, machine wear/fuel, coverage/zone commits, `applySprayWorkOrder`, agronomy efficacy, Night complaint/inspection passes, plus `verify_field` (`coverage_check`, `spray_card`) and pause/resume/cancel/manage_sprayer prerequisites.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `activate_work_order`, scheduler tools, `verify_field`, `manage_sprayer` |
| Reachable | Pass | certification/specialty gates name their enabling tools (`field-work.ts:357`) |
| Executed | Pass | `activateOperationWorkOrder`; `runScheduler` (`src/farmbench/engine/scheduler/index.ts:663`) |
| Effective | Pass | `postWorkOrderCosts` (`:1924`); `applySprayWorkOrder`; `sprayEfficacyForField` (`src/farmbench/engine/agronomy-spray-efficacy.ts:6`) |
| Observable | Pass | `NO_OPERATOR`, `MACHINE_OUT_OF_SERVICE`, queued activation path |
| Settled | Pass | wear/fuel/inventory/ledger posted once |
| Repeatable | Partial | no runtime confirmation of a full season |

## Per-stage trace

- **Tool / schema:** `activate_work_order`, `verify_field` (`action=verify`, phase `M/A/E`), `pause_work_order`, `resume_work_order`, `cancel_work_order`, `manage_sprayer`.
- **Registration / availability:** scheduler and field-work registries.
- **Handler:** `activateOperationWorkOrder` (`src/farmbench/tools/registry-work-order-activation.ts`), scheduler loop, `evaluateVerificationCheck` (`src/farmbench/engine/verification.ts:264`).
- **Engine mutation:** machine wear/fuel, coverage, crop effects, residue, resistance, inventory, ledger.
- **Scheduler / Night caller:** `runScheduler`, `postWorkOrderCosts`, `communityComplaintsNight`.
- **Persisted state / invariants:** work order status, machine condition, field stand/residue, ledger.
- **Observation / alert:** activation rejection codes; verification findings.
- **Ledger / NAV:** cost posts once; NAV reads balances.
- **Source symbols:** `[[src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation]]`, `[[src/farmbench/engine/scheduler/index.ts#runScheduler]]`, `[[src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts]]`, `[[src/farmbench/engine/crop-operations.ts#applySprayWorkOrder]]`, `[[src/farmbench/engine/verification.ts#evaluateVerificationCheck]]`, `[[src/farmbench/engine/workforce.ts#workerSkillFactor]]`.
- **Evidence class:** source-verified.

## Key observations

- Operator qualification for spray is enforced by the scheduler (`operatorQualifiedForOperation`, `scheduler/index.ts:278`) and the tool description names the certifications/specialty.
- `spray_card` and `coverage_check` both read the prior spray effect's setup values; a missing nozzle/pressure is a finding (`verification.ts:359-395`, `:524-553`).
- `workerSkillFactor` exists; whether it is a spray caller was not proven (the prompt warns not to assume a harvest/task skill factor is a spray caller). Treat operator skill → spray execution as unverified.

**Stage verdict: Partially functional.**
