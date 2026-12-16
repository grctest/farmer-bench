# Stage 4 - Planting and tending

Goal: `plant_field`, greenhouse scouting/beneficials, `release_beneficials`, normal spray orders, label/REI gates and weather windows; noisy sticky cards must not leak hidden pressure and biologicals must change live pest/yield factors.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `plant_field`, `manage_greenhouse scout/beneficials`, `release_beneficials` (`withRequiredArgs` requires alternatives), spray tools | committed-artifact |
| Reachable | pass | needs a field/stand and, for beneficials, a crop with a targeted guild | committed-artifact |
| Executed | pass | `scoutGreenhouse` records sticky counts; `releaseBeneficials` posts the purchase and stores a capped release record | committed-artifact |
| Effective | pass | `beneficialFieldFactor` scales pest damage in `fieldPestQuality` as an optional trailing factor, so runs without releases are bit-identical | committed-artifact |
| Observable / recoverable | pass | label/REI refusals carry reasons; beneficial expiry alerts with enabling tool | committed-artifact |
| Settled / durable | pass | beneficial purchase posts once and the active-release cap counts only active records | committed-artifact |

## Trace

- Tools: `plant_field`, `manage_greenhouse scout/beneficials`, `release_beneficials`, `spray_field`.
- Owner symbols: `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse`; `src/farmbench/engine/beneficials.ts#releaseBeneficials`, `#beneficialFieldFactor`; `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`.
- Night caller: agronomy.
- Invariants: `assertCropAnimalCareState` active-release caps, globally unique release ids.
- Ledger/NAV: beneficial purchase, spray cost.

## Findings

None confirmed. Note: scouting's cash charge is waived when cash is short (same pattern as GRH-06 in `scoutGreenhouse:545`).
