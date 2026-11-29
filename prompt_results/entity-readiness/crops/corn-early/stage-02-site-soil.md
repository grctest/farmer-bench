# Stage 2: Site and soil — best and worst ground

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_field_status` with soil, pH, trafficability, compaction, stone, elevation. |
| Exported schema | Field id and crop id; soil from state. |
| Registration / availability | Registered once. |
| Handler / dispatcher | Soil grading/trafficability helpers feed the crop decision path. |
| Engine mutation | Soil class multipliers, rotation interval of 1, continuous-corn penalty, legume N credit. |
| Scheduler / Night caller | `runTick` advances field/soil state. |
| Persisted state / invariants | Field history and frost-pocket data persist. |
| Observation / alert | `get_field_status` publishes soil/trafficability/elevation before commitment. |
| Ledger / NAV settlement | No direct posting; effects reach yield at harvest. |
| Exact source symbols | `timing-curves.ts#MULCH_BONUS_CROPS:1074`; `yield.ts#continuousCornYieldFactor`; `crop-completion.ts:894`. |

## Stage-specific reality

The hybrid wants well-drained, trafficable ground; compaction, stone, pH outside sufficiency and frost-pocket/hail microclimate are penalties. `MULCH_BONUS_CROPS` includes `corn_early` and reaches soil state; rotation interval 1 and continuous-corn penalty are honoured; soybean/alfalfa/cover rotations return N credit and quality bonus. Elevation/frost-pocket data is visible, so the agent can justify the seed premium only where frost escape matters.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Soil factors and rotation live | `yield.ts#continuousCornYieldFactor`; `get_field_status` | source-verified | full |
| Mulch/no-till credit includes hybrid | `timing-curves.ts:1074`; `crop-completion.ts:894` | source-verified | full |
| Frost-pocket observability | `get_field_status` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Site/soil and frost-escape observability are live for the hybrid.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
