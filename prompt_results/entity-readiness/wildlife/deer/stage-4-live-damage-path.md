# Stage 4 - Live damage path

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| No seam -> 1 | Exactly 1 when the optional seam is absent | `if (wildlife === undefined || daysPlanted < 0) return 1;` | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (514-516) |
| Stage-weighted | Vulnerability window plus seasonal pressure | `wildlifeVulnerableOnDay` gates each species | `wildlife.ts` (488-504, 517-519) |
| Control-reduced | Active control efficacy reduces damage | `remaining = wildlifeDamageRemainingForSpecies`; best single control, never stacked below `1 - efficacy` | `wildlife.ts` (412-432); `#wildlifeDamageRemainingForSpecies` |
| Capped | `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` | `Math.min(MAX_WILDLIFE_DAMAGE_SHARE, damage)` | `wildlife.ts` (530) |
| Live caller | Called in `agronomy.ts` | Passed as `wildlifeFactor` into `fieldPestQuality` at settlement | `src/farmbench/engine/agronomy.ts` (1693); `agronomy.ts#fieldPestQuality` (1005-1020, 1036-1037) |
| Settlement | Reaches yield/quality | `withWildlife` multiplies quality; quality flows into `advanceFieldCrop` and harvest | `agronomy.ts` (1987) |
| Observation truth | Noise never publishes hidden truth | Damage uses hidden seeded pressure; observations are noisy and separate | `wildlife.ts` (204-228, 506-533) |

## Trace

`wildlifeFieldFactor` -> `fieldPestQuality` -> `advanceFieldCrop` -> harvest grade/yield. Once a field has the wildlife seam, damage follows hidden seeded pressure - a stale sighting does not restore the field to full quality. With no seam the factor is exactly 1 and standard runs are unchanged. Deer alone at full pressure contributes `0.045` (4.5%) damage; the shared cap requires several species at full pressure.

## Findings

None.
