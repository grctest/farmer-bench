# Stage 5 — Rainfed-only isolation

**Functionally isolated by construction.** With irrigation deliberately excluded, no water tool rescues an un-irrigated field; the drought effect stands on its own through the live Ky overlay and legacy water factor.

## Design intent

The persona explicitly excludes irrigation, water rights, drainage and marketing so the drought effect stays isolated; `lat.md/land-water.md#Water rights` and `#Irrigation timing` document the excluded tools.

## What works

- `etWaterQualityFactor` no longer requires an irrigation event (`agronomy.ts:107-133`); the `irrigated` flag is ignored, so the rainfed path receives the same stage-weighted ET overlay as an irrigated field would.
- The drought overlay is clamped with `Math.min(legacyWaterQuality, etDeficitYieldFactor(...))` (`agronomy.ts:124-132`), so it can only worsen yield; no water tool can improve a dry field's water channel without actually adding water.
- `waterQuality` fed to settlement also multiplies `amendmentWaterFactor` (neutral when no amendment) and the flood factor (`agronomy.ts:1195-1200`), so a rainfed run's stress attribution is to drought, not to a hidden irrigation rescue.
- The drought event suppresses precipitation and raises ET0 (`agronomy.ts:798`, `agronomy-field-weather.ts:204-205`; `weather.ts:995-1001`), and a narrow drought-kill gate cuts failed seedlings only after five near-zero water-quality days (`agronomy.ts:1082-1108`).

## What is broken / missing for an AI agent

- The only water-stress alert tells the agent to "check irrigation" (`observe-alerts.ts:876`), which is inapplicable to a rainfed persona; there is no rainfed-specific advisory (crop choice, earlier planting, lower population).
- Drought events are still catalogued with `trigger: 'weather'`, `annual_probability: 0.12`, `duration_ticks: 28` (`catalog/data/events/events.json` drought row) rather than being tied to calibrated PDSI/`severe_drought` bands (`calibrated-weather.ts:305-310`), so the dry-spell severity is partly provisional even though precipitation amounts are gamma-generated.
- Scoring credits water-rights/automation/sensor NAV buckets for other personas; a strict rainfed run simply omits them, which is correct isolation but means there is no water capital lever to express a drought strategy.

## How to fix

Add a rainfed branch to the water-stress alert with a non-irrigation `enablingTool` (planting/sizing advice). Optionally tie the drought event probability/duration to the calibrated `severe_drought` return interval while keeping the `weather` RNG stream isolated. Preserve the current clamp so the overlay cannot improve a rainfed score.

Citations: [[lat.md/land-water#Water rights]], [[lat.md/events-markets#Events]], [[lat.md/crops#Yield and harvest]].
