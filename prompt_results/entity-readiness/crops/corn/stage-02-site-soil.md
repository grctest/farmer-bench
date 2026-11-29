# Stage 2: Site and soil — best and worst ground

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_field_status` with soil class, pH, trafficability, compaction, stone, elevation. |
| Exported schema | Field id(s) and crop id; soil read from state. |
| Registration / availability | Registered once. |
| Handler / dispatcher | Soil grading and trafficability helpers feed the crop decision path; `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason` from `engine/soil*`/`land-water` paths. |
| Engine mutation | Soil class yield multipliers and rotation memory consumed in `engine/yield.ts`. |
| Scheduler / Night caller | `runTick` advances field/soil state. |
| Persisted state / invariants | Field history, compaction, pH persist; invariant hub validates. |
| Observation / alert | `get_field_status` publishes soil/trafficability and next enabling tool. |
| Ledger / NAV settlement | No direct posting; soil affects yield at harvest. |
| Exact source symbols | `engine/yield.ts#continuousCornYieldFactor`; `engine/timing-curves.ts#phQualityFactor#isTrafficable`; `engine/field-history.ts`. |

## Stage-specific reality

Soil class multipliers, pH sufficiency, trafficability, compaction, stone penalty and per-field rain/hail variation are read by the crop decision path and shown before commitment. A preceding corn crop is penalised through `continuousCornYieldFactor`/`consecutiveCornSeasons`; soybean/alfalfa/cover rotations return legume N credit and a rotation quality bonus. Spray/burn neighbour/apiary checks are handled by the spray-ticket and apiary gates.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Soil factors feed yield | `engine/yield.ts` soil class/rotation factors | source-verified | full |
| Continuous-corn penalty live | `yield.ts#continuousCornYieldFactor` | source-verified | full |
| Soil visible before commitment | `get_field_status` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Site/soil factors are live and observable with rotation memory.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
