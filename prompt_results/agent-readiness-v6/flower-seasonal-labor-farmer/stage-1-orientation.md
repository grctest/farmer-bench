# Stage 1 — Orientation

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `get_hire_market`, `get_org_chart`, `get_worker_exposure`, `get_worker_performance`, `get_action_capacity`, `get_observation`; can the agent see candidate depth, wage asks, crew, skill, exposure and the next enabling tool before the bloom peak?

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | hire/org/performance/capacity reads are registered tool entries (`src/farmbench/tools/registry/labor.ts#laborToolEntries`, `workforceToolEntries`, `laborPerformanceToolEntries`) | source-verified |
| Reachable | Yes | provider-visible via `TOOL_REGISTRY` → `availableToolsForState` | source-visible |
| Executed | Yes | market pool sized by `hireMarketPoolSize` (`src/farmbench/engine/labour-management.ts:619`) | source-visible |
| Effective | Yes | capacity from `capacityResourcesForState` (`lat.md/scheduler.md`) | source-visible |
| Observable/recoverable | Yes | `get_action_capacity` reports the same slots dispatch uses | source-visible |
| Settled/durable | n/a (read) | read-only | source-visible |
| Repeatable/economical | Yes | pure read | source-visible |

## Stage trace

- Tool/schema: hire market, org chart, worker exposure/performance, action capacity, observation.
- Registration/availability: `laborToolEntries`, `workforceToolEntries`, `laborPerformanceToolEntries`.
- Handler: labour-management/worker-performance read paths.
- Engine mutation: none.
- Scheduler/Night: capacity derivation shared with `createSchedulerSystem`.
- Persisted state/invariants: workers, payroll, standing duties (`assertStandingDutiesState`, `src/farmbench/engine/state/invariants-extra.ts:1501`).
- Observation/alert: `crewPayRampProjection` (`src/farmbench/engine/observe-alerts.ts:3188`).
- Ledger/NAV: n/a.

## Notes

The agent can orient on the crew and candidate pool before peak. There is no flower-specific view, but the persona's staffing decisions are generic labour decisions, so the read surface is adequate.

**Result: functional.**
