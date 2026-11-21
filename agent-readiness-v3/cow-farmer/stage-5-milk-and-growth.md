# Stage 5 — Milk and growth

## Intended behavior (design docs)

`lat.md/livestock.md#Dairy and processing` documents `dailyMilkKg`, `lactationCurveFraction`, `milkGrade`, `deriveMilkComponents`, `milkComponentPricing`, `milkSccDiscountFactor`, `dairyTankTick`, `tankDumpNotice`, `shouldDryOff`, and the calibrated Wood curve / Class III / 3.1% / 3.8% / SCC bands in `calibrated-livestock.ts`. `lat.md/livestock-systems#Nutrition and growth` documents `weightAtAgeKg` and `SPECIES_GROWTH_CURVES`. `lat.md/events-markets#Market report rhythm` documents `cashBidCents` and `weightClassAdvice` behind `manage_markets bid/weight`.

## What works now

- **The calibrated dairy stack is live (v1/v2 F5 substantially fixed).** `dailyMilkKg` now calls `woodLactationYieldLbPerDay` and converts the calibrated peak (`src/farmbench/engine/dairy-operations.ts:53-65`); the live collect and tick paths pass `calibratedPeakYieldKg()` (`src/farmbench/tools/livestock/registry-livestock.ts:710`, `registry-livestock-sales.ts:400`, `src/farmbench/engine/livestock-tick.ts:105,798-823`). `milkSettlementMultiplier` uses `sccPriceAdjustmentCentsPerCwt`, protein/butterfat adjustments and a Class III base derived from `CALIBRATED_DAIRY` (`dairy-operations.ts:403-506`).
- **The double multiplier is gone (F18 fixed).** Collect books a ledger-neutral lot at catalog value via `milkCollectValueCents`; sale applies `milkSettlementValueCents(baseRevenue, netMultiplier)` exactly once, then `milkSpoilageShare` (`registry-livestock.ts:769-783`, `registry-livestock-sales.ts:548-599`). `dairyTankTick` now receives `ambientC: runWx.tMaxC` (`livestock-tick.ts:734-741`).
- **Cold chain and dry-off are real.** A graded tank dump share scales milk output, `tankDumpNotice` feeds an observation alert, and `shouldDryOff` stops production at 305 days (`dairy-operations.ts:117-157,171-190,335-340`, `livestock-tick.ts:447-458,792-796`). The year probe's `lactationDay` plateaued at 305 (v2 N3 largely resolved).
- **Milk sale settles real cash.** With a delivered parlor, `manage_livestock collect product=milk` plus `sell_product product=milk` settle; the 365-day probe recorded ~2.5M cents of milk revenue. The parlor gate requires `machineDelivered` (L1 fixed), and a serviced robotic milker (`minScale` now 40, L2 fixed) also satisfies it (`registry-livestock.ts:599-618`, `automation-assets.ts:74`).
- **Beef/feedlot gain is live but partial.** `GROWTH_SPECIES`/`CALIBRATED_GROWTH_RATIO` cover feedlot/swine/broiler and the tick applies capped feed-conversion gain (`src/farmbench/engine/livestock.ts:31-54`, `livestock-tick.ts:726-731`). `manage_markets weight` now accepts `cattle`/`feedlot`/`beef_cow_calf`/`dairy_cow` aliases (`src/farmbench/tools/registry/market-rhythm.ts:64-70`); L3 fixed.

## What is broken / missing now

1. **F5 residuals.** `peakYieldKg: 27` remains hardcoded in the advisory `dailyMilkKg` projection used by `registry-livestock-husbandry.ts:138` and in the cohort detail paths `livestock-cohorts.ts:320,986`. The live tick still uses `shouldDryOff(lactationDay)` with the default 305-day cutoff rather than the calibrated 60-day dry period (day 245) from `dairyDryOffDue` (`livestock-tick.ts:447,795`). The calibrated constants are therefore live for *yield and price*, but not for dry-off timing or every projection.
2. **F6 residual: no beef-cow/dairy-cow growth curve.** `GROWTH_SPECIES` (`livestock.ts:31`) still excludes `beef_cow_calf` and `dairy_cow`, so cow-calf herds have no weight gain; `send_to_processing` still falls back to 500 kg for feedlot and pays a 14-day receivable (`markets.ts:1474-1490,1553-1564`).
3. **Milk requires a capital prerequisite.** The probe's first collect returned `PREREQUISITE {prerequisite:'milking_parlor', enablingTool:'buy_machine'}`; this is intended, but an agent must both buy a parlor and order feed before any revenue — a real cash-flow gate.
4. **NEW N5:** collect/sale callers must know `action:'collect', product:'milk'` and a `tankTempC` override is optional; the schema does not explain that a caller override can bypass the persisted tank temperature (`registry-livestock.ts:702-705`, `registry-livestock-sales.ts:569-578`).

## Exact fixes

- Replace the remaining hardcoded `peakYieldKg: 27` with `calibratedPeakYieldKg()` in `registry-livestock-husbandry.ts:138` and `livestock-cohorts.ts:320,986`; call `dairyDryOffDue`/`shouldDryOff(days, CALIBRATED_DAIRY.dryPeriodDays)` from the live tick so the documented 60-day dry period is actually used (F5).
- Add `beef_cow_calf`/`dairy_cow` to `GROWTH_SPECIES`/`SPECIES_GROWTH_CURVES` or route all detail levels through `weightAtAgeKg`; calibrate feedlot purchase price against `graded-carcass` price and dressing share, and keep documenting `send_to_processing` as a receivable (F6).
- Document the parlor/robot prerequisite and feed lead time in `get_profit_levers` and the `manage_livestock` description; clarify the optional `tankTempC` override in both collect and sale schemas (N5).
