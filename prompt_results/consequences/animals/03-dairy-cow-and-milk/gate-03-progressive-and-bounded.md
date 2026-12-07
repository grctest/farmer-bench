# Gate 3 — Progressive and bounded

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Missed-session loss | 15% per session, floor 0 | `missedMilkingFactor` (`dairy-operations.ts:167-172`) | source-verified |
| Lactation curve | 0 at day 0 and past 305 | `lactationCurveFraction` (`dairy-operations.ts:141-149`) | source-verified |
| SCC discount | threshold ladder | `MILK_SCC_THRESHOLDS` (`:1029`), `milkSccDiscountFactor` (`:1036`) | source-verified |
| Tank dump share | 0..1 between safe and full-dump thresholds | `tankDumpShare` (`:499`), safe 4 / dump 9 (`:185-187`) | source-verified |
| Spoilage | bounded share | `milkSpoilageShare` (`:579`) | source-verified |
| Dry-off | closes at 305-day lactation | `shouldDryOff` (`:1000`) | source-verified |
| Disposal charge | geometric, capped 30 000c | `disposalCompoundCharge` (`livestock-husbandry.ts:1645`) | source-verified |

## Verdict

Progressive and bounded. Yield, SCC, dump share and disposal all clamp; a full tank dump posts an integer-cent loss (`livestock-tick.ts:632-659`). See F-02 on SCC decay.
