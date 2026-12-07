# Verification - 16 test-weight-protein

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe; no bash used)

## What was verified (source-verified)

- Test weight is consumed by `harvestGrade`: `harvest.ts:275-297`.
- Protein is not an input to `harvestGrade`: same range.
- `barleyProteinPctFromNitrogen` is at `crop-nutrients.ts:132`; callers
  `crop-completion-harvest.ts:763`, `crop-operations.ts:607`,
  `observability.ts:709,2124`.
- Protein is stored at `harvestReport.proteinPct`:
  `crop-completion-harvest.ts:1383-1385`; sale input fallback
  `market-sale-paths.ts:200`.
- `maltingBarleyQuality` callers: `crop-completion-harvest.ts:773`,
  `crop-quality.ts:2334`.
- Malting premium constants are used only at `markets-specialty.ts:1524` and
  `logistics.ts:1796`; `GRADE_DISCOUNTS.malting` is 0 (`grade-discounts.ts:33`).
- `yieldPotential` has no quality input: `yield.ts:17-25`; callers
  `crop-zones.ts:496`, `crop-completion.ts:1037`.
- Spot sale is engine-priced and rejects caller prices:
  `markets-tool-sell-spot.ts:247-259`, `markets.ts:933-949`.

## What could not be verified

- The exact seeded price gap between a low- and high-protein lot in a 365-day run.
- Whether the harvest `maltingFactor` survives the quote cap for a given market price.

## Queries used (grep tool, not rg CLI)

- `yieldPotential\(|harvestGradeForCrop|settlementTicketForLot|effectiveGradeForLot`
- `MALTING_PREMIUM_CENTS_PER_BU|MALTING_FEED_DISCOUNT_CENTS_PER_BU|MAX_IP_PREMIUM_CENTS_PER_BU`
- `barleyProteinPctFromNitrogen|maltingBarleyQuality|...`

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
