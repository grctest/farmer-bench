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

## Enhancement pass

Re-verified against current source (no runtime probe, no lat CLI):

- `settlementTicketForLot` (`elevator.ts:1034`) still has no caller in `src/`
  or `tests/`, and is not re-exported by `public/engine-markets.ts:30-42`
  (corrected from "published" to internal dead export; Medium -> Low).
- Elevator ticket paths already embed the grade haircut in the price
  (`tools/registry/community.ts:704-709`, `:1066-1071`), so the proposed wiring
  would double-apply it (`market-sale-paths.ts:345-347`).
- `sell_spot` is defined at `markets-tool-sell-spot.ts:126`; `markets.ts` has
  no definition (confirmed).
- `gradeDiscountCents` still names two functions (`market-sale-paths.ts:394`
  cents, `elevator.ts:348` rate); the public barrel exposes the rate version
  (`public/engine-markets.ts:39-42`).
- Observation drift confirmed: `observe-views.ts:797-798` (raw stored grade)
  vs `:823` (`spotQuoteForLot` -> `effectiveGradeForLot`, `markets.ts:785`,
  `drying.ts:970`).
- `harvestGrade` (`harvest.ts:275-297`) still reads only moisture and test
  weight; protein only enters the barley malting branch
  (`crop-completion-harvest.ts:759-789`, `crop-quality.ts:2321-2349`).
- New: `spotQuoteForLot` uses `getReputationScore` (`markets.ts:786`) instead
  of `getBuyerStanding` (`buyer-standing.ts:100-136`), while `sell_spot` prices
  with the blended standing and delivery-miss penalty
  (`markets-tool-sell-spot.ts:648-649`).

What could not be re-verified: the realized 365-day P&L effect of the grade
haircut and the exact per-sale magnitude of the new quote drift - both need a
seeded dispatcher run (runtime not re-probed).

Queries used (grep/read tools only): `settlementTicketForLot`,
`gradeDiscountCents`, `harvestGrade(`, `effectiveGradeForLot`, `sell_spot`,
`settledLotPriceCents`, `qualityAdjustedPriceCents`, `gradeDiscountFromPriceCents`.

Evidence-class summary for the enhancement pass: source-verified (all new and
corrected claims); committed-artifact 0; runtime-probed 0; historical 0;
needs-runtime (365-day magnitude).
