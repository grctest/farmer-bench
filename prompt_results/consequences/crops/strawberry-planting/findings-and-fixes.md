# Findings and fixes — strawberry planting

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — No stand-loss state for a declining strawberry stand

- Where: `PERENNIAL_PROFILES.strawberry` (`src/farmbench/engine/perennial-blocks.ts:183-198`), `perennialBlockFactor` (1456-1505), `recordBlockDiseasePressure` (790), `ROTATION_PATHOGEN_HOST_GROUPS.strawberry: 'orchard_replant'`.
- Consequence: the prompt requires stand-loss/second-season consequences, but no stand-loss state exists; a declined stand is only a lower factor, and disease pressure only enters via replant succession.
- Exact fix: add a persisted `standLossPct`/`standDead` state advanced by winter injury, disease and age, consumed by `perennialBlockFactor` and `harvestBlock`, with a paid re-establish path.
- Negative regression: two harsh winters with skipped care → stand loss rises, harvest quantity falls, and re-establishment is paid.
- Positive regression: timely prune/thin → stand loss stays low and harvest succeeds.

## F2 (Medium) — `chillHours` published but never consumed

- Where: `PERENNIAL_PROFILES.strawberry.chillHours = 400` (`perennial-blocks.ts:185`); no reference outside the profile table.
- Exact fix: consume chill in `perennialBlockFactor` or remove the field.
- Negative regression: half-chill winter → factor/bearing reduced.
- Positive regression: normal winter → no penalty.

## F3 (Medium) — Fruit lots have no cold chain or holding loss

- Where: `FRUIT_INSTANT_SALE_BASIS` (`perennial-blocks.ts:308-312`); settlement at book value (1194).
- Exact fix: add fruit storage-quality decay (or document instant sale).
- Negative regression: hold strawberries warm 7 days → price lower.
- Positive regression: sell immediately → full book value.

## F4 (Low) — Provisional haircut source is a register tolerance, not a calibration

- Where: `FAST_BEARING_PERENNIAL_PROVISIONAL` (`perennial-blocks.ts:206-213`), `fastBearingProvisionalHaircutPct` (217-231), `FAST_BEARING_PROVISIONAL_HAIRCUT_PCT = 50` (215).
- Status: disclosed by `get_perennial_profiles` and re-disclosed at sale; no caller can remove it. No defect; the register tolerance should be replaced by a sourced trial when available.
