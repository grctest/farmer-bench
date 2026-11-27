# Stage 1 — Orientation (preventive herd-health farmer)

**Stage verdict: Fully functional (technical).** Health status, herd status and observation are registered, provider-visible and carry livestock prerequisites. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_herd_health_status` | read | `herdHealthToolEntries` `src/farmbench/tools/registry/herd-health.ts`, order 94.3 | `herdHealthAlerts` `src/farmbench/engine/herd-health-programme.ts:443` | — | due/overdue tasks, fridge | source-verified |
| `get_herd_status` | read, paged 25 | `foundationToolEntries` | herd/disease/quarantine state | Night herd passes | care-due reasons | source-verified |
| `get_observation` | read, paged | `observeToolEntries` order 0 | `buildObservation` `src/farmbench/engine/observe.ts:2280` | — | v6 observation views | source-verified |

## Complete trace

`LIVESTOCK_ONLY_TOOLS` in `availableToolsForState` (`src/farmbench/tools/registry.ts:701-732`) gates `get_herd_health_status`/`schedule_health_programme`/`run_herd_diagnostic` on `hasDomain(state,'livestock')`, so an opening state without a herd does not advertise them. Once a herd exists, all three are reachable. `TOOL_BY_NAME` throws on duplicate names, so there is no shadow registration.

## Findings raised in this stage

- None.
