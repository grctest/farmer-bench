# Stage 1 - Orientation

Can the agent see covered acres, climate/humidity, sticky counts, disease factor,
transplant alerts, line capacity and the next enabling tool?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - `get_protected_structure_status` | published from the protected-cultivation module (`protectedCoverAcres`, `PROTECTED_STRUCTURES`); no placeholder entry | source-verified | pass |
| Exposed - `manage_greenhouse status` | single entry in `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` (domain `field_work`, phase `M/A/E`) | source-verified | pass |
| Exposed - `get_field_status` | field readout via `observe-views.ts` protected-field view | source-verified | pass |
| Exposed - `get_postharvest_status` | postharvest lines and processed-kg capacity published from `src/farmbench/engine/postharvest.ts` | source-verified | pass |
| Exposed - `get_observation` | greenhouse alerts (`humidity`, `fault`, `pest`, `scout due`) and apiary-style structured rows from `greenhouseAlerts` (`greenhouse-climate.ts`) | source-verified | pass |
| Reachable | status actions are read-only with no opening-state prerequisite; they default to empty lists | source-verified | pass |
| Executed | `status` reads `protectedCoverAcres(field)`, mode, setpoint, humidity, target, degree hours, sticky count, releases, fault, `diseaseFactor` (`greenhouseDiseaseFactorForDay`), `nextTool`, transplant batches, alerts and `transplantAlerts` | source-verified | pass |
| Effective | values are persisted field/`extendedSystems` state, not caller inputs | source-verified | pass |
| Observable / recoverable | `nextTool` names `service` for an active fault, `beneficials` at the sticky threshold, otherwise `climate`; alerts carry enabling tools | source-verified | pass |
| Settled / durable | read-only; JSON snapshot of `extendedSystems` preserves the fields | source-verified | pass |

## Trace

- Public tools: `get_protected_structure_status`, `get_field_status`,
  `get_postharvest_status`, `get_observation`, `manage_greenhouse action=status`.
- Registration: `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`;
  `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) filtered by
  `availableToolsForState`.
- Handler: `greenhouseToolEntries[...].invoke` `status` branch.
- Engine reads: `greenhouseFor`, `protectedCoverAcres`,
  `greenhouseDiseaseFactorForDay`, `transplantAlerts`, `greenhouseAlerts`.
- Persisted state: `FieldState.greenhouseClimate`,
  `extendedSystems.protectedStructures`, `extendedSystems.transplants`.
- Observation: `GreenhouseAlert` rows and `buildObservation`
  (`src/farmbench/engine/observe.ts`).

## Gaps

- No protected-cultivation margin or capital-repayment view (GRH-01); the agent can
  see structure state but not whether the enterprise pays back.
