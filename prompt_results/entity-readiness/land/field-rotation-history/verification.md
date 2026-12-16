# Verification and limits — field history and rotation memory

## Checked

- `src/farmbench/engine/field-history.ts` (bounded series, zone merge, rotation acceptance/diversity, zoned penalty, planting quality, legume credit), `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/agronomy.ts:2038-2042`, `src/farmbench/engine/state/invariants-extra.ts:2169`, `src/farmbench/engine/crop-zones.ts`, shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes F-04/F-06/FH-01 (cross-checked) |

## Confidence

High on FH-A (both factors are multiplied in one expression); high on FH-B (invariant file); low on economics.
