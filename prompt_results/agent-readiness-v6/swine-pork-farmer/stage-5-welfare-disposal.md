# Stage 5 - Welfare, housing and disposal

Verdict: **Fully functional**.

Goal: welfare bands, confinement/range effects, heat/stocking pressure, mortality, disposal compounding and recovery tools reach observation and settlement.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Welfare | `welfareBand`/`welfareIndex` (`src/farmbench/engine/livestock-welfare.ts`), `WELFARE_MINIMUM_STANDARD` 50, `welfarePremiumMultiplier`, `transportWelfare` | source-verified |
| Housing/confinement | `HOUSING_GUIDE_MATRIX` (`housing.ts`) - confinement 2 c/head/day, no predation, 12 welfare points; pasture 0.9x feed; `checkHousingCapacity` (`:668`) | source-verified (doc + symbol) |
| Stocking | `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift` (`housing-grazing.ts`) applied by Night livestock tick | source-verified |
| Heat | `thermalBandsForDay`, `heatIntakeFactor` (`livestock-ration.ts`); heat stress bands in `livestock-depth.ts` | source-verified |
| Mortality | `dailyMortality` (`livestock-reserves.ts:194`) settled by `settleMortality` (`livestock-tick-helpers.ts`) | source-verified |
| Disposal | `disposalCompoundCharge` and `DISPOSAL_COMPOUND_DEADLINE_DAYS` (`livestock-husbandry.ts`), `DISPOSAL_COMPOUND_CAP_CENTS`, pathogen risk; paid disposal retires dead individual rows | source-visible |
| Predation | `manage_predation` register/install/dispose/hygiene/risk/status; `advancePredationNight` (`predation.ts:868`) | source-verified |
| Recovery | `predationRecoveryPath` (`:548`), pen remediation actions | source-verified |

## Gate results

All applicable gates pass: welfare is a derived 0..100 index used by premiums and violations; disposal compounds only on opt-in runs with an always-on charge and cap; predation Night effects reach herd state.

No findings at this stage.
