# Stage 1 - Orientation

Goal: `get_field_status`, `get_drainage_risk`, `get_field_microclimate`; read trafficability, reason, texture, WFPS, compaction, tile/outlet condition and local weather; the observation and scheduler must use the same gate.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Handler / engine | Truth read | Class |
|---|---|---|---|---|
| Field status | `get_field_status` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` order 1.5, phase `*` | persisted `FieldState.trafficable` (`src/farmbench/engine/observe-views.ts:1826`, `:1957-1966`), compaction, soil | source-verified |
| Drainage risk | `get_drainage_risk` | `observability.ts:2454` | tile/outlet condition, drainage state, enabling tool | source-verified |
| Field microclimate | `get_field_microclimate` | `observability.ts:2380` | per-field weather profile and forecast | source-verified |
| Live trafficability predicate | engine | `src/farmbench/engine/soil.ts#isTrafficable` (`:677`), `#soilTrafficabilityReason` (`:464`) | frozen ground < 2 C, ~95% field capacity wet threshold | source-verified |
| Persisted flag derivation | agronomy tick | `src/farmbench/engine/agronomy.ts:1430-1450`, written `:1534` | `(soil trafficable OR tile reopens) AND NOT flood AND persisted override` | source-verified |
| Opening seed | scenario | `src/farmbench/engine/scenario.ts:710` (plus land-auction/lease seeds) sets `trafficable: true` | a saturated opening field reads trafficable until the first agronomy tick - F-CT-03 | source-verified |
| Observation vs scheduler | both | observation reads the persisted flag; scheduler reads `field.trafficable` (`src/farmbench/engine/scheduler/index.ts:629`, `:966`, `:1236`, `:1725`, `:1804`) | they agree after the first tick | source-verified |
| Blocked field names the operation | field status / refusal data | `src/farmbench/engine/observe-views.ts:2057` maps 'field not trafficable' to `field_access`; refusals name `install_tile` or `manage_work_windows` | actionable | source-verified |

## Trace

Read tools -> persisted `FieldState` (trafficable flag, drainage, microclimate) -> views. The agronomy tick is the writer of the flag; observation and scheduler read it. Before the first tick the flag is the seeded default, not live truth.

## Verdict

Functional with a stale opening flag (source-verified).
