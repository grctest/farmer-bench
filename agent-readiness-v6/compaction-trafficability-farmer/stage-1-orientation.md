# Stage 1: Orientation — compaction-trafficability-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`get_field_status` (`*`), `get_drainage_risk` (`*`) and `get_field_microclimate` (`*`): trafficability and reason, texture, water-filled pore space, compaction, tile/outlet condition and local weather; observation and scheduler must use the same gate.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status`, `get_drainage_risk`, `get_field_microclimate` in `observabilityToolEntries` (`*`, read-only) | source-verified |
| Provider schema / fallback / aliases | Fallback keys include `fieldId`/`field_id`; read-only projections | source-verified |
| Dispatcher validation | Closed schema; unknown field typed rejection | source-verified |
| Handler | Field rows publish dynamic `soilTrafficabilityReason(field.soil)`, WFPS, `compaction`, `drainage`, microclimate; drainage view publishes `tileBlowoutProbability` and effective coefficient | source-verified |
| Engine mutation | None | source-verified |
| Scheduler / Night caller | Scheduler reads `field.trafficable`, not the dynamic soil reason; Night drainage and window passes update soil/window state | source-verified |
| Persisted state / invariants | `field.trafficable` is set `true` at creation and never recomputed; `field.soil.waterMm` and `field.drainage` persist | source-verified |
| Observation / alert | `buildObservation`/`observe-views` publish the dynamic reason, which can disagree with the flag used by gates (H-59-1) | source-verified |
| Ledger / NAV / scoring | No settlement effect from reads | source-verified |

## Positive path

An agent reads dynamic soil moisture/trafficability reason, drainage risk and microclimate before planning a field pass.

## Negative / guard path

Observation can report `saturated`/`frozen` from `soilTrafficabilityReason` while `field.trafficable` remains `true` in the gates, so the observed reason and the scheduler gate disagree (H-59-1).

## Exact source citations

- src/farmbench/tools/registry/observability.ts#observabilityToolEntries#get_field_status#get_drainage_risk#get_field_microclimate
- src/farmbench/engine/soil.ts#waterFilledPoreSpace#soilTrafficabilityReason#isTrafficable#fieldCapacityMmForTexture
- src/farmbench/engine/scenario.ts
- src/farmbench/engine/scheduler/index.ts

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **H-59-1 (High)** — observation and scheduler do not share a trafficability gate.
