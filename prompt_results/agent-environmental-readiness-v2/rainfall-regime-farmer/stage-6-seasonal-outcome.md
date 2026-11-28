# Stage 6 — Seasonal outcome

Yield and marketing settlement must reflect the realized water regime, not just the forecast.

**Design intent:** `lat.md/crops.md#Yield and harvest` says harvested yield is `yieldPotentialPerAcre × cumulativeQuality` with stage-specific ET deficits; `lat.md/environmental-systems.md#Environmental readiness integration` requires effects to settle in a 365-day run.

**What works (source-verified):** `crop-completion.ts:947` calls `yieldPotential`; `etDeficitYieldFactor` (`yield.ts:293`) prices stage water deficits; `agronomy.ts:1444-1477` resolves water-stress crop/stage for the quality product; harvest creates priced lots through `harvestToInventory`. Realized daily rain from `dailyWeather` therefore reaches settled yield via soil water and ET deficit, not via the forecast.

**Caveat (source-verified):** the settlement path is shared by all lenses; there is no rainfall-regime-specific settlement branch to inspect in isolation. Attribution of a yield difference to precipitation structure would need a controlled counterfactual (see F-4).

**Verdict:** outcome is real and forecast-independent; attribution evidence is weak.
