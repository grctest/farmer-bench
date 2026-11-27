# Stage 5: Efficacy — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Control decay and stage-weighted damage through crop quality and harvest; a control must suppress only existing loss and never create damage.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Decay | `controlEfficacy` applies `habituationPerDay` over the elapsed year-aware window | source-verified |
| Targeted suppression | `wildlifeControlSuppressionForSpecies` and `wildlifeDamageRemainingForSpecies` reduce damage only for target species | source-verified |
| Vulnerability windows | `wildlifeVulnerableOnDay` gates by crop stage and seasonal window | source-verified |
| Damage factor | `wildlifeFieldFactor` caps total loss at `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` and returns `1 - capped` | source-verified |
| No seam | Absent `field.wildlife` or negative planted days returns exactly 1 | source-verified |
| Quality path | `createAgronomySystem` multiplies `wildlifeFieldFactor` into `fieldPestQuality` | source-verified |
| Negative control | A control cannot increase damage; helpers only subtract from remaining loss | source-verified |
| Ledger / NAV | Quality flows to yield and crop value; cost already settled at install | source-verified |

## Positive path

An installed, non-habituated target-specific control reduces the seeded damage multiplier on a vulnerable crop stage.

## Negative / guard path

A never-scouted field stays at factor 1. **M-62-1:** once scouting creates the seam, an unprotected field takes real seeded damage from a paid information action.

## Exact source citations

- src/farmbench/engine/wildlife.ts#controlEfficacy#wildlifeVulnerableOnDay#wildlifeDamageRemainingForSpecies#wildlifeControlSuppressionForSpecies#wildlifeFieldFactor#MAX_WILDLIFE_DAMAGE_SHARE
- src/farmbench/engine/agronomy.ts#createAgronomySystem#fieldPestQuality

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-62-1 (Medium):** scouting activates hidden damage on the field.
