# Stage 4 - Bedding

## What works (source-verified)

- `WINTER_BEDDING_MULTIPLIER` (1.5) raises daily bedding demand in winter inside `winterRationForHousing`, and `dailyBeddingKg` is the base.
- Bedding condition is persisted and ages; wet cold bedding penalizes ruminants and layers after `BEDDING_DRY_DAYS` (7) days (`livestock-husbandry.ts`), and `mastitisRiskFromBedding` prices dairy risk from stale bedding (`livestock-tick.ts` line 1078).
- Bedding can be assigned and straw baled (`manage_storage`, bale_straw zone commit), and bedding shortfalls surface as `beddingShort`.

## Gaps for an agent

- The demand is a flat multiplier, not temperature-scaled; a -20 C night needs more bedding than a 0 C one (Low).
- `beddingShort` is a boolean, not a days-of-cover figure, so the agent cannot plan purchases ahead of the shortfall (Low).

## Verdict

**Functional**: winter bedding demand and stale-bedding penalties are real.
