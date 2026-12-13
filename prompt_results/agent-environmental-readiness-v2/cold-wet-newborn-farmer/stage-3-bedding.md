# Stage 3 - Bedding and dry zones

Goal: `herdDiscipline`, bedding upkeep and the dry-zone state mutate risk rather than just warn.

## What works

- Bedding is a real inventory draw: the Night tick computes need from head and winter ration, consumes `straw-bedding` lots farm-wide, posts the value, and raises `BEDDING_SHORT`/`WINTER_BEDDING_SHORT` on a shortfall.
- `beddingDryFor(herd, ordinal)` uses a year-aware age and a 7-day dry window; the cold-wet assessment treats dry bedding as a 0.4 wet factor (a 60% reduction).
- The bedding care task (`recordCareTask(..., 'bedding', ...)`) stamps `lastBeddingYearIndex`/`lastBeddingDay`, and `care.ts#beddingStalenessPenaltyPerDay` charges 0.25 health/day past the window.
- `winterBeddingShortfall` applies a 0.4 health and 0.9 output penalty to bedding-sensitive species in freezing weather with stale bedding.

## What is broken or missing

- **Four windows for one concept.** The tick uses 7 days (`BEDDING_DRY_DAYS`), `care.ts` hardcodes 7, the newborn alert uses 2 days (`clock.day - beddingDay <= 2`), and the field view computes `clock.day - beddingDay` with no year index - across New Year the age goes negative and stale bedding reads as dry. See CN-03.
- **Null age is two different things.** `beddingDryFor` treats never-bedded as not dry (wet), while `winterBeddingShortfall` treats it as exempt. The same herd is at cold-wet risk but escapes the winter bedding debit. See CN-04.
- A bedding shortfall in inventory only deducts health for poultry (`adjustedHealthPct` gates the 0.25 on layer/broiler at Night); other species get a notice only.
- Only `straw-bedding` lots count; other bedding SKUs are invisible to the need/draw.

## Evidence

`src/farmbench/engine/livestock.ts` (400-520),
`src/farmbench/engine/livestock-husbandry.ts#BEDDING_DRY_DAYS` (703),
`#beddingDryFor` (785-791), `#beddingAgeDays` (794-803),
`#winterBeddingShortfall` (810-827),
`src/farmbench/engine/care.ts#beddingStalenessPenaltyPerDay` (467-473),
`src/farmbench/engine/observe-views.ts` (3595-3610),
`src/farmbench/engine/observe-alerts.ts` (1665-1675).
