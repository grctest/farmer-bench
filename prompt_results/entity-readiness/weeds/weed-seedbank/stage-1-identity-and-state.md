# Stage 1 - Identity and state

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| State shape | Persisted field soil state | `readonly weedSeedbank?: number` on `FieldState` | `src/farmbench/engine/state/field-state.ts` (114) |
| Bounded | 0..1 | `assertFieldChemicalState` throws outside `[0, 1]` | `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` (629-650) |
| Default | Opening value | `DEFAULT_WEED_SEEDBANK = 0.15` | `src/farmbench/engine/application-constraints.ts` (876) |
| Derived stage | State-derived band | `weedStageFromSeedbank` clamps and maps to small/medium/large | `application-constraints.ts#weedStageFromSeedbank` (882-890) |
| Exposed | `get_field_status` | `weedSeedbank: field.weedSeedbank ?? null` plus a `weedRisk` block | `src/farmbench/tools/registry/observability.ts` (974, 428-495) |
| Exposed | Observation | Stage band, pressure band, row-crop flag, injury risk and next enabling tool | `src/farmbench/engine/observe-views.ts` (2940-2962) |
| No caller labels | State-derived | Every read comes from `field.weedSeedbank`; no tool accepts a seedbank argument | `observability.ts` (974); `observe-views.ts` (2940) |

## Trace

`weedSeedbank` is an optional field on the persisted `FarmState`, written only by engine paths (agronomy tick, work-order completion, planting/harvest, zone commits), never supplied by an agent tool. The invariant validates the 0..1 band each tick. `weedStageFromSeedbank` is the single stage mapping shared by scouting, observation, control decisions and pricing.

## Findings

None.
