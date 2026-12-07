# Verification - 13 grain-grade-haircut

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no bash used)

## What was verified (source-verified)

- Grade is minted on the lot at harvest: `crop-completion-harvest.ts:1337-1355`.
- Grade is read back: `harvest.ts:986` (`readGrainLotQuality`).
- `GRADE_DISCOUNTS` has one owner: `grade-discounts.ts:21`.
- `qualityAdjustedPriceCents` is on the spot settlement path:
  `market-sale-paths.ts:562` -> `markets-tool-sell-spot.ts:607` ->
  `markets.ts:851`.
- `gradeDiscountFromPriceCents` callers: `elevator.ts:1067`,
  `logistics.ts:1839`.
- `settlementTicketForLot` has no caller: `elevator.ts:1034`.
- Caller-supplied price is rejected: `markets-tool-sell-spot.ts:247-259`.
- Cash/ledger posting: `markets.ts:950-979`.

## What could not be verified

- The actual 365-day realized P&L difference between a grade-haircut sale and a
  clean sale (would need a seeded dispatcher run).
- Whether every sale outlet applies the same grade gate (spot, elevator,
  contract, direct) - only spot and the elevator ticket were traced here.

## Queries used (grep tool, not rg CLI)

- `settledLotPriceCents`
- `qualityAdjustedMarketPriceCents|qualityAdjustedPriceCents|gradeDiscountFromPriceCents`
- `sell_spot`
- `moistureDiscountCents|drydownMoisture|moistureSettlementPreview`

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
