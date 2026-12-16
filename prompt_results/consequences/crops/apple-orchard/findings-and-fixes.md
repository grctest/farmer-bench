# Findings and fixes — apple orchard

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (High) — No in-horizon monetization for a new apple block

- Where: `PERENNIAL_PROFILES.apple.bearingAgeYears = 4` (`src/farmbench/engine/perennial-blocks.ts:121`); `harvestBlock` NOT_BEARING gate (`perennial-blocks.ts:980-987`); `get_perennial_profiles` `noMonetizationPath` (`src/farmbench/tools/registry/perennial-blocks.ts:589`) and `get_perennial_status` `paybackBeyondHorizon` (684).
- Consequence: within a 365-day scored run (and even 730 days) a newly established apple block cannot produce a saleable lot. It is disclosed, so an agent that commits anyway does so knowingly.
- Exact fix: none required if disclosure is the design; otherwise permit purchase of a bearing block or extend the scored horizon.
- Negative regression: establish in year 0, run 365 days, attempt harvest every day → NOT_BEARING every time.
- Positive regression: block established 4 years earlier → harvest succeeds.

## F2 (High) — Disease spread between blocks only via replant succession

- Where: `recordBlockDiseasePressure` (`perennial-blocks.ts:790`), `orchardReplantSuccessorPressure` (819), caller `establishBlock:442`; `ROTATION_PATHOGEN_HOST_GROUPS.apple: 'orchard_replant'`.
- Consequence: a diseased neighbouring block cannot infect a standing block in-season; pressure only applies when a new block is established on the successor field. There is also no stand-loss/death state.
- Exact fix: if in-season spread is intended, add a shared-equipment/adjacency pressure path consuming `diseasePressurePct`; otherwise document the limitation.
- Negative regression: harvest a diseased block, then work the neighbour with shared equipment → neighbour pressure rises.
- Positive regression: replant after a diseased block → establishment pressure applied.

## F3 (Medium) — `chillHours` is published but has no live consumer

- Where: `PERENNIAL_PROFILES.apple.chillHours = 900` (`perennial-blocks.ts:116`). No reference exists outside the profile table (grep over `src/`).
- Consequence: winter chill never gates bearing or yield, so the profile's 900-hour requirement is documentation only.
- Exact fix: consume accumulated chill in `perennialBlockFactor` (or a dormancy gate), or remove the field from the claimed contract.
- Negative regression: a warm winter with half the chill hours → factor or bearing reduced.
- Positive regression: a normal winter → no penalty.

## F4 (Medium) — Fruit lots have no cold chain or holding loss

- Where: `FRUIT_INSTANT_SALE_BASIS` (`perennial-blocks.ts:308-312`); `sellPerennialFruitLot` settles at book value (1194).
- Consequence: holding apples warm or long never reduces price; there is no cooler seam for fruit.
- Exact fix: add a storage-quality decay for fruit lots (or document instant-sale as intentional).
- Negative regression: hold a fruit lot 30 days warm → price lower.
- Positive regression: sell immediately → full book value.

## F5 (Low) — `chillHours` unused is the only profile field without a caller

- Covered by F3; all other profile fields are consumed (`bearingAgeYears`, `biennialStrength`, `targetCropLoadPct`, windows, costs, yields, price).
