# Findings and fixes — field history and rotation memory

Re-derived from commit `04d291f4c`.

## FH-A — High [source-verified] — the consecutive-crop penalty is applied twice on zoned fields

- Where: `src/farmbench/engine/agronomy.ts:2038-2042` multiplies `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor(field.fieldHistory, cropId)` by `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor(field, cropId, yearIndex)`.
- Why: both factors encode the same history penalty; on a zoned field with zone histories the stand pays it twice, so a legal rotation is over-penalised and the published 0.7 floor no longer bounds the combined effect.
- Fix: apply exactly one authority (prefer the zoned factor when zones exist, else the refined factor), or have the refined helper delegate to the zoned one.
- Positive regression: a zoned field with a one-year corn interval receives the same yield factor as the published `plantingRotationQuality`.
- Negative regression: a monoculture still gets the maximum penalty, and a legume predecessor still gets its credit.

## FH-B — Low [source-verified] — no field/zone mirror invariant

- Where: `src/farmbench/engine/state/invariants-extra.ts:2169` validates the zone series but not the merged field series.
- Fix: assert the merged series equals `mergeFieldZoneHistoriesToField(zoneHistories)` after each write.
- Positive regression: a zoned harvest keeps both views equal.
- Negative regression: a tampered field series fails the sweep.

## Prompt notes

- F-04 and F-06 are resolved in current source (zoned harvest mirrors `field.zoneHistories`; invariants check zone-series order, dedup and cap). They were re-verified, not re-reported.
- FH-01 remains open and is reported above as FH-A.
- No fixed-seed economics evidence.
