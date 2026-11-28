# Stage 3 — Water holding and stress onset

Available water between field capacity and wilting point must drive real stress.

**Design intent:** `lat.md/crops.md#Yield and harvest` documents stage-specific ET deficits and labels `waterStressFactor` advisory; `lat.md/crops.md#Soil` describes water holding.

**What works (source-verified):** texture sets field capacity and wilting point (`soil.ts:263-270`), water holding feeds `waterFilledPoreSpace`, and live stress is `etDeficitYieldFactor` (`yield.ts:293`) called from `agronomy.ts:161`; `agronomy.ts:1432-1435` publishes `legacyWaterQuality` from `waterStress`.

**Previously reported now resolved:** old M-2 ("`waterStress` is advisory, not the settlement channel") no longer reproduces as a gap — `lat.md/crops.md#Yield and harvest` now explicitly labels `waterStressFactor` a legacy calculator with no production caller and points to `etDeficitYieldFactor` as the live path. The read field is named `legacyWaterQuality`, so the doc and implementation agree.

**Verdict:** water holding drives real ET-deficit stress; advisory field is honestly labeled.
