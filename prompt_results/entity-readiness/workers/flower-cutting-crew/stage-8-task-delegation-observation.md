# Stage 8 - Task assignment, delegation and observation

Question: do `TASK_KIND_SPECS`, `setStandingDuty`, delegation/`ORG_OWNER_ID` and `buildObservation` make the cutting assignment, its hours, prerequisites and next enabling tool visible and manageable?

## Verdict

Partially functional. Delegation authority exists, and the flower enterprise margin is observable. But the flower-cut chore kind is not a legal `TaskKind`, so `assign_task` cannot dispatch it, and no standing duty exists for cutting.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Flower chore spec | `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS.flower_cut` (164-169): 4 h, minSkill 0.6 | source-verified | Defined |
| Flower chore is a legal kind | `src/farmbench/engine/state/foundation-seams.ts#TASK_KINDS` (79-97) has no `flower_cut`; `task-assignments.ts#isTaskKind` (352-354) rejects it | source-verified | **Fail - FCC-05** |
| Specialty requirement entry | `task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS.flower_cut` (455-457) | source-verified | Unreachable |
| Standing duty | `workforce.ts#setStandingDuty` gated by `care.ts#isCareTask`; `CARE_TASKS` has no flower cut | source-verified | **Fail - FCC-05** |
| Delegation authority | `src/farmbench/engine/delegation.ts#ORG_OWNER_ID` and delegate/verify tools | source-verified | Pass (generic) |
| Market work-order delegation | `delegate_work_order` accepts queued orders; flower harvest is a normal order | source-verified | Pass (generic) |
| Observation of flower enterprise | `flower-enterprise.ts#flowerEnterpriseObservation` (margin, cull share, enabling tools) published through the observation tail | source-verified | Pass |
| Observation of cut labour postings | `flower-enterprise.ts:802` reads `flowerCutLabour` postings for the budget view | source-visible through the enterprise status tool | Partial |
| Next enabling tool for a cut | Harvest `QUEUED` names `activate_work_order`/`manage_harvest`; no alert names the cutter specialty | source-verified | Partial |

## Trace

`assign_task` validates its kind through `isTaskKind`, which reads the closed `TASK_KINDS` tuple. `flower_cut` is declared only as an extra key on `TASK_KIND_SPECS` and the specialty maps, so it can never be dispatched, and `setStandingDuty` only accepts care tasks. The crew is therefore managed indirectly through the harvest work order and the custom-crew booking. Observation does publish the flower enterprise margin and the cut-labour postings in the enterprise budget, and queued harvests name their activation tools, but no readout names the `flower_cutter` specialty or its skill floor as the next step.

## Findings

- **FCC-05 (Low)** - `flower_cut` keys are unreachable in both the care-task and task-kind maps.

See [findings-and-fixes.md](./findings-and-fixes.md).
