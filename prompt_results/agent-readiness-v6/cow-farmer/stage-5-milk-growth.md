# Stage 5 - Milk and growth

Question: does the dairy collection path consume the calibrated lactation curve, gate on a parlor or serviced robot, price components/SCC, and reach settlement with persisted quality rather than caller labels?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Collect / set_milking / dry_off | `manage_livestock` | action handlers | `src/farmbench/tools/livestock/registry-livestock.ts:3560-3600`; `registry-livestock-husbandry.ts:1580` |
| Daily milk | engine | `dailyMilkKg` (Wood curve x frequency) | `src/farmbench/engine/dairy-operations.ts:156-170` |
| Wood curve | calibrated | `woodLactationYieldLbPerDay` | `src/farmbench/engine/calibrated-livestock.ts:234-248` |
| Peak yield | calibrated | `calibratedPeakYieldKg`, `dairyPeakYieldKgForHerd` | `calibrated-livestock.ts:329-338`; `livestock-tick.ts:1540-1560` |
| Dry-off | calibrated | `dairyDryOffDue`, `shouldDryOff` | `calibrated-livestock.ts:318-327`; `dairy-operations.ts:1143-1148` |
| Missed milking | engine | `missedMilkingFactor` (15%/session) | `dairy-operations.ts:171-178` |
| Tank tick | engine | `dairyTankTick`/`nextTankTempC` | `dairy-operations.ts:668-698`, `:209-260` |
| Tank capacity | engine | 2,000 L, 1.03 kg/L | `dairy-operations.ts:531-590` |
| Cooler capacity | engine | serviced cooler capacity from ambient | `dairy-operations.ts:287-300`, `:605-640` |
| Parlor/robot gate | collect | milking_parlor machine or serviced robotic milker | `registry-livestock.ts` (collect path); `livestock-tick-helpers.ts:500-560` |
| Milk pricing | sale | `milkComponentPricing`, `milkSettlementMultiplier` | `dairy-operations.ts:1232-1277`, `:1430-1472` |
| Class III base | calibrated | `MILK_CLASS_III_BASE_CENTS_PER_CWT = 1850` | `dairy-operations.ts:1226-1229` |
| Full lot quality | sale | `settledMilkLotQuality`, aggregate | `dairy-operations.ts:1304-1360` |
| Milk spoilage | sale | `milkSpoilageShare`, dump share | `dairy-operations.ts:722-757`; `registry-livestock-sales.ts:1259-1300` |
| Beef growth | `growth_curve`/`age_class` | `weightAtAgeKg` | `src/farmbench/engine/livestock-growth.ts:153` |

## What works

- Collection uses Wood's curve from the calibrated peak, milking frequency (2 or 3), missed sessions, TMR bonus, mastitis, SCC and parlor condition; dry cows produce zero (`dairyDryOffDue`).
- The bulk tank is a real mechanic: passive ambient gain every tick, an active cooler capacity, a graded dump share from 4 C to 9 C, and a dump notice. Milk at a warm tank is partly or fully lost before sale.
- Sale prices the whole-set components and SCC from persisted collection truth, applies the tank dump share and spoilage, and rejects a positive antibiotic screen. Grade is derived from the same economics.
- Beef weight/age-class reads the shared growth curve.

## What is broken or missing

- **The calibrated Class III price level is not the milk price.** `MILK_CLASS_III_BASE_CENTS_PER_CWT` (1,850c/cwt = 18.5c/lb) is used only as the denominator for fat/protein/SCC adjustments (`dairy-operations.ts:1251-1273`), while the actual sale price is the catalog `milk` base of 42c/lb (`catalog/data/products/livestock.json:67-73`; `registry-livestock-sales.ts:640-700`). The model pays 2.27x the calibration's own price level, and no path reconciles the two.
- **`lactationCurveFraction` is dead**: an exported 305-day curve with no caller (`dairy-operations.ts:145-154`), while the live curve is Wood's in another file.
- **`dairyBootstrapPath` is dead**: no caller in `src/` or tests (`dairy-operations.ts:75`).
- **Tank temperature is herd-level**, and `headWeightedTankTempC` only matters when multiple dairy herds exist - impossible with one-herd-per-species merging.
- **`shouldDryOff`'s default `dryPeriodDays = 0`** makes an omitted argument mean "dry at 305", which is the late-alert bug (stage 1).
- **The parlor/robot gate and milk collection handler were verified via their helper and registration**, not by a dispatcher call.

## Verdict for this stage

Partially functional: the production and cold-chain mechanics are real and calibrated, but the milk price authority is split and two calibrated helpers are dead.

## Fixes

1. Choose one milk price authority: either set the catalog price from the Class III calibration (with component premiums added) or use the Class III base directly in settlement; document the reconciliation.
2. Remove or call `lactationCurveFraction`/`dairyBootstrapPath`.
3. Default `shouldDryOff`'s dry period to `CALIBRATED_DAIRY.dryPeriodDays`.
4. Expose parlor/robot service state and tank cooler capacity in `manage_dairy get_dairy_status`.

## Regression scenarios

- Positive: a cow at peak on 2x milking yields the Wood-curve amount, and a warm tank reduces the milk sale proportionally.
- Negative: a caller-supplied fat/protein/SCC/grade cannot change the settlement; milk from a cow in withdrawal or with a positive screen is refused.
