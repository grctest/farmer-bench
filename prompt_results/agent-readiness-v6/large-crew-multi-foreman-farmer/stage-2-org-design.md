# Stage 2 — Org design — large-crew farmer

**Verdict: Fully functional. Evidence: source-verified.**

The agent builds two or more foreman-led teams within span-of-control limits and verifies the hierarchy through consistent status tools.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `hire_worker role:foreman`, `promote_worker`, `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue` | `tools/registry/delegation.ts#delegationToolEntries` + labor/workforce | source-verified |
| Engine | `engine/delegation.ts#orgChart`, `#assignReport`, `#assertOrgHierarchy`, `#delegationView` | one registration per tool | source-verified |
| Spans | `#OWNER_SPAN_OF_CONTROL`, `#FOREMAN_SPAN_OF_CONTROL` | `:33,36` | source-verified |
| Allowlist | `#FOREMAN_TASK_ALLOWLIST` | `:428` | source-verified |
| Disclosure | `engine/observe-views.ts:2653` `spanLimit`, `:2764` `foremanAllowlist` | now projected in status | source-verified (CRE-03 resolved) |

## Trace

- **Exposed / reachable:** org/delegation tools registered and gated on employed workers.
- **Executed / effective:** `assertOrgHierarchy` rejects cycles, unknown managers, non-foreman supervisors and over-span assignments.
- **Observable / recoverable:** `get_org_chart` and `get_delegation_status` derive the same hierarchy; span limits and allowlist now visible (CRE-03 fixed).
- **Settled / durable:** hierarchy persists across Night; invariants hold.
- **Repeatable:** team restructure works; guard paths fail safely.

## What works
Both stale discovery gaps are fixed: span limits and foreman allowlist are now in observation views.

## What is broken or missing
No active finding at this stage.

## How to fix
None required.
