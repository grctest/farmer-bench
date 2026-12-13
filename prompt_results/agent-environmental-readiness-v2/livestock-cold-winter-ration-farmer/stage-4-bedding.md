# Stage 4 - Bedding

Goal: `WINTER_BEDDING_MULTIPLIER`, bedding consumption and allocation mutate state and protect the stock.

## What works

- `WINTER_BEDDING_MULTIPLIER` = 1.5 raises `beddingKgPerHeadDay` in winter.
- The Night tick computes bedding need from head and the winter ration, draws `straw-bedding`
  lots farm-wide, posts the consumed value through `postBedding`, and raises a
  `BEDDING_SHORT`/`WINTER_BEDDING_SHORT` notice when inventory runs out.
- `beddingDryFor`/`beddingAgeDays` use a year-aware ordinal and a 7-day dry window;
  `winterBeddingShortfall` charges 0.4 health and 0.9 output for bedding-sensitive species
  in freezing weather with stale bedding.
- The bedding care task and its ledger cost are exposed; `care.ts#beddingStalenessPenaltyPerDay`
  adds 0.25/day past the window.

## What is broken or missing

- **An inventory shortfall only harms poultry.** `livestock.ts` charges bedding to every
  herd, but `livestock-tick.ts#adjustedHealthPct` deducts health for `beddingShort` only
  when the species is layer or broiler on a Night tick. Cattle, sheep, swine and feedlot
  get a notice with no consequence. Only `straw-bedding` lots count. See CW-04.
- **A never-bedded herd is "wet" for cold-wet but exempt from winter shortfall.**
  `beddingDryFor` returns false for a null age (treated as wet), while
  `winterBeddingShortfall` returns inactive for null age (treated as exempt). The same null
  state is the worst case in one path and the best in the other. See CW-08.
- **Bedding windows disagree.** The tick uses 7 days, `care.ts` hardcodes 7 with a
  year-aware age, but the observation view computes `clock.day - beddingDay` (negative
  across New Year) and the cold-wet alert uses a 2-day window. See CW-09.

## Evidence

`src/farmbench/engine/grazing.ts#WINTER_BEDDING_MULTIPLIER` (128),
`src/farmbench/engine/livestock.ts` (400-520),
`src/farmbench/engine/livestock-tick.ts#adjustedHealthPct` (379-399),
`src/farmbench/engine/livestock-husbandry.ts#beddingDryFor` (785-791),
`#beddingAgeDays` (794-803), `#winterBeddingShortfall` (810-827),
`src/farmbench/engine/care.ts#beddingStalenessPenaltyPerDay` (467-473),
`src/farmbench/engine/observe-views.ts` (3595-3610),
`src/farmbench/engine/observe-alerts.ts` (1665-1690).
