# Stage 1 — Orientation (flower seasonal-labor)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `get_hire_market`, `get_org_chart`, `get_worker_exposure`, `get_worker_performance`, `get_action_capacity`, `get_observation`: can the agent see candidate depth, wage asks, current crew, skill, exposure, and the next enabling tool before the bloom peak?

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor.ts#laborToolEntries:307` (`get_hire_market`); `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` (`get_org_chart`); `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries:19` (`get_worker_performance`); `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:2536` | source-verified | Read tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `worker_id`/`action` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Read path. |
| Handler | `src/farmbench/engine/labour-management.ts#seasonalCrewDemand:105`, `#isPeakHirePhase:609`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Hire market and opportunity reads. |
| Engine mutation | none (read-only) | source-verified | — |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Crew state advances nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState:1426`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Duty/worker bounds. |
| Observation | `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection:2194`, `#domainObservationAlerts:1717` | source-verified | Pay/ramp alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | No crew-cut NAV line. |
| Capacity | `src/farmbench/engine/workforce.ts#reserveHoursForState:851` | source-verified | Action capacity available generically. |

## Positive path

Labor orientation is live: `get_hire_market:307` publishes candidate depth/wage asks, `get_org_chart` and `get_worker_performance:19` show crew and skill, `seasonalCrewDemand:105` and `isPeakHirePhase:609` signal the peak, `reserveHoursForState:851` shows capacity, and `crewPayRampProjection:2194` publishes pay/ramp alerts.

## Negative / guard path

There is no flower-cut capacity to see: no cut action in the registry (`TOOL_REGISTRY:578`) or fallback keys (`TOOL_ARG_KEYS_BY_NAME:226`), no florist delivery-window observation tied to a crew, and no per-stem rate in `get_action_capacity`. The agent can orient on people but not on the cutting peak this persona depends on.

## Findings

- **FL-01 (Critical):** no flower cutting task — see [findings-and-fixes.md](findings-and-fixes.md).
- **FL-06 (Medium):** no flower-specific capacity/delivery line in observation.
