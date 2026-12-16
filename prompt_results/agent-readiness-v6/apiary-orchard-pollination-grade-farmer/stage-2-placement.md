# Stage 2 - Placement

Goal: `rentedHivesForField` and the placement factor attribute real colonies to the orchard block, with a caller hive count unable to inflate the effect.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | engine path via `canonicalPollinationFactor`; no hive-count argument on harvest |
| Reachable | pass | needs accepted contract and a bloom window |
| Executed | pass | `rentedHivesForField` derives hives from contract colonies on seams |
| Effective | pass | `effectiveHives` applies placement/site quality; a caller cannot pass a hive count |
| Observable / recoverable | pass | `pollinationPct` in the field explain block |
| Settled / durable | pass | hive attribution persists across ticks | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/bees.ts#rentedHivesForField`, `#effectiveHives`, `#requiredHivesPerAcre`.

## Findings

None.
