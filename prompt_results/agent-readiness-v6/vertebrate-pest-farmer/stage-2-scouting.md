# Stage 2: Scouting — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`scout_wildlife`: field aliases, standard scouting fee, bounded noise, bounded observations and creation of the optional wildlife seam.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry / phase | `scout_wildlife`, `field_work`, `M/A/E`, order 91.1 | source-verified |
| Aliases | `fieldId`/`field_id`; optional `noiseMultiplier` clamped to 0.5..2 | source-verified |
| Fee | `scoutingCostCents(field.acres)` debited to `crop_protection`, credited to cash once | source-verified |
| RNG | `wildlifeObservation` draws from the isolated `wildlife` stream via seed/day/field | source-verified |
| Bounds | `recordWildlifeObservation` filters stale records and caps at `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` | source-verified |
| Seam creation | The same helper writes `field.wildlife` even when the field had none | source-verified |
| Guard paths | `UNKNOWN_FIELD`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`, `UNKNOWN_PRODUCT` | source-verified |
| Invariants | Observation caps and valid species keys checked by the invariant hub | source-verified |

## Positive path

A paid scout visit returns bounded per-species estimates and a dated record the agent can act on.

## Negative / guard path

**M-62-1:** the paid visit also activates hidden seeded damage because `recordWildlifeObservation` creates the seam and `wildlifeFieldFactor` returns 1 only when the seam is absent. The tool description now discloses this, but the production side effect remains.

## Exact source citations

- src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries (order 91.1)
- src/farmbench/engine/wildlife.ts#wildlifeObservation#recordWildlifeObservation#wildlifeFieldFactor
- src/farmbench/engine/scouting.ts#scoutingCostCents
- src/farmbench/core/rng.ts#RNG_STREAMS

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-62-1 (Medium):** paid scouting changes production by activating the damage seam.
