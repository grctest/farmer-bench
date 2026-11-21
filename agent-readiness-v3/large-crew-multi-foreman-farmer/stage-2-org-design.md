# Stage 2 — Org design

Intended behavior: the agent builds a two-or-more-foreman hierarchy within span-of-control limits, and every read tool reports the same owner-led tree. The docs specify `orgChart`, `OWNER_SPAN_OF_CONTROL`, `FOREMAN_SPAN_OF_CONTROL`, `assertOrgHierarchy`, `assignReport`, and that `get_delegation_status` and `get_task_queue` share `delegationView` (`lat.md/scheduler.md#Supervisor hierarchy`, `lat.md/machinery-labor.md#Worker performance and coaching`).

## What works now

- **Foremen are now reachable and discoverable.** CF-2 is fully fixed: `promote_worker` is registered at `src/farmbench/tools/registry/labor.ts:384-439` (sets `worker.role = 'foreman'`, returns `canSupervise: true` and `enablingTool: 'assign_report'`), and `hire_worker` accepts `role: 'foreman'` (`:79,87-100`). `canSupervise` still gates on `worker.role === 'foreman'` (`src/farmbench/engine/delegation.ts:46-54`). **Seed-1 probe:** `promote_worker(W-2)` returned OK and `assign_report(W-3 → W-2)` returned OK.
- **Hierarchy validation is complete and live.** `assertOrgHierarchy` (`src/farmbench/engine/delegation.ts:125-153`) rejects self-management, unknown managers, non-foreman supervisors, over-span (`:135-140`) and cycles (`:142-152`); it is called on every `assignReport` (`:177-181`) and from the state invariants (`src/farmbench/engine/state/invariants.ts:110`). Spans are `OWNER_SPAN_OF_CONTROL = 10` and `FOREMAN_SPAN_OF_CONTROL = 5` (`:27-30`); `managerFor` heals a stale manager id to the owner (`:58-65`).
- **All four read tools are exposed and consistent.** `get_org_chart` (`src/farmbench/tools/registry/delegation.ts:87-102`) uses `orgChart`; `get_task_queue` (`:103-129`) and `get_delegation_status` (`:293-339`) both derive supervisors via `delegationView` (`src/farmbench/engine/delegation.ts:110-122`). This is exactly the docs' claim. **Seed-1 probe:** built tree `owner → [W-1 foreman, W-2 foreman → W-3]`; both status tools reported `supervisors: ["W-owner","W-2"]`.
- **CF-8 is fixed.** `get_delegation_status` now lives in `delegationToolEntries` (`delegation.ts:293-339`) with split fields `runnerDelegationRecords`, `orgSupervisors`, `lifecycleTasks` (`:317-334`), and `registry.ts:180-182` explicitly filters the old `advancedSystemsToolEntries` copy so the tool is registered exactly once. The probe confirmed the renamed payload.
- **Hire-first gating is documented.** `assign_report`, `get_org_chart`, `get_task_queue` and `promote_worker` descriptions now say delegation tools appear only after the first hire (`delegation.ts:36,95,111`; `labor.ts:392`), closing v2's NEW-3.

## What is broken or missing now

- No functional defect remains in this stage. Two residual observations:
  - `get_delegation_status` still declares `domain: 'delegation'` (`delegation.ts:297`) rather than `labor`; it is registered alongside labor tools, so this is a cosmetic domain label, not a reachability problem (it is `phase: '*'`, `readOnly: true`).
  - The state-gated write tools (`assign_report`, `verify_task`, `assign_task`, etc.) are listed in `EMPLOYED_GATED_TOOLS` (`src/farmbench/runner/dispatcher.ts:143-152`) and correctly return `NO_CREW` with `enablingTool: 'hire_worker'` before the first hire.

## Exact fixes

- Optional cohesion cleanup: change `get_delegation_status.domain` to `'labor'` in `delegation.ts:297` and drop the now-unnecessary `advancedSystemsToolEntries` filter in `registry.ts:180-182` only if the duplicate entry is removed there too. No behavioral fix required.
- Preserve `assertOrgHierarchy`, `managerFor` healing and the shared `delegationView` — these are the load-bearing correctness pieces and are working.

**Stage verdict:** exposed, reachable, functional. A valid multi-foreman tree can be built and read through the public tool surface; cycles, unknown managers, non-foreman supervisors and over-span are rejected.
