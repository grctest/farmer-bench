# Stage 1 - Orientation

Goal: read worker ids, roles, skills, certifications, spend limits, duties, quality, reliability and review discipline without hidden-state lookups.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Registration / handler | Engine truth | Class |
|---|---|---|---|---|
| Hiring market | `get_hire_market` | `src/farmbench/tools/registry/labor.ts#laborToolEntries`; engine `src/farmbench/engine/labour-management.ts#hireMarketCandidate`, `#hireMarketPoolSize`, `#hireSurgeMultiplier` | seeded candidate pool tightened in crunch windows | source-verified |
| Worker performance read | `get_worker_performance` | `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` order 49.54, phase `*`, `readOnly: true` (`:108-151`) | `workerPerformanceReport` (`src/farmbench/engine/worker-performance.ts:368-403`) returns rolling score/tier, morale band, resignation risk, tasks, coaching, warnings, rework, incidents, reliability | source-verified |
| Roster gaps | `manage_workforce action=gaps` | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` order 98.1 (`:33-290`), gaps branch `:183-200` | `standingDutiesFor` + `standingDutyAlerts` | source-verified |
| Readiness view | observation `readiness` | `src/farmbench/engine/observe.ts#buildObservation` | per-hand role, skill, fatigue, certifications; per-herd care-due reasons | source-verified |
| Specialty visible | `manage_workforce action=status` | `workforce.ts:235-261` | seam specialty, published min skill, skill, cert attempts | source-verified |
| Spend limit visible | same | `workforce.ts:243-259` (seam fields via upsert) | `WorkerSeamState.spendLimitCents` | source-verified |
| Duties visible | gaps | `workforce.ts:189-198` | duty id/task/assignees/interval/last done, completion count, overdue ids | source-verified |
| Quality vs reliability vs review | read | `worker-performance.ts:368-403` and `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor` | three separate numbers (performance, reliability, delegation quality), never collapsed | source-verified |
| Next enabling tool | read | `standingDutyAlerts` (`workforce.ts:824-847`), `get_worker_performance` `enablingTool: verify_task` when failed reviews exist (`labor-performance.ts:146`) | alerts name `manage_workforce` / `verify_task` | source-verified |

## Trace

`availableToolsForState` -> `get_hire_market`/`get_worker_performance`/`manage_workforce` -> engine helpers -> persisted `state.labour.workers` and `state.workerSeams` -> observation `readiness`. Every read is phase `*` or `M/A/E` non-mutating; no hidden-state lookup is required to see specialty, spend limit, duties or scores.

## Verdict

Functional (source-verified).
