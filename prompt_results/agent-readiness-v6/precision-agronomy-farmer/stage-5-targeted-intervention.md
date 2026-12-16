# Stage 5 - Targeted intervention

Goal: `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`, pest thresholds/resistance, label checks and normal crop work orders; paid controls must change live damage/yield and rejections must preserve retry.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `release_beneficials` (required alternatives), wildlife tools, spray work orders | committed-artifact |
| Reachable | pass | beneficial target must match the crop guild; wildlife control needs a scouted seam | committed-artifact |
| Executed | pass | `releaseBeneficials` posts purchase and stores a capped release; `installWildlifeControl` charges and refuses duplicates | committed-artifact |
| Effective | pass | `beneficialFieldFactor` and `wildlifeFieldFactor` enter `fieldPestQuality` as optional trailing factors; absent seams are exactly 1 | committed-artifact |
| Observable / recoverable | pass | efficacy decay and expiry; rejection codes non-destructive | committed-artifact |
| Settled / durable | pass | active-release cap only counts active records; ids globally unique | committed-artifact |

## Trace

- Tools: `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`, `spray_field`.
- Owner symbols: `src/farmbench/engine/beneficials.ts#releaseBeneficials`, `#beneficialFieldFactor`; `src/farmbench/engine/wildlife.ts#installWildlifeControl`, `#wildlifeFieldFactor`; `src/farmbench/engine/pests.ts#advancePestPressure`; `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`.
- Ledger/NAV: beneficial purchase, control cost, spray cost.

## Findings

None confirmed.
