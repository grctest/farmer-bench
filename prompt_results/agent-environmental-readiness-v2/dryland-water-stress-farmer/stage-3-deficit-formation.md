# Stage 3 — Deficit formation

## What the agent needs

Dry spells must accumulate an ET deficit relative to crop water demand at each growth stage.

## What works

- `etWaterQualityFactor` (`agronomy.ts:142-167`) takes `etActualMm`/`etPotentialMm`, maps crop+stage to Ky and returns `min(legacyWaterQuality, etDeficitYieldFactor(...))`. [source-verified]
- Agronomy computes `etPotentialMm = (localWeather.et0Mm * (drought ? 1.5 : 1)) / 4` (`agronomy.ts:1419`, `agronomy-field-weather.ts:268`), so a declared drought widens the deficit. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/weather.md#Weather and climate#Field weather`. [source-verified]

## What is broken or missing

- **W-01 (Critical, now partial):** on seed 1, [runtime-probed] 0 drought event rolls across 365×4 draws (catalog p=0.12; probe at p=0.5 yielded only drought=1, breakdown=2), so the defining dry spell is dormant and the deficit never widens. NEW: `arm_disaster_campaign` with `eventId:'drought'` (`tools/registry/events.ts:203-290`) can now stage the event publicly; because `isEventActive` then fires, the crop ET branch does respond. [source-verified][runtime-probed] Default-seed reachability remains unresolved.
- **W-03 (High):** ET demand is crop-agnostic — ET0 is used directly as potential with no `Kc(cropId, stage)` (`agronomy.ts:1419`). [source-verified]

## How to fix

Make the audit seed reach the drought through a scenario pack or published arming flow; derive `etPotentialMm = et0 × cropCoefficient(cropId, stage)` with calibrated bands.

## Renewal (current source)

Stage is mostly functional: `agronomy.ts:1540-1553` now uses `cropCoefficient(cropId, stage)` so ET demand is crop-specific (W-03 resolved). The deficit still never forms on the default seed because no drought fires (F1); `arm_disaster_campaign(eventId:'drought')` can stage one.
