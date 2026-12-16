# Findings and fixes — potato late blight wet canopy

Verdict **READY-WITH-GAPS**: pressure and quality are live and settle; intervention is a harvest-time pricing factor rather than a pressure reducer.

## F1 [Medium-High] Spray or variety never lowers persisted blight pressure

- **Where:** `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` (inputs: weather, stage, prior seasons only) and the agronomy call site (`agronomy.ts:1543`).
- **Why:** the daily pressure is recomputed with no fungicide cover or resistance term; a perfect protectant program leaves the same pressure (and therefore the same `potatoBlightQuality` drag). The timing adjustment at harvest is the only spray benefit.
- **Fix:** add a persisted protection term from completed fungicide passes (days of cover) and a variety resistance factor to `potatoBlightPressure`, and pass them from agronomy.
- **Evidence:** source-verified.

## F2 [Medium] Moisture ignores humidity/leaf wetness

- **Where:** `potatoBlightPressure` (`moisture = min(1, precipMm / 4)`).
- **Why:** late blight is driven by canopy wetness hours; a humid foggy day with no rain reads as dry.
- **Fix:** blend `relativeHumidityPct` and a wetness accumulator into moisture.
- **Evidence:** source-verified.

## F3 [Medium] No paired blight counterfactual

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `potato_sprayed`/`potato_unsprayed` with a forced wet window and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Low] Legacy state treats any protectant as in-window

- **Where:** `potatoBlightTimingAdjustment` (`windowKnown ? ... : sprayedProtectant`).
- **Why:** without a recorded window a late spray is as good as a timely one.
- **Fix:** require the window for the in-window branch, or derive it from recorded pressure history.
- **Evidence:** source-verified.

## F5 [Low] Two potato grade authorities at harvest

- **Where:** `potatoBlightTimingAdjustment` and `potatoCureOutcome` consumers (`crop-completion-harvest.ts:1178`, `crop-quality.ts:229/965`).
- **Fix:** one worst-of resolution with provenance.
- **Evidence:** source-verified.

## Verified working

- **source-verified** pressure derives from seeded local weather, stage canopy and prior potato seasons, and is persisted nightly as crop quality.
- **source-verified** `potatoBlightQuality` reaches the stand quality product and harvest.
- **source-verified** the timing adjustment prices protectant timing into value factor and grade at harvest.
- **source-verified** `potatoCureOutcome` turns blight and soil temperature into storability, curing days and grade caps.
