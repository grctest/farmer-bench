# Stage 1: orientation (hands-off delegator, v6 re-run)

**Verdict:** Functional (source-only). Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `get_action_capacity`, `get_observation` | `tools/registry/delegation.ts`, `labor-performance.ts`, `observability.ts` | read-only | source-verified |
| Reachable | write-side delegation tools | `availableToolsForState` (`tools/registry.ts`), first-hire gate | M/A/E | source-verified |
| Observable | hierarchy/review backlog/spend authority | `orgChart` (`engine/delegation.ts`), `workerPerformanceReport`, `buildObservation` | `assertOrgHierarchy` | source-verified |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → the six reads expose supervisors, direct reports, task status, review backlog, quality/reliability, spend authority and owner capacity. `orgChart` derives from persisted hierarchy, so reads do not imply a hierarchy the state lacks, and write-side tools unlock only after a real hire. `noticeEnablingTool` and `buildObservation` carry actionable alerts. `get_delegation_status` is registered exactly once (`delegation.ts:330`); the shadow filter at `registry.ts:200` (D-03) is vestigial, not a second entry.

Finding link: [D-03](../findings-and-fixes.md#d-03--vestigial-shadow-filter-for-get_delegation_status).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) D-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/facade.ts`. Historical stage analysis above is retained; no runtime probe was run.
