# Stage 1 -- Orientation

Read surface: field status, soil status/report, replant advice.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_field_status`, `get_soil_status`/`get_soil_report`, `get_replant_advice` in `observabilityToolEntries` (`src/farmbench/tools/registry/observability.ts`) |
| Reachable | pass | `*` read tools |
| Executed | pass | handlers read persisted `field.soil`, stand state |
| Effective | pass | reads persisted texture, WFPS, trafficability, prior stand |
| Observable/recoverable | pass | blocked fields name the enabling operation via `noticeEnablingTool` / `fieldDecisionProjection` |
| Settled/durable | n/a | read-only |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/action: `get_field_status`, `get_soil_status`, `get_replant_advice`, `get_seed_population_guide`.
- Handler: `observabilityToolEntries`, `w3ReadToolEntries`.
- Engine reads: `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:464`),
  `buildObservation` (`src/farmbench/engine/observe.ts`),
  `fieldDecisionProjection`/`noticeEnablingTool` (`src/farmbench/engine/observe-alerts.ts`).
- Persisted state: `state.fields[].soil`, stand records.
- Source symbol: `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`,
  `#noticeEnablingTool`.
- Evidence class: **source-verified**.
