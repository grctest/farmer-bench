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

## Enhancement pass

Re-verified against current source (no runtime probe, no lat CLI):

- `moistureDiscountCents` still has one caller, `moistureSettlementPreview`
  (`harvest.ts:300,1031`; `observe-views.ts:819`, `logistics.ts:1863`); no
  settlement caller. The proposed wiring would double-count moisture against
  shrink + drying + barley dock (`markets-tool-sell-spot.ts:520-564`,
  `market-sale-paths.ts:658-660`, `harvest.ts:1014-1019`).
- `drydownMoisture` still has one caller (`harvest.ts:250,1036`).
- `settlementTicketForLot` (`elevator.ts:1034`) still has no caller and is not
  in `public/engine-markets.ts:30-42`; corrected Medium -> Low. Its proposed
  wiring would double-apply the grade haircut (`community.ts:704-709`,
  `:1066-1071`; `market-sale-paths.ts:345-347`).
- `grainGradeAfterDrying` is defined at `crop-quality.ts:2756` and consumed by
  `drying.ts:11,491,1778` and `storage.ts:6,960,1165`.
- `estimateDrying` still uses `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`
  (`drying.ts:164-166`) while `planDryerBatch` uses `dryer.capacityBuPerHour`
  (`drying.ts:742-751`); `storage.ts:1056` displays the plan capacity in the
  same result as the estimate hours.
- New: `get_spot_quote` claims the exact settlement chain
  (`quotes.ts:110-111`) but returns only `spotQuoteForLot` (`:129-133`);
  shrink, drying fee and the severe gate are applied later by `sell_spot`
  (`markets-tool-sell-spot.ts:482-564`).
- New: buyer-terms `moistureDiscountCentsPerPoint`
  (`elevator.ts:527,636`) is read only by `rankHaulDestinations`
  (`logistics.ts:330-351,489-535`), never by settlement.

What could not be re-verified: realized dry-vs-wet P&L and per-crop shrink
percentages in a seeded 365-day run (runtime not re-probed).

Queries used (grep/read tools only): `moistureDiscountCents`,
`moistureSettlementPreview`, `drydownMoisture`, `grainGradeAfterDrying`,
`elevatorScaleShrink`, `elevatorDryingFeeCents`, `settlementTicketForLot`,
`moistureDiscountCentsPerPoint`, `buyerTermsOverrides`.

Enhancement-pass evidence classes: source-verified (all material claims);
committed-artifact 0; runtime-probed 0; historical 0; needs-runtime
(dry-vs-wet P&L, per-crop shrink).
