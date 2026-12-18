# Stage 5 — Submission: can an agent submit and score a price forecast from the public tool surface (--seed 1)?

## Documented contract

`lat.md/marketing-channels.md#Marketing plans`: `createForecastSubmission` rejects past target dates and out-of-range weather/price values; price needs a crop subject; verification scores only submissions whose target day has passed and whose subject has a published price profile; pending forecasts reported, never guessed. The read tool keeps the newest `FORECAST_SUBMISSION_LIMIT` submissions (doc parenthetical says **500**).

## Source-verified trace (live caller chain)

`submit_forecast` (`tools/registry/info-economy.ts:1191-1359`):

1. `parseForecastVariable` (`:240`) resolves `variable` (price aliases at `:256-264`); rejects unknown with `VALIDATION_ERROR` (`:1209-1219`).
2. `isPriceForecastSubject(priceSubject, state.market)` (`:1221-1234`) rejects a price forecast whose subject lacks a positive quote; `allowed: priceForecastSubjects(state.market)` is returned.
3. target/horizon/value parsed (`:1235-1264`), interval bounds parsed (`:1266-1288`).
4. `createForecastSubmission` (`engine/marketing-plan.ts:332`, called `:1291`) enforces: non-empty id, valid/future target (`:346-359`), finite value, paired/ordered/in-range p10/p90 with value inside (`:363-380`), **price subject required and positive cents** (`:381-391`), rain 0..100, temp −80..70, precip 0..500 (`:392-408`).
5. State mutation (`:1324-1336`): `withInfo(...forecastSubmissions: submissions)` and `state.forecasts` appended via `toForecastRecordState` (`tools/registry/info-records.ts:146`, preserves `cents/${unit}` for price) — both sliced to `FORECAST_SUBMISSION_LIMIT` (`:1312,1335`).
6. Immediate calibration returned (`:1315-1355`) using `cachedPriceResolver(state.market?.closeHistory)`.

`get_forecast_calibration` (`:1364-1407`) recomputes on demand from `info.forecastSubmissions` using the same resolver.

No runtime probe was run; this is static evidence only.

## What works

- **A price forecast is genuinely submittable and scoreable** under a fixed seed: the tool is phase `*`, un-gated, requires a real crop subject with a positive quote, validates bounds, mutates `info.forecastSubmissions` and `state.forecasts`, and scores against recorded nightly closes. The suspected seam ("scored without a realized close") is **not confirmed** — see stage 8.

## What is broken / missing for an AI agent

- **Interval submission is impossible from the public tool surface** (top finding). The handler reads `p10`/`p90` (`:1266-1288`) but the generated provider schema (`tools/input-schema-fallbacks.json` `submit_forecast`) omits them, and `tools/registry.ts#validationSchemaFor(..., true)` closes dispatch validation without them (`runner/tool-validation.ts:252,290`). An LLM sees no `p10`/`p90` property and any attempt to send them is rejected at dispatch. Only point forecasts can be submitted.
- **Duplicate ids past the cap** (`:1292`): `id: FC-${year}-${day}-${(info.forecastSubmissions?.length ?? 0)+1}`. `FORECAST_SUBMISSION_LIMIT` is **400** (`engine/marketing-plan.ts:41`), and both arrays are sliced to 400. Once at the cap, `length` stays 400, so every further submission gets the suffix `401` — duplicate ids in `info.forecastSubmissions`, `state.forecasts` and `ForecastErrorRecord.id`, corrupting per-id attribution in the calibration report.
- **Doc/code mismatch**: `lat.md/marketing-channels.md#Marketing plans` says the read tool keeps the newest `FORECAST_SUBMISSION_LIMIT` (**500**) submissions; the constant is now **400**.

## Fix

- Add `p10`/`p90` to the generated `submit_forecast` schema (see stage 1) so intervals are submittable.
- Replace the length-derived id with `nextSequenceAfter('FC', info.forecastSubmissions ?? [], …)` (`src/farmbench/core/ids.ts#nextSequenceAfter`, used by `value-added-processing.ts:1055`, `automation-assets.ts:179`, `farm-security.ts:352`) or persist a submission high-water mark; never derive an id from an array that is capped.
- Update the doc parenthetical from 500 to 400 (or drop the literal and keep only the symbol link).
