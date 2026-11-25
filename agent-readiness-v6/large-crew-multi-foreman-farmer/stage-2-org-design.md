# Stage 2 — Org design (large crew)

**Stage verdict:** Partially functional.

**Scope:** Hire `role:foreman` or `promote_worker`, `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`; span-of-control limits, cycles, unknown managers, non-foreman supervisors, over-span rejection and consistent hierarchy reads.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/delegation.ts#delegationToolEntries`, `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | source-verified | Org/status tools registered (`get_delegation_status` filtered from the advanced-system group). |
| Provider schema / aliases | `src/farmbench/tools/registry.ts:184-186` | source-verified | Duplicate `get_delegation_status` excluded from advanced group. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Validates manager/worker ids. |
| Handler | `src/farmbench/engine/delegation.ts#assignReport` (156) | source-verified | Hierarchy mutation. |
| Engine mutation | `src/farmbench/engine/delegation.ts#orgChart` (88), `#delegationView` (110), `#assertOrgHierarchy` (125) | source-verified | Shared hierarchy derivation. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceDelegationNight`) | source-verified | Delegation night pass. |
| Persisted state / invariants | `src/farmbench/engine/delegation.ts#OWNER_SPAN_OF_CONTROL` (27), `#FOREMAN_SPAN_OF_CONTROL` (30), `#assertOrgHierarchy` | source-verified | Span/cycle checks. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Readiness includes role/skill/fatigue/certs. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | No org-structure posting. |

## Positive path

Foremen can be hired or promoted; `assignReport` enforces spans and cycles; `orgChart`, `get_delegation_status` and `get_task_queue` derive the same hierarchy.

## Negative / guard path

The shared `assertOrgHierarchy` rejects cycles and over-span assignments; only one `get_delegation_status` entry is registered after the advanced-system filter. No stage-unique source-verified defect.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
