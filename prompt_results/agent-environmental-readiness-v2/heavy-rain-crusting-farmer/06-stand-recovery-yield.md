# Stage 6 — Stand recovery and yield effect

Final population feeds yield factors; is the crust penalty real, reconciled and settled at harvest?

## What works

- `crustEmergenceFactor` enters `physicalQuality`, which is the per-tick quality product that harvest settlement reads (`src/farmbench/engine/agronomy.ts:1768-1771`; quality valuation in [[crop-operations#Valuation and moisture]]).
- Population also feeds `populationYieldFactor` (`src/farmbench/engine/timing-curves.ts:810-832`), and harvest drives [[src/farmbench/engine/yield.ts#yieldPotential]] / [[src/farmbench/engine/yield.ts#harvestedYield]].
- `crustLossPct` and `replantRecommended` are carried from stand into harvest telemetry (`src/farmbench/engine/crop-completion-harvest.ts:1440-1447`).
- A replant resets `gddAccrued` and `dailyQuality` but attenuates cumulative quality by `REPLANT_YIELD_FACTOR` on the incident path (`src/farmbench/engine/emergency-response.ts:221-234`), so a late replant is not free.

## What is broken or missing for an AI agent

- The crust penalty reaches yield through *two* channels (physical quality factor and emerged-population-driven `populationYieldFactor`). Because `emergedPlantsPerAcre` is stored on the stand and `crustEmergenceFactor` is already folded into quality, the same stand loss can be double-priced. There is no reconciliation guard that proves the two channels are not multiplicative on the same loss.
- No post-season report attributes the yield delta to crusting specifically; the agent cannot close the loop from `crustLossPct` to harvested bushels.

## What is live

The crust penalty is real and persisted, and it settles through the standard agronomy→harvest path rather than a cosmetic notice.
