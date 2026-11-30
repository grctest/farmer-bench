# Stage 2 — Certification — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class |
|---|---|---|---|---|---|
| `hire_worker certifications=...`, `train_worker certification=...`, `manage_workforce action=certify` | `tools/registry/labor.ts`, `tools/registry/workforce.ts`, M/A/E | `engine/workforce.ts#attemptCertification`, `engine/certifications.ts` | `engine/workforce.ts` seeded exam outcomes | `UNKNOWN_WORKER`/`SKILL_TOO_LOW`/`SPECIALTY_REQUIRED` with enabling tools at `:234-255` | source-verified |
| task gates | `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | `engine/task-assignments.ts#cdlGateForHaul` | spray/WPS/CDL gates at dispatch | `repair_machine`/`manage_workforce` enabling tools | source-verified |

## Complete trace

Allowed cert IDs, seeded exams, cost/skill gates, duplicate-credential handling and enforcement at spray/haul/equipment/task activation are source-supported. No stage-2 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
