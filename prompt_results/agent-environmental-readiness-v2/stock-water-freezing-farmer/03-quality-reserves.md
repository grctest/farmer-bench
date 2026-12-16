# Stage 3 - Water quality and reserves

## What works (source-verified)

- `reserveQualityReport` (livestock-reserves) rolls up low feed quality, frozen water and under-one-day cover from the same quality shares that drive mortality, so the observation cannot disagree with the predicted loss.
- Hunger/thirst tiers (`hungerTierForShare`, `thirstTierForShare`) convert shortage shares into outcome bands, and `dailyMortality` adds cause-specific rates for water shortfall. `conditionDrift` subtracts up to 0.35/day for water shortage.
- Reserves are capped at current-day need (with the drought water-need multiplier), and `reserveCoverageDays` projects days of cover.

## Gaps for an agent

- The thawed reserve is not distinguished from the frozen reserve in the mortality projection; the frozen fraction is removed at use time, but the coverage-days figure can overstate usable days if it counts frozen water (Low - `usableReserve` exists for the quality share, so this depends on the caller).
- No reserve top-up action for stock water other than fills and trough checks (water fills exist as husbandry chores).

## Verdict

**Functional**: freeze-driven quality loss reaches thirst tiers and mortality.
