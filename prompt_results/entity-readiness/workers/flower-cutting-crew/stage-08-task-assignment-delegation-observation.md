# Stage 8 — Task assignment, delegation and observation

**Status: Partially functional** (source-verified only).

The crew is observable (specialty, noShowProb, hours, qualifying ops), but the
crew-specific task kind `flower_cut` cannot be assigned, and the observation
does not surface flower-cut postings hours or the enabling gate.

## Evidence matrix

| Requirement | Symbol | Current behaviour | Evidence |
|---|---|---|---|
| Task kind vocabulary | `src/farmbench/engine/state/foundation-seams.ts#TASK_KINDS` | No `flower_cut` (only night_check, lambing_watch, … milking). | source-verified |
| Task kind specs | `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` | Type widened `& { flower_cut?: ChoreSpec }` but no entry; `isTaskKind` rejects `flower_cut`. | source-verified |
| Specialty task requirement | `SPECIALTY_TASK_REQUIREMENTS` | Contains `flower_cut: 'flower_cutter'` — dead for the same reason. | source-verified |
| Standing duty | `setStandingDuty` (`manage_workforce` action `roster`) | Care-task gate `isCareTask`; `flower_cut` not a care task | source-verified |
| Owner authority | `delegation.ts#ORG_OWNER_ID = 'W-owner'` | used across org/roster | source-verified |
| Delegation | `delegateWorkOrder` | binds a preferred operator to the queued order | source-verified |
| Observation crew view | `src/farmbench/engine/observe-views.ts` (crewReadiness) | `specialty`, `noShowProb`, `qualifiedOperations`, `ppeStocked`, `hoursUsedToday`, `shiftHours` | source-verified |
| Cut posting visible | `buildObservation` | No `flowerCutLabour` / postings field | source-verified |

## Trace

- `buildObservation` publishes `readiness.crew` from `crewReadiness`: the agent
  can see a worker's specialty, availability, no-show probability, injury,
  hours used today, and the `qualifiedOperations` list — the same list produced
  by `operatorQualifiedForOperation` over `WORK_ORDER_OPERATIONS`.
- Because `harvest` requires `machine_operator` and there is no `cut_flowers`
  operation, a `flower_cutter`'s `qualifiedOperations` is empty of cut work.
  The agent cannot discover "this worker is a qualified flower cutter" from
  the qualified-operations list.
- `assign_task` with kind `flower_cut` is rejected by `isTaskKind`, so the
  intended specialised flower-cut chore is unreachable (FCC-05, Medium).

## Fix (exact)

- Add `'flower_cut'` to `src/farmbench/engine/state/foundation-seams.ts#TASK_KINDS`
  and a matching `flower_cut` entry to
  `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` (e.g. label
  `Cut-flower harvesting`, `baseHours: 2`, `minSkill: 0.6`, `critical: false`).
- Add a `flowerCutLabour` summary (hours/pay/postings) to `buildObservation` /
  `flowerEnterpriseObservation` so the crew's work is visible.

## Regression scenarios

- **Positive:** after adding the kind, `assign_task({ kind: 'flower_cut', ... })`
  binds a `flower_cutter`, records hours, and the observation shows the posting.
- **Negative:** assigning `flower_cut` to a non-`flower_cutter` is refused with a
  specialty code and no hours are booked.
