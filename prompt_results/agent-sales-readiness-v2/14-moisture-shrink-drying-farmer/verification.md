# Verification - 14 moisture-shrink-drying

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe; no bash used)

## What was verified (source-verified)

- `sell_spot` computes shrink and drying fee from catalog rates:
  `markets-tool-sell-spot.ts:459-564`.
- `sellSpotLot` makes gross = paidQty * price and revenue = gross - fee:
  `markets.ts:950-954`.
- Fee and proceeds are booked to the ledger: `markets.ts:965-997`.
- Dryer cost is posted to cash: `storage.ts:1012-1043`.
- `moistureDiscountCents` only reaches a preview: `harvest.ts:300,1031`;
  `observe-views.ts:819`; `logistics.ts:1863`.
- `drydownMoisture` only reaches the same preview: `harvest.ts:250,1036`.
- `grainGradeAfterDrying` is defined at `crop-quality.ts:2756`.
- `settlementTicketForLot` has no caller: `elevator.ts:1034`.

## What could not be verified

- The realized dry-vs-wet P&L split in a seeded 365-day run.
- Realized shrink percentages for each catalog crop (would need a run).

## Queries used (grep tool, not rg CLI)

- `moistureDiscountCents|drydownMoisture|moistureSettlementPreview`
- `qualityAdjustedMarketPriceCents|qualityAdjustedPriceCents|gradeDiscountFromPriceCents`
- `settledLotPriceCents`
- `dry_batch`

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
