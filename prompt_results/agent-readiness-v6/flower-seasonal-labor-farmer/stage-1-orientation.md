# 98 Stage 1 — Orientation

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `get_hire_market` (`registry/labor.ts:904+`), `get_org_chart`, `get_worker_exposure`, `get_worker_performance`, `get_action_capacity`, `get_observation` — registered once in `TOOL_REGISTRY` |
| Reachable | Pass | Phase/domain filtered in `availableToolsForState` (`registry.ts:745-764`); delegation tools appear after first hire (lat `scheduler.md` Supervisor hierarchy) |
| Executed | Pass | `get_hire_market` projects the seeded pool (count, skill, reliability, wage ask) from `hireMarketPoolSize`/`hireMarketCandidate` (`labour-management.ts:619-653,717+`) without mutation |
| Effective | Partial | Market depth/asks are season-phase derived, but `seasonalCrewDemand` (the demand readout) has **no production caller** (SL-13) — the agent sees supply, not crew demand |
| Observable | Pass | Worker performance view publishes score/morale/resignation (`worker-performance.ts:349-354`); capacity view publishes crew slots from `capacityResourcesForState` (1 + employed) |
| Settled/durable | n/a (reads) | — |
| Repeatable | Pass | Reads are pure projections |

Trace: registry → dispatcher → `laborToolEntries`/`laborPerformanceToolEntries`/`workforceToolEntries` handlers → `labour-management.ts`/`worker-performance.ts` pure helpers → observation. No flower-specific orientation field exists (no "cutter shortfall vs bloom window" readout); the generic `crewHint`→`hire_worker` exists for labour-less farms (lat `machinery-labor.md` Labor).
