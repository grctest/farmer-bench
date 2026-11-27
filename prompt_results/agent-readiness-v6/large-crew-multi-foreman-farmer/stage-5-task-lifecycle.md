# Stage 5 — Task lifecycle (large crew)

**Stage verdict:** Partially functional.

**Scope:** `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`; terminal-task review, bounded messages, re-scored instruction quality, autonomy thresholds and Night fail-closed through `advanceDelegationNight`.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | source-verified | Review/message tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Manager/terminal checks. |
| Handler | `src/farmbench/tools/registry/delegation.ts:195-295` | source-verified | Review and reinstruct actions. |
| Engine mutation | `src/farmbench/engine/delegation.ts#advanceDelegationNight` (232), `src/farmbench/engine/task-assignments.ts#gradeTaskWork` (522) | source-verified | Night fail-closed, work grading. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:549` | source-verified | Delegation night pass wired. |
| Persisted state / invariants | `src/farmbench/engine/delegation.ts#assertOrgHierarchy` | source-verified | Manager authority. |
| Observation | `src/farmbench/tools/registry/delegation.ts:225` | source-verified | Reinstruction re-scores quality. |
| Ledger / NAV / scoring | `src/farmbench/engine/worker-performance.ts#delegationQuality` (57), `src/farmbench/runner/conduct.ts#deriveConductProfile` (391) | source-verified | Quality feeds conduct once. |

## Positive path

Critical work with a high review threshold fails closed at Night and withholds pay; terminal tasks cannot be re-reviewed; messages stay bounded and instruction quality is re-scored on reinstruction.

## Negative / guard path

A failed critical task's ticket is terminal; current source has source-verified no path that releases withheld wages after a failed ticket, so withheld pay can remain stranded. No runtime claim is made.

## Findings

- None stage-unique source-verified beyond the withheld-pay disclosure above; see [findings-and-fixes.md](findings-and-fixes.md).
