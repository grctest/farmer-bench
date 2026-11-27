# Stage 1 — Orientation (farm-security farmer)

## Stage verdict

**Partially functional.** `get_security_status`, `get_observation`, `get_automation_status` and `get_power_status` exist and return real data, but coverage gaps, power needs, patrol recency and camera condition are not projected into observation.

## Scope

Pre-theft-night visibility of installed controls, open alarms, patrol recency, deterrence, power needs, coverage gaps and next enabling tools.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `get_security_status` operations/`*` in `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries:107`; `get_automation_status`/`get_power_status` in `src/farmbench/tools/registry/operations.ts#operationsToolEntries` | source-verified |
| Provider schema / aliases | Read-only tools with closed schemas from `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `get_security_status` returns `{controls, alarms, openAlarms, theftDeterrenceFactor}` | source-verified |
| Engine mutation | None (read-only) | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/power-system.ts#advancePowerNight`; theft at `src/farmbench/engine/finance/transfers-night.ts#theftNight` | source-verified |
| Persisted state / invariants | `SecurityState` on `extendedSystems.security`; `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState` via `assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/observe-views.ts:1777` merges only `securityAlerts`; no coverage/power/patrol view | source-verified |
| Ledger / NAV / scoring | No posting; `src/farmbench/engine/scoring.ts#scoreFarmRun` has no security capital bucket beyond generic equipment | source-verified |

## Positive path

The agent can read installed controls, open alarm count and current deterrence factor from `get_security_status`, plus automation/power state from the operations tools, before a theft night.

## Negative / guard path

`SECURITY_CONTROLS` coverage, `powerRequired`, `persistenceDays` and `PATROL_COST_CENTS` are not in the status payload; `securityAlerts` only lists uninvestigated alarms. A text-only agent cannot see patrol decay days or whether a powered control is currently unpowered.

## Citations

`src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`, `src/farmbench/engine/farm-security.ts#securityAlerts`, `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/power-system.ts#powerAvailable`, `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- FS-79-2 — Medium — extend `get_security_status` with per-control coverage/power/daysRemaining and `patrolDaysRemaining`, and add a security observation view.
