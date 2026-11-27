# Stage 1 — Orientation (crew-development)

**Stage verdict:** Partially functional.

**Scope:** `get_hire_market`, `get_worker_performance`, `manage_workforce action=gaps`, observation readiness view; worker ids, roles, skills, certifications, spend limits, duties, quality, reliability and review discipline.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | source-verified | Reads provider-visible `*`/M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#fallbackInputSchema` | source-verified | Read-only. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Non-mutating. |
| Handler | `src/farmbench/tools/registry/labor.ts` (`get_hire_market`), `src/farmbench/tools/registry/labor-performance.ts` (`get_worker_performance`) | source-verified | State-derived reports. |
| Engine mutation | `src/farmbench/engine/worker-performance.ts#performanceScore`, `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor` | source-verified | Scores from seams. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Scores roll Nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Worker/duty state bounded. |
| Observation | `src/farmbench/engine/observe.ts#CrewReadinessObservation` (308–325) | source-verified | Publishes skill/cert/spend/morale/performance but not specialty/reliability. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` | source-verified | No mutation on read. |

## Positive path

`get_worker_performance` reports per-worker performance and farm-wide delegation quality, `manage_workforce action=gaps` publishes staffing gaps, and `CrewReadinessObservation` carries worker id/role/skill/certifications/spend limit/qualified operations/manager/morale/performance.

## Negative / guard path

`CrewReadinessObservation` (observe.ts:308–325) omits `specialty` and `reliabilityScore`, so the two scores the agent is expected to manage are not in the observation readiness view and require explicit reads.

## Findings

- CD-04 (Low): specialty/reliability absent from observation — [findings-and-fixes.md](findings-and-fixes.md).
