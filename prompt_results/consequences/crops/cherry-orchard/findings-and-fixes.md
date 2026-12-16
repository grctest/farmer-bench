# Findings and fixes — cherry orchard

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — No monetization inside 365 or 730 days for a new cherry block

- Where: `PERENNIAL_PROFILES.cherry.bearingAgeYears = 5` (`src/farmbench/engine/perennial-blocks.ts:169`); NOT_BEARING gate (`perennial-blocks.ts:980-987`); `noMonetizationPath` (`src/farmbench/tools/registry/perennial-blocks.ts:589`) and `paybackBeyondHorizon` (684).
- Consequence: a new block cannot sell in either horizon; the disclosure is honest, so this is a design limitation rather than hidden state.
- Exact fix: none required if disclosure is the design; otherwise allow purchase of a bearing block or extend the scored horizon.
- Negative regression: establish year 0, run 730 days, harvest → NOT_BEARING.
- Positive regression: 5-year-old block → harvest succeeds.

## F2 (High) — Disease spread between blocks only via replant succession

- Where: `recordBlockDiseasePressure` (`perennial-blocks.ts:790`), `orchardReplantSuccessorPressure` (819), caller `establishBlock:442`.
- Consequence: no in-season spread and no stand-loss state.
- Exact fix: add a shared-equipment/adjacency pressure path if intended; otherwise document.
- Negative regression: shared equipment after a diseased block → neighbour pressure rises.
- Positive regression: replant after a diseased block → establishment pressure applied.

## F3 (Medium) — `chillHours` published but never consumed

- Where: `PERENNIAL_PROFILES.cherry.chillHours = 1000` (`perennial-blocks.ts:164`); no reference outside the profile table.
- Exact fix: consume chill in `perennialBlockFactor` or remove the field.
- Negative regression: half-chill winter → factor/bearing reduced.
- Positive regression: normal winter → no penalty.

## F4 (Medium) — Fruit lots have no cold chain or holding loss

- Where: `FRUIT_INSTANT_SALE_BASIS` (`perennial-blocks.ts:308-312`); settlement at book value (1194).
- Exact fix: add fruit storage-quality decay (or document instant sale).
- Negative regression: hold cherries warm 30 days → price lower.
- Positive regression: sell immediately → full book value.
