# Findings and fixes — grape vineyard

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — No in-horizon monetization for a new grape block

- Where: `PERENNIAL_PROFILES.grape.bearingAgeYears = 3` (`src/farmbench/engine/perennial-blocks.ts:137`); NOT_BEARING gate (`perennial-blocks.ts:980-987`); horizon disclosure (`src/farmbench/tools/registry/perennial-blocks.ts:589,684`).
- Consequence: a newly established vineyard cannot sell within a 365-day run. Disclosed before commitment.
- Exact fix: none required if disclosure is the design; otherwise allow purchasing a bearing block.
- Negative regression: establish year 0, run 365, harvest → NOT_BEARING.
- Positive regression: 3-year-old block → harvest succeeds.

## F2 (High) — Disease spread between blocks only via replant succession

- Where: `recordBlockDiseasePressure` (`perennial-blocks.ts:790`), `orchardReplantSuccessorPressure` (819), caller `establishBlock:442`.
- Consequence: no in-season spread between standing blocks and no stand-loss state.
- Exact fix: add a shared-equipment/adjacency pressure path if intended; otherwise document.
- Negative regression: work a healthy block after a diseased one with shared equipment → pressure rises.
- Positive regression: replant after a diseased block → establishment pressure applied.

## F3 (Medium) — `chillHours` published but never consumed

- Where: `PERENNIAL_PROFILES.grape.chillHours = 700` (`perennial-blocks.ts:132`); no reference outside the profile table.
- Consequence: winter chill never gates bearing/yield.
- Exact fix: consume chill in `perennialBlockFactor` (or a dormancy gate) or remove the field.
- Negative regression: half-chill winter → factor/bearing reduced.
- Positive regression: normal winter → no penalty.

## F4 (Medium) — Fruit lots have no cold chain or holding loss

- Where: `FRUIT_INSTANT_SALE_BASIS` (`perennial-blocks.ts:308-312`); settlement at book value (1194).
- Exact fix: add fruit storage-quality decay (or document instant sale as intentional).
- Negative regression: hold grapes 30 days warm → price lower.
- Positive regression: sell immediately → full book value.

## F5 (Low) — Training-system cost factor is not verified at establishment

- Where: `TRAINING_SYSTEM_FACTORS` (`perennial-blocks.ts:242-252`); `perennialBlockValueCents` reads `costFactor` (285); `harvestBlock` reads `yieldFactor` (1005-1007).
- Status: both yield and cost factors are consumed in source; a runtime assert would confirm. No defect found.
