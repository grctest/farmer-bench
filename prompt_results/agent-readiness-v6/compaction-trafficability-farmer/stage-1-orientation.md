# Stage 1 -- Orientation

Read trafficability, reason, texture, WFPS, compaction, tile/outlet condition and local
weather.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `get_field_status`, `get_drainage_risk`, `get_field_microclimate` in `observabilityToolEntries` |
| Reachable | pass | `*` read tools |
| Executed | pass | reads persisted soil/drainage/weather |
| Effective | pass | `soilTrafficabilityReason` (`soil.ts:464`) drives the readout |
| Observable/recoverable | pass | reason string (`frozen`/`saturated`/`trafficable`) |
| Settled/durable | n/a | read-only |
| Repeatable/economical | n/a | read-only |

## Trace

- Tool/action: `get_field_status`, `get_drainage_risk`, `get_field_microclimate`.
- Handler: `observabilityToolEntries` (`src/farmbench/tools/registry/observability.ts:601`,
  `:2470`).
- Engine reads: `soilTrafficabilityReason` (`soil.ts:464`),
  `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185`).
- Persisted state: `field.trafficable` (written by agronomy), `field.soil`, `field.drainage`.
- Observation/alert: `fieldDecisionProjection`/`noticeEnablingTool`.
- Source symbol: `src/farmbench/engine/soil.ts#soilTrafficabilityReason`,
  `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- Evidence class: **source-verified**.

## Note

The observation shows the persisted `field.trafficable` (`observability.ts:550`, `:2472`),
which the agronomy Night pass rewrites from live soil (`agronomy.ts:1506`). The scheduler uses
the same cached value; `plant_field` additionally re-checks raw soil (see stage 2).
