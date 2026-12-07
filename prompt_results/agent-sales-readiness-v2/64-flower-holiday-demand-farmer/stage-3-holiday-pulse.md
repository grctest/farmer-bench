# Stage 3 - Holiday pulse

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **advisory-only / economically inert** (F64-1).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Flower profile exists | `cut_flowers` `preHarvestPeakDay: 45`, `harvestPeakDay: 250` | `src/farmbench/engine/markets.ts:382` | source-verified |
| Sunflower profile | `preHarvestPeakDay: 130`, `harvestPeakDay: 215` | `src/farmbench/engine/markets.ts:388` | source-verified |
| Pulse amplitude | `PRE_HARVEST_PREMIUM = 0.04`, `HARVEST_DISCOUNT = 0.1` | `src/farmbench/engine/markets.ts:409` | source-verified |
| Gaussian width | sigma 45 (pre-harvest), 36 (harvest) | `src/farmbench/engine/markets.ts:490` | source-verified |
| Harvest windows | cut flowers Jun 1 - Sep 20; sunflowers Jul 5 - Sep 25 | `src/farmbench/catalog/data/crops/cut_flowers.json:9`; `src/farmbench/catalog/data/crops/sunflower_flowers.json:9` | source-verified |

## Trace

`seasonalMarketFactor` returns `1 + 0.04*preHarvestPulse - 0.1*harvestPulse`, where each pulse is a Gaussian around the peak day. For cut flowers the pre-harvest peak (day 45, mid-February) is far outside the June-September cut window (roughly days 152-273). At day 152 the pre-harvest pulse is `exp(-0.5*((152-45)/45)^2) ~= 0.06`, so the factor adds about 0.24% - effectively zero. The sunflowers peak at day 130, before their July cut window (day ~186+), with the same collapse. There is also no demand curve: the pulse is a price multiplier only, and the florist demand headroom (`floristDemandCapBunches`, `flower-enterprise.ts:219`) is drawn uniformly from the seed with no holiday term.

## What works

The seasonal function and the profile plumbing are correct and deterministic.

## What is broken

The holiday pulse lands before any flower inventory can exist and is not linked to demand, so the "holiday demand spike" cannot be captured (F64-1, F64-2).

## Fix

Place flower peaks inside (or just before) the cut windows and make `settle_florist_demand` headroom respond to the seasonal factor. Regression: at a chosen holiday day inside the cut window the close is measurably above the base, and the demand cap for that day exceeds the off-season cap.
