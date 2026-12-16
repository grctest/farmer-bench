# Verification - cow farmer

## Checked this session (source-verified)

- `src/farmbench/engine/dairy-operations.ts:153` `dailyMilkKg`, `:488` `headWeightedTankTempC`, `:661` `dairyTankTick`, `:1109-1113` `shouldDryOff(daysInMilk, dryPeriodDays = 0)` -> true at 305, `:1389` `milkComponentPricing`.
- `src/farmbench/engine/calibrated-livestock.ts:207` `CALIBRATED_DAIRY.dryPeriodDays = 60`, `:314-325` `DAIRY_DRY_OFF_LACTATION_DAY = 305 - 60 = 245` and `dairyDryOffDue`.
- `src/farmbench/engine/observe-alerts.ts:1869` dry-off alert calls `shouldDryOff(herd.lactationDay)` with the default.
- `src/farmbench/engine/livestock-tick-helpers.ts:514` and `src/farmbench/engine/livestock-tick.ts:1072,1111` use `dairyDryOffDue` for the live milk stop.
- `src/farmbench/catalog/data/products/livestock.json:67-76` milk base price 42 c/lb.
- `src/farmbench/engine/livestock-constants.ts:51-53` housing caps.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No dairy-only or beef-only 365-day run; profitability is not asserted.
- Manure, reproduction and sale stages were traced from the lat.md implementation map plus named registry symbols, not line-by-line handler reads.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.

## Residual risk

- Milk settlement price authority (COW-03) could be intentional if the catalog anchor is the intended economic basis; it is reported because the calibrated base is then only a multiplier.
- `send_to_processing` herd selection is documented as compatibility behavior (first eligible herd) when `herdId` is omitted.
