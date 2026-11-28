# Stage 2 — Forecast variables — price-forecast farmer

**Status: FIXED — the named weather-only seam is resolved.**

## What works
- `ForecastVariable` (`engine/info-state.ts:128-133`) explicitly includes `'price'` alongside the four weather variables; `isPriceForecastVariable` (`:168-170`) marks it for price scoring. (**source-verified**)
- `ForecastSubmission` carries optional `p10`/`p90` interval bounds (`:145-147`), sold as "published 80% interval bounds". (**source-verified**)
- `parseForecastVariable` and `isPriceForecastSubject` (`engine/marketing-plan.ts:77-85`) accept only crops with a published price profile; the tool reports `allowed: priceForecastSubjects()`. (**source-verified**)
- Probe: `isPriceForecastSubject` / profile keys include corn. (**runtime-probed**, via calibration report verification)

## Broken / missing
- The engine constructor `createForecastSubmission` (`marketing-plan.ts:299-307`) has no `p10`/`p90` parameters; the tool handler patches them on afterwards (`info-economy.ts:1126-1132`). Engine callers cannot create an interval forecast through the authority. (**source-verified**)

## Fix
- Add validated `p10`/`p90` to the `createForecastSubmission` input (finite, `p10 <= p90`, positive for price) and have the tool pass them through instead of patching.

## Evidence
- `engine/info-state.ts#ForecastVariable`, `#ForecastSubmission`; `engine/marketing-plan.ts#isPriceForecastSubject`, `#createForecastSubmission`; `tools/registry/info-economy.ts#submit_forecast`.
- Design anchor: `lat.md/marketing-channels.md#Marketing channels#Marketing plans`.
