# Gate 3 — Progressive and bounded

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Gain loss | feed consumed × FCR, capped by growth potential | `feedConversionGainKg` / `cohortGrowthPotentialKg` (`livestock-tick.ts:554-564`) | source-verified |
| Ration penalty | phase-switch penalty | `rationSwitchPenalty` (`livestock-ration.ts:460`) consumed `livestock-husbandry.ts:373` | source-verified |
| Condition drift | clamped 1..5 | `conditionDrift` (`livestock-reserves.ts:138-190`) | source-verified |
| Manure | kg/day accrual + zone spread | `penManureKgPerDay` (`grazing.ts:595`), `penManureZoneSpread` (`:642`), `manureHandlingEconomics` (`:769`) | source-verified |
| Mortality | bounded integer head | `dailyMortality` (`livestock-reserves.ts:196`), `settleMortality` (`livestock-tick-helpers.ts:363`) | source-verified |
| Withdrawal accrual | ticks remaining | `withdrawalTicksRemaining` (`livestock-health.ts:174`) | source-verified |
| Disposal charge | geometric, capped 30 000c | `disposalCompoundCharge` (`livestock-husbandry.ts:1645`) | source-verified |

## Verdict

Progressive and bounded. All legs clamp; disposal capped at
`DISPOSAL_COMPOUND_CAP_CENTS` (`livestock-husbandry.ts:1534`). See F-01 on the
compounding opt-in mismatch.
