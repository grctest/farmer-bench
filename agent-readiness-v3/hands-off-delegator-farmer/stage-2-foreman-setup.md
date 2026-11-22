# Stage 2 — Foreman setup: reaching a manager the policy can bind

**Agent goal:** create exactly one trusted foreman, place the small crew beneath them, and read the hierarchy back — without hiring depth or building a large org.

**Intent:** `lat.md/scheduler.md#Supervisor hierarchy` says the farm starts owner-only, a foreman tree is built by hiring, `orgChart` reads standing reports from the worker seam, and `assertOrgHierarchy` rejects cycles, unknown managers, non-foreman supervisors and over-span (`lat.md/scheduler.md:51-55`). `lat.md/machinery-labor.md#Worker performance and coaching` says a foreman can now be reached with `promote_worker` or the expanded `hire_worker` role list (`lat.md/machinery-labor.md:53`), and `lat.md/tool-catalog.md#Machinery and labor` lists the delegation tool group (`lat.md/tool-catalog.md:31-35`).

## What works now (verified)

- **Both creation paths are live.** `hire_worker` accepts `role: 'foreman'` (`validRoles` includes it; description says "foremen supervise hands and may review delegated work") at `src/farmbench/tools/registry/labor.ts:71-99`. `promote_worker` writes `worker.role = 'foreman'` on an already-employed hand and returns `canSupervise` plus `enablingTool: 'assign_report'` (`labor.ts:384-430`). `canSupervise` requires `worker.role === 'foreman'` or the owner (`src/farmbench/engine/delegation.ts#canSupervise:46-54`).
- **The hierarchy is real and bounded.** `assign_report` rejects `UNKNOWN_WORKER`, `INVALID_REPORT`, `MANAGER_NOT_FOREMAN`, `SPAN_EXCEEDED` and `HIERARCHY_INVALID` (`delegation.ts#assignReport:156-183`); spans are owner 10 / foreman 5 (`:27-30`), and `assertOrgHierarchy` walks manager chains for cycles (`:125-153`). Seed-1 probe: `hire_worker(role=foreman, W-1)`, `hire_worker(W-2)`, `assign_report(W-2 → W-1)` all OK.
- **Read-back is consistent.** `get_org_chart` returned the exact owner → W-1 → W-2 tree; `get_delegation_status` returned `{"runnerDelegationRecords":[],"orgSupervisors":["W-owner","W-1"],"lifecycleTasks":[]}`. Both derive supervisors from `delegationView(state)` (`delegation.ts#delegationView:110-122`), so the two reads agree.
- **The v2 mislocation finding is fixed.** `get_delegation_status` now lives in `delegationToolEntries` with domain `delegation` (`src/farmbench/tools/registry/delegation.ts:293-329`) rather than `advanced-systems.ts`, and its payload uses the clear field names `runnerDelegationRecords`, `orgSupervisors` and `lifecycleTasks`. No duplicate registration exists.
- **State gating is intentional.** `delegate_work_order`, `assign_report` and `verify_task` are absent before the first hire and present afterwards, matching `lat.md/scheduler.md:53`.

## What is broken or missing now

- **Info — `promote_worker` on an existing foreman is a `VALIDATION_ERROR`.** Seed-1 probe after hiring with `role: 'foreman'`: `promote_worker(W-1)` → `VALIDATION_ERROR {"reason":"worker is already a foreman"}` (`labor.ts:409+`). This is idempotence by rejection rather than a no-op OK; harmless, but an agent that defensively promotes after a foreman-role hire will see a failure it did not expect.
- **Info — hire-first gating is not stated in the read tools.** `get_org_chart` / `get_task_queue` descriptions do not mention that the crew surface is hidden before the first hire, so a text-only introspection pass can conclude the strategy is unavailable.

No load-bearing defect was found in foreman setup. The smaller follow-on defects that touch this stage (the `set_autonomy_policy` enabling-tool mislabel and the missing observation readouts) are recorded in stages 3 and 1.

## How to fix

1. Make `promote_worker` idempotent: return `OK` with `canSupervise: true` when the worker is already a foreman.
2. Add the hire-first gating note to the `get_org_chart` / `get_task_queue` descriptions.
3. Keep `get_delegation_status` in `delegationToolEntries`; do not reintroduce an advanced-systems copy.
