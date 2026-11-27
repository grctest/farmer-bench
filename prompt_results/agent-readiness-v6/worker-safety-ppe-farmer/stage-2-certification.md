# Stage 2 — Certification

## Stage verdict

Partially functional. Certification tools and seeded exams mutate worker credentials and gate dangerous work, but the injury discount recognizes only two cert IDs and inspection helpers have no tool surface (source-verified; runtime not re-probed).

## Scope

Verify `hire_worker certifications=...`, `train_worker certification=...` and `manage_workforce action=certify`: allowed cert IDs, seeded exams, cost/skill gates, duplicate credentials and enforcement at spray, haul, equipment and task activation.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `train_worker` in `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`; `manage_workforce` in `workforceToolEntries`; `hire_worker` in labor registry. | source-verified |
| Provider schema / fallback / aliases | `certification`, `certifications`, `workerId` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `laborTrainingToolEntries`/`workforceToolEntries` invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/workforce.ts#attemptCertification`; `src/farmbench/engine/safety.ts#evaluateWorkSafety`; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `src/farmbench/engine/task-assignments.ts#cdlGateForHaul`. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#rollInjury` Night roll uses certs at :112-114. | source-verified |
| Persisted state / invariants | Worker certifications; `assertStateInvariants`. | source-verified |
| Observation | Required certifications in `get_safety_status`. | source-verified |
| Ledger / NAV / scoring | Certification cost via `postLedgerEntry`. | source-verified |

## Positive path

The agent certifies an operator with a seeded exam; spray/haul/equipment activation enforces the credential and the Night injury roll discounts certified workers.

## Negative / guard path

An uncertified operator is refused at activation; duplicate credentials are not double-counted. The discount remains narrow (WSP-4).

## Citations

`src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`; `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`; `src/farmbench/engine/workforce.ts#attemptCertification`; `src/farmbench/engine/safety.ts#evaluateWorkSafety`; `src/farmbench/engine/labor-system.ts#rollInjury` (:112-114).

## Stage findings

- **WSP-4 — Medium — still-open:** only `equipment_training` and `wps_handler` discount the injury roll; see findings-and-fixes.md.
- **WSP-2 — Medium:** safety inspection helpers have no public tool (stage 6).
