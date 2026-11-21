# Stage 2 — Org design: building two or more foreman-led teams

**Agent goal:** promote hands to foremen, place workers under them, keep every manager within span of control, avoid cycles and non-foreman supervisors, and read the hierarchy back consistently.

**Intent:** `lat.md/scheduler.md#Supervisor hierarchy` is the full contract: the farm starts owner-only; `orgChart` reads standing reports from the worker seam; `OWNER_SPAN_OF_CONTROL` and `FOREMAN_SPAN_OF_CONTROL` bound each manager; `assertOrgHierarchy` rejects cycles, unknown managers, non-foreman supervisors and over-span; `assignReport` places a hand under a foreman; `get_delegation_status` and `get_task_queue` both derive supervisors from the same `delegationView` helper (`lat.md/scheduler.md:53-55`).

## What works now (verified)

- **Foreman creation is solved (v1 CF-2 FIXED).** `canSupervise` requires `worker.role === 'foreman'` or the owner (`src/farmbench/engine/delegation.ts:46-54`), but a `promote_worker` tool now writes that role (`src/farmbench/tools/registry/labor.ts:380-430`) and `hire_worker` accepts/describes `foreman` (`labor.ts:79-91`). Seed-1 probe: `promote_worker(W-3)` → OK, `canSupervise: true`, `enablingTool: 'assign_report'`.
- `assign_report`, `verify_task`, `get_org_chart`, `get_task_queue`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task` and `delegate_work_order` are registered once in `delegationToolEntries` with closed fallback schemas (`src/farmbench/tools/registry/delegation.ts`). They are state-gated: absent before the first hire, present afterwards. Seed-1 probe confirmed `assign_report`/`delegate_work_order`/`verify_task` were MISSING pre-hire and PRESENT post-hire — this is the documented "tools appear once an employed worker exists" rule (`lat.md/scheduler.md:53`), not a defect.
- Spans are real: owner 10, foreman 5 (`delegation.ts:27-30,68-71`). `assignReport` rejects `UNKNOWN_WORKER`, `INVALID_REPORT`, `MANAGER_NOT_FOREMAN`, `SPAN_EXCEEDED` and `HIERARCHY_INVALID` (`delegation.ts:156-183`); `assertOrgHierarchy` walks manager chains and throws on self-management, unknown managers, non-supervisors, over-span and cycles (`delegation.ts:125-153`). It is wired into the invariant hub (`src/farmbench/engine/state/invariants-extra.ts#assertDelegationState`).
- Firing a foreman heals reports to the owner because `managerFor` falls back to `ORG_OWNER_ID` when the stored manager is no longer an employed supervisor (`delegation.ts:58-64`).
- The org tree is a pure read of worker seams: `orgChart` lists the owner plus every employed hand with `managerId` and sorted `directReports` (`delegation.ts:88-107`). Seed-1 probe built a two-foreman tree (W-1, W-2 under owner; W-3 under W-1; W-4 under W-2) and `get_org_chart` returned exactly that.
- **Docs claim confirmed:** `get_task_queue` (`src/farmbench/tools/registry/delegation.ts`) and `get_delegation_status` (`src/farmbench/tools/registry/advanced-systems.ts:123`) both call `delegationView(state)` (`delegation.ts:110-122`), so supervisors are derived from one helper. The seed-1 probe returned `["W-owner","W-1","W-2"]` from both tools.

## What is broken or missing now

**CF-8 (Medium, still-open) — `get_delegation_status` is mislocated and mixes seams.** It is registered in `advancedSystemsToolEntries` with `domain: 'delegation'` (`src/farmbench/tools/registry/advanced-systems.ts:105-144`) rather than with the labor/delegation group named in `lat.md/tool-catalog.md#Machinery and labor`. Its payload combines `state.delegation.records` (runner delegation records, a different seam) with `delegationView`'s `supervisors` and `tasks` (`advanced-systems.ts:118-144`). Seed-1 probe returned `{"records":[],"supervisors":["W-owner","W-1","W-2"],"tasks":[]}`. Nothing fails functionally, but a crew-focused agent scanning the labor domain will not find it, and the two record types share one payload. **Fix:** move the entry into `delegationToolEntries` (domain `labor`) or add a labor-domain alias, and split the fields with clear names (`runnerDelegationRecords` vs `orgSupervisors`/`lifecycleTasks`).

**CF-7 (Medium, partial) — reads vanish during reflection.** The hierarchy is now in the per-round observation (`readiness.crew[].managerId`, `src/farmbench/engine/observe.ts:176,561`) and morale/performance are present (`:178,562`), so `get_org_chart` is not strictly required each round. But `availableToolsForSession` still filters reflection to `memory`/`end_day`/`reflect` only (`src/farmbench/runner/dispatcher.ts:388-397`), so a seed-1 probe calling `get_org_chart` and `get_task_queue` during reflection got `PHASE_NOT_ALLOWED` for both. The night-phase guard at `dispatcher.ts:821-845` does allow `get_*`/`readOnly` tools, but the reflection filter at `:392` overrides it. **Fix:** allow `tool.readOnly === true || tool.name.startsWith('get_')` in the reflection filter. Add a probe that reads the org chart between days.

**Info — reachable-but-hidden orchestration seam.** `delegationView` deliberately filters legacy one-day tickets (`task.status === undefined`) and slices the last 50 tasks (`delegation.ts:118-120`). A crew with a long backlog loses older lifecycle tasks from both status tools; the full history remains in `state.taskAssignments`.

## How to fix (summary)

1. Co-locate `get_delegation_status` with the labor/delegation tools and separate its two record seams in the payload. [CF-8]
2. Allow read-only `get_*` tools during reflection. [CF-7]
3. (Optional) expose a bounded "all tasks" read so a long review backlog is not truncated to 50.
