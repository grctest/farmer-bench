# Stage 2: Scouting — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified), with Medium M-62-1.

## Scope

`scout_wildlife`: field aliases, standard scouting fee, noise bounds, bounded observations, creation of the optional wildlife seam.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `scout_wildlife` entry, phase `M/A/E` | source-verified |
| Schema | `fieldId`/`field_id` alias | source-verified |
| Reachable | Cash for standard fee; `field_work` domain | source-verified |
| Executed | Handler `recordWildlifeObservation` draws from isolated `wildlife` RNG stream | source-verified |
| Effective | Bounded noisy values; `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD` cap; unique dated ids | source-verified |
| Observable | Observations and staleness published | source-verified |
| Settled | Scouting fee posts cash | source-verified |
| Repeatable | Second scouting cycle bounded by cap | source-verified |

## Positive path

A paid scout produces a bounded noisy pressure observation for the field.

## Negative / guard path

Unknown species key returns `UNKNOWN_PRODUCT`; cap exhaustion returns `RECORD_CAP_EXCEEDED`. **M-62-1:** scouting itself creates `field.wildlife`, activating seeded damage; a paid information action changes production.

## Exact source citations

- src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries (scout_wildlife)
- src/farmbench/engine/wildlife.ts#recordWildlifeObservation#wildlifeObservation#WILDLIFE_PROFILES
- src/farmbench/core/rng.ts#RNG_STREAMS

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **M-62-1 (Medium):** scouting creates the damage seam.
