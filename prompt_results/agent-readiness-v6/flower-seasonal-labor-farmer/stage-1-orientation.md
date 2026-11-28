# Stage 1 — Orientation — flower seasonal-labor farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `get_hire_market`, `get_org_chart`, `get_worker_exposure`, `get_worker_performance`, `get_action_capacity`, `get_observation` | `tools/registry/labor.ts#laborToolEntries`, `tools/registry/workforce.ts#workforceToolEntries`, `tools/registry/observability.ts#observabilityToolEntries` | single registrations | source-verified |
| Reachable | candidate depth / wage asks | `engine/labour-management.ts#seasonalCrewDemand`, `#hireMarketPoolSize`, `#hireSurgeMultiplier` | hire market state live | source-verified |
| Observable | skill/exposure | `engine/worker-performance.ts#performanceScore`, `engine/observe-alerts.ts#crewPayRampProjection` | roster/skill/exposure visible | source-verified |

## Trace

- **Exposed / reachable:** the agent can see candidates, crew, skill, exposure and capacity before the bloom peak.
- **Executed:** dispatcher gating source-verified only.
- **Effective:** labor state is persisted and derived.
- **Observable:** no flower-cut-task readout.
- **Settled / repeatable:** n/a to a read stage.

## Gaps

- AUD-01 (High) stale premise; SL-04 (High) no flower cutting task.

## Verdict rationale

Generic labor orientation works; flower-cut-specific capacity disclosure is absent.
