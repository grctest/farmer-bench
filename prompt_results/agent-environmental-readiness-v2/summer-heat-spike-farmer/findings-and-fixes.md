# Findings and fixes — summer heat spike

Verdict **READY-WITH-GAPS**: the notice-only suspicion is resolved (the uplift reaches realized weather and three settlement paths), but the band has a duplicate authority, the worker heat term is crude, and no paired evidence exists.

## F1 [Medium] Published spike band duplicates engine constants
- **Where:** `src/farmbench/engine/observe-views.ts:666-668` (`HEAT_SPIKE_PUBLISHED_*`) vs. `src/farmbench/engine/weather.ts:263-267`.
- **Why:** a literal copy can silently drift from the engine; the prompt notes it.
- **Fix:** import and re-export the weather constants.
- **Evidence:** source-verified.

## F2 [Medium] Spike probability is regime-blind
- **Where:** `src/farmbench/engine/weather.ts#heatSpikeUpliftC` (`HEAT_SPIKE_PROBABILITY` constant).
- **Why:** a heat or drought regime should raise the odds; currently every year is the same.
- **Fix:** multiply by a regime factor from `climateRegimeForYear`.
- **Evidence:** source-verified.

## F3 [Medium] `heatInjuryFactor` is uncapped and humidity-blind
- **Where:** `src/farmbench/engine/safety-system.ts#heatInjuryFactor`.
- **Why:** at extreme tMax the multiplier grows without bound, and a humid spike is no worse than a dry one.
- **Fix:** cap and add a humidity/THI term.
- **Evidence:** source-verified.

## F4 [Medium] No `heat_safety` alert
- **Where:** observation/alert projection (`src/farmbench/engine/observe-alerts.ts`).
- **Why:** the agent is not told to rest workers, fill water or provide shade on a spike day.
- **Fix:** emit a bounded alert with enabling tools when tMax crosses the published band.
- **Evidence:** source-verified (no such alert code found).

## F5 [Medium] No paired spike/no-spike lens
- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add a heat-spike pair (run-config toggle or opening transform) with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F6 [Low] No run-config toggle for the spike
- **Where:** `src/farmbench/engine/run-config.ts`.
- **Fix:** add `heatSpikeDisabled` (opt-in) for controlled comparisons.
- **Evidence:** source-verified.

## F7 [Low] Regional uplift ignores field microclimate
- **Where:** `applyClimateRegime`/`weatherForField`.
- **Fix:** document the regional assumption or apply per field.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `heatSpikeUpliftC` is a single seeded draw applied by both regime appliers, only June–August.
- **source-verified** tMax rises by 5–9 °C and tMin by 40% of it, reaching flowering heat yield, livestock heat intake and worker injury factor through the regime-aware weather read.
- **source-verified** the spike band is published on the climate/weather view.
