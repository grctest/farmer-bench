# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the forecast-driven difference landing
in cash, receivables, NAV or buyer standing, or is the forecast cosmetic?

**Docs read:** `lat.md/validity.md` (publication gates, counterfactual harness),
`lat.md/scoring.md` (NAV buckets), `lat.md/marketing-channels.md#Marketing plans`.

## Method

The operator forbids running the test suite or a full 365-day season for compute
reasons, so settlement is decided by **reachability**: enumerate every consumer of the
forecast seams across `src/farmbench`, then check the NAV and ledger producers. Two
lightweight pure-function probes at seed `1` add runtime evidence for the scoring path.
No dispatcher day was run.

## Reachability evidence (source-verified)

- `ForecastSubmission`/`forecastSubmissions` engine consumers: only
  `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport`,
  `#forecastIntervalCoverageAllVariables`, `#realizedMarketPriceCents`,
  `#cachedPriceResolver`, `#priceForecastSubjects`, `#isPriceForecastSubject`. Tools:
  `submit_forecast`, `get_forecast_calibration`, `get_value_of_information`
  (`src/farmbench/tools/registry/info-economy.ts`, `info-value.ts`).
- `state.forecasts` consumers: `src/farmbench/engine/observe.ts` (v6 block and resolved
  outcomes), `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`,
  `src/farmbench/engine/observe-alerts.ts#resolvedForecastOutcomes`, and
  `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertForecasts`.
  There is no ledger, market, contract, buyer-standing or scoring reader.
- `src/farmbench/engine/scoring.ts` imports `info-state.ts` only for sensor dates
  (`addInfoDays`/`compareInfoDates`); neither `forecast` nor `marketingPlan` nor
  `infoNetwork` appears in it. `NAV_BUCKET_PRODUCERS` (line 193) and
  `ENVIRONMENTAL_QUALITY_PRODUCERS` (line 514) name no forecast bucket.
- `src/farmbench/engine/market-system.ts` has no `forecast` or `marketingPlan` reference.
- `submit_forecast` posts no ledger entry and changes no standing: its handler only
  appends to the two arrays (`info-economy.ts`, lines 1309–1335).
- The only priced information input to a sale is the advice signal
  (`market-advice.ts#adviceSaleDecision` → `sell_spot`, cap 100 bps), a separate
  mechanism from `ForecastSubmission`.

**Conclusion:** a fixed-seed year cannot show a forecast-attributable difference in
cash, receivables, NAV or buyer standing. Any difference would come from the agent's own
choice to sell at a different time (or a manually placed limit order), not from the
forecast system. The forecast is cosmetic with respect to settlement.

## Probe A — price path + calibration (seed 1)

Executed with `bun -e` against the real pure functions (no catalog load, no tick):

```
seed 1 corn closes day1..5 = 502, 497, 500, 511, 515
{"verified":1,"pending":0,"mae":0,"errors":[{"variable":"price","forecast":502,"actual":502}]}
target year 11 horizonDays = 4015 (invariant cap 3650)
```

The first line proves a deterministic close path exists. The second line is a forecast
made at Night of day 1 for day 1, after the close was recorded: it verifies with MAE 0
(hindsight, stage 4). The third line is the horizon overflow (stage 3). Caveat: the
probe uses `createMarketState()`'s default profiles rather than the catalog bundle; the
timing/hindsight property does not depend on the base price.

## Probe B — retention cap (seed-independent)

Executed with the real `createForecastSubmission` and `toForecastRecordState`, replaying
the tool's id expression and 400-entry slice:

```
after 400: 400 unique ids 400
after 2 more on day 201: 400 unique ids 399 last two = FC-0-201-401, FC-0-201-401
```

## Probe C — bounded sales projection (seed 1, opening state, no ticks)

Executed with the real `createRun`, `buildObservation` and `buildSalesObservationSlices`:

```
no forecast - inventory lots: 4 unbounded chars: 6674 keys: [saleableLots, buyerStanding, assetSales, elevator, buyerTerms]
bounded: undefined

submit_forecast: OK
with forecast -> unbounded chars: 6919
with forecast -> bounded: undefined
obs.sales: undefined
```

`boundSalesSlices` deletes whole slices until the JSON fits under 900 characters; the
opening payload is ~7× the budget, so the entire sales observation (inventory, buyer
standing, elevator, marketing, forecasts) is dropped before the agent sees it.

## Committed counterfactual evidence

- The 120-lens reference artifact's entry for this persona is
  `marketLens('price-forecast-farmer', 'market.corn price', 530, 315, ['forecast-guided','unguided'])`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts`, lines 718–744, 1157–1160).
  `marketLens` stuffs a synthetic corn lot and sets `market.corn` to 530 vs 315 cents;
  the arm delta is a caller-set market price, not a forecast. It never calls
  `submit_forecast` and never reads a `ForecastSubmission`.
- The v6 real-tool persona lane `v6-price-forecast-timing-farmer`
  (`src/farmbench/validity/persona-lanes.ts`, lines 106–112) names the seam
  `forecast.forecastCalibrationReport via state-derived close`, but
  `personaLotLane` (lines 140–171) injects a corn lot whose `valueCents` is a literal
  150,000 vs 20,000 and runs only `end_phase`. `directValueSeamProblems` (lines 198–224)
  passes it because the seam string starts with `forecast.` and the step args carry no
  caller price key; the caller-authored value lives in the state transform, which the
  gate does not inspect. The lane therefore contributes no forecast evidence.

## What works

- Submission, calibration and interval coverage for price are real, deterministic and
  observable through live tools.
- The engine never trusts a caller price at settlement (stage 7).

## What is broken or missing

- Forecast accuracy has no settlement, no validity metric and no decision consequence;
  the persona's committed evidence is proxy-only (see findings F1, F7).

## How to fix

- Implement the stage-6 bridge (bounded forecast signal or explicit scoring-only status).
- Replace the two proxy lanes with one paired lane that submits a fixed forecast and sells
  on it (limit order) versus a fixed-day sale, and record the cash delta in the reference
  artifact.
- Add a calibration band derived from `forecastCalibrationReport` so the persona has a
  validity-relevant metric.
