# Stage 2 — Org design (v4)

## Intended behavior

`lat.md/scheduler.md#Supervisor hierarchy` and `prompts/05-large-crew-multi-foreman-farmer.md` §3.2 require `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`, span limits, cycle/unknown-manager/non-foreman/over-span validation, and a discoverable route to making a worker a foreman.

## Current state

**Works.** `promote_worker` is registered and `foreman` appears in `hire_worker` descriptions and `validRoles` (CF-2 fixed). `assign_report` builds the tree with OWNER/FOREMAN span limits and cycle/manager validation in `src/farmbench/engine/delegation.ts#orgChart/#assertOrgHierarchy` plus state invariants (`src/farmbench/engine/state/invariants.ts`). `get_delegation_status` is registered once in `src/farmbench/tools/registry/delegation.ts` with split payload fields and a duplicate-registration filter in `src/farmbench/tools/registry.ts` (CF-8 fixed). Both status tools derive supervisors from `delegationView` (`delegation.ts`), preserving the docs' claim.

**Broken/missing.** NEW-V3-1 is resolved as documentation: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:80` now says `base.crew` is "a fallback for callers with no state, never a phantom-slot floor", and computes `crew: 1 + employed` accordingly. No org-tree defect remains in current source.

## Fix

None; preserve the org-validation and duplicate-registration regressions.

## Verdict

Org design is fully wired and its capacity semantics are now honestly documented.
