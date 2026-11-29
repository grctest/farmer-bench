# Findings and fixes — transplant-chill establishment farmer

Source-first v2 re-audit against the **current** tree. Labels: **[source-verified]** = direct current-source read; **[runtime-probed]** = Node 26 type-stripping probe on current source; **[committed-artifact]** = checked-in reference/runner config. No live provider; no source, `lat.md/`, prompt or golden changes. Every suspected gap was re-checked; items that no longer reproduce are in "Now resolved".

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| T-01 | Medium-High | `transplantWeatherFactor` is regime-blind (`dailyWeather`, not `weatherForRunDay`) | OPEN | 2,5 |
| T-02 | Medium | Batch observation exposes only counts; no readiness dates/night temperature/factor | OPEN | 1 |
| T-03 | Medium | No published fixed-seed counterfactual for this lens | OPEN | 5 |
| T-04 | Low | Bonus is a percentage, not a population; effect size is tiny | OPEN | 3,4 |

## T-01 — Medium-High — Regime-blind chill (OPEN)

- **Evidence [source-verified]:** `transplants.ts:199` calls `dailyWeather(seed, day)`; the seasonal authority is `weatherForRunDay` (`weather.ts:1611-1635`), which applies `climate.regime` and is what agronomy consumes.
- **Evidence [runtime-probed]:** factor is 0.95 at 3 °C and 0.9 at ≤0 °C — responsive to raw day only.
- **Fix:** pass `state.climate`/`clock.yearIndex` into the factor and call `weatherForRunDay`; keep the run seed authoritative.

## T-02 — Medium — Thin observation (OPEN)

- **Evidence [source-verified]:** `observe-views.ts:3264-3276` publishes only `batchCount`/`readyBatches`; the dated fields exist on `TransplantBatchState` (`transplants.ts:70-79`) but are not published.
- **Fix:** publish the per-batch array plus hand-off day temperature and computed factor.

## T-03 — Medium — No counterfactual (OPEN)

- **Evidence [source-verified]/[committed-artifact]:** no matching id among 134 lens ids (`lifecycle-drivers-environmental.ts:1769-1770`).
- **Fix:** paired warm/cold-night `cropLens` with NAV assertion.

## T-04 — Low — Population vs bonus (OPEN)

- **Evidence [source-verified]:** `useTransplantBatch` writes `transplantBonusPct` (`transplants.ts:233-243`); population is `seedUnits = batch.cells` (`crop-animal-expansion.ts:786-793`); bonus magnitude 1.5–2.5%.
- **Fix:** document or widen; keep the `0..0.05` invariant.

## Now resolved (verified in current source)

- **"Weather factor computed but not applied to the field stand":** resolved — `crop-completion.ts:850-854` consumes the persisted bonus and `:1050-1052` spends it exactly once.
- **"No hand-off tool / batch not consumed once":** resolved — `raise_transplants`/`plant_transplants` tools and `useTransplantBatch` (`:206-258`).
- **"Bonus not reaching yield/NAV":** resolved via settlement (`crop-completion.ts:864-874`) and `computeNav`.

## Recommended fix order

1. T-01 (regime authority), 2. T-03 (counterfactual), 3. T-02 (observation), 4. T-04 (calibration/doc).
