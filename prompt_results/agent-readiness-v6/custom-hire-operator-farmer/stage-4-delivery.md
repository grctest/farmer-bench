# Stage 4 — Delivery

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Work orders from `accept_custom_job` and `hire_contractor` resolve through the scheduler tool group. | src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries | source-verified | Pass |
| Reachable | `customJobFieldEffect` requires a neighbouring field and capacity booking; future bookings settle at Night. | src/farmbench/engine/custom-job-market.ts#customJobFieldEffect | source-verified | Pass |
| Executed | `contractorBookingWorkOrder` derives the correct service operation, but `customJobFieldEffect` overwrites it with `operation: 'till'` before completion. | src/farmbench/engine/custom-job-market.ts#customJobFieldEffect; src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder | source-verified | Partial |
| Effective | `applyFieldOperationCompletion` executes tillage regardless of advertised harvest/spraying service; machine/fuel/wear postings follow the wrong operation. | src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion | source-verified | Partial |
| Observable / recoverable | Work-order status exposes the (wrong) operation; no service-specific refusal. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Partial |
| Settled / durable | Machine wear/fuel post once; work-order seams validated at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second job cycle available; delivered effect wrong and economics unverified. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: the core delivered field effect does not match the sold service (F26-01).

## Findings touching this stage

- **F26-01 (High):** unconditional `operation: 'till'` override.

See [findings-and-fixes.md](findings-and-fixes.md).
