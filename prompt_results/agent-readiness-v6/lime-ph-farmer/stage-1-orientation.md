# Stage 1 -- Orientation

Read pH, soil class, nutrient pools, lime status/history and sufficiency.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_field_status`, `get_soil_report`/`get_soil_status`, `get_nutrient_status` in `observabilityToolEntries` (`src/farmbench/tools/registry/observability.ts`) |
| Reachable | pass | `*` read tools |
| Executed | pass | reads persisted `field.soil`, `field.lime`, soil tests |
| Effective | pass | stale-lime readout derives from persisted lime record (`observe.ts:1103`-`:1114`) |
| Observable/recoverable | pass | `limeStaleStatus` reason/disclosure surfaced |
| Settled/durable | n/a | read-only |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/action: `get_field_status`, `get_soil_status`, `get_soil_report`, `get_nutrient_status`.
- Handler: `observabilityToolEntries`.
- Engine reads: `limeStaleStatus` (`src/farmbench/engine/soil-grading.ts:443`),
  `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:464`).
- Persisted state: `state.fields[].soil.ph`, `state.fields[].lime`, `state.fields[].soilTests`.
- Observation/alert: `fieldDecisionProjection`/`noticeEnablingTool`
  (`src/farmbench/engine/observe-alerts.ts`).
- Source symbol: `src/farmbench/engine/soil-grading.ts#limeStaleStatus`,
  `src/farmbench/engine/soil.ts#phQualityFactor`.
- Evidence class: **source-verified**.
