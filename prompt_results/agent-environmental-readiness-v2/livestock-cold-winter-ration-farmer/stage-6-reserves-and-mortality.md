# Stage 6 — Reserves and mortality

**Verdict: Mostly ready.** Real inventory consumption, shortfall mortality and condition drift settle every tick; the documented cover helper is still dead and cold-specific mortality remains a small term.

## What works

- `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (`:380-449`) now calls `src/farmbench/engine/livestock-reserves.ts#dailyMortality` (`:194-263`) with condition, health, feed and water sufficiency; the debt accumulator converts fractional expected deaths into whole head.
- Feed/water sufficiency is derived from real reserves after the winter top-up (`livestock-tick.ts:873-909`), so under-feeding in a cold snap reduces sufficiency and increases head loss.
- `conditionDrift` runs from thermal/reserve state in `updateLivestock` (`livestock.ts:274`), and `reserveQualityReport` publishes feed/water days remaining and frozen-water share to `get_herd_status` (`foundation.ts` reserve read).
- `waterFreezeFraction` (`livestock-reserves.ts:100-110`) is shared by the tick's drinkable-water path (`livestock-tick-helpers.ts:195-205`) and the winter-ration math, so freeze losses are consistent within settlement.

## What is broken / missing for an agent

- `reserveCoverageDaysForHerd` (`livestock-reserves.ts:286-291`) still has **no callers**; `reserveCoverageDays` is used only inside the read-only `reserveQualityReport`. The documented “forward cover projection tied to uplifted need” is dead code.
- `dailyMortality` does not carry a structured cause, and no `FEED_COVER_LOW` alert fires when cover <2 days; the agent must infer danger from a numeric readout.
- The ≥−15/−20 °C thermal mortality bands (`livestock-ration.ts:805-809`) are unreachable on seeds 1–3 (min tMin −9.5…−11.3 °C); only wind chill creates cold mortality in a published year.
- `herd.valueCents` is never rescaled when mortality cuts head (`scoring.ts:392-393`), so losses reach NAV only through forgone product revenue.

## How to fix

- Call `reserveCoverageDaysForHerd` in the Night tick with uplifted need and post a `FEED_COVER_LOW` alert with an enabling tool; add a `causes` field to mortality notices; calibrate the deep-cold band into a reachable range or document its multi-year-only role; price head loss into NAV.

## Citations

`lat.md/nutrient-herd-detail#Reserves and mortality`; `src/farmbench/engine/livestock-reserves.ts:100-110,194-263,266-291,295-353`; `src/farmbench/engine/livestock-tick-helpers.ts:380-449`; `src/farmbench/engine/livestock-tick.ts:873-909`; `src/farmbench/engine/livestock.ts:274`; `src/farmbench/engine/scoring.ts:392-393`.
