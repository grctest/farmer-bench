# 07 — Decision effect: does a forecast change a work order or marketing decision with observable value?

Lens: a forecast must be more than an advisory number; it must move a decision the agent can
observe.

**Result: engine weather forecasts do move real decisions. Submitted forecasts are calibration
records only, by documented design.**

## Forecast-driven decisions (live callers)

| Decision | Path | Observable effect |
|---|---|---|
| Sugar-beet harvest frost gate | `tools/harvest-gates.ts#forwardHarvestForecastMinC` → `#harvestFrostOutcome` → `#frostHarvestGate`; consumed by `tools/registry-work-order-harvest.ts:433,760` | `harvest_field` is refused with an override requirement, or discounted with `frostQualityRisk` |
| Other tender-crop harvest frost | `tools/harvest-gates.ts#harvestFrostOutcome` → `frostHarvestGate` (registry-work-order-harvest) | same gate |
| Perennial block frost | `tools/registry/perennial-blocks.ts:408` via `water-operations.ts#frostHarvestGateForField` | block harvest decision |
| Pest pressure advisory | `tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (called from `field-work.ts:836`) | forecast `pressure` + `confidence` beside the observation |
| Paid weather advice | `tools/registry/info-advice.ts:134` (`weatherAdviceGround`) | frost gate verdict in the advice payload |
| Livestock processor pickup risk | `tools/registry/foundation.ts:377` | pickup `missProbability` / `riskBand` |
| Work windows / spray verdict | `engine/observe-views.ts` `forecastOutlook` band | spray/harvest gate |

Runtime evidence (`probes/probe-decision-effect.seed1.out`): on seed 1 at day 1,
`forwardHarvestForecastMinC('1', 1, 365) = -4.0 °C`, and `frostHarvestGate({cropId:
'sugar_beet', forecastMinC: -4})` returns `gated: true, requiresOverride: true, qualityRisk:
0.4`; the control at `10 °C` returns `gated: false`. The forecast changes a real work-order
acceptance value.

Caution: because of F-01 the forecast feeding `forwardHarvestForecastMinC` is the
climate-regime-blind regional path. On a cool-year seed the gate can fire earlier than the
regime-adjusted truth; on the seed-1 drought year, the -4 °C comes from an unusually cold
neutral draw and would be a median -2 °C if the regime applied. The decision is live but the
input to it is partly wrong.

## Submitted forecasts do not drive decisions

`forecastSubmissions` is read only by:

- `tools/registry/info-economy.ts` (`submit_forecast`, `get_forecast_calibration`,
  `informationNetworkSnapshot` count),
- `tools/registry/info-value.ts` (`get_value_of_information`),
- `tools/registry/info-records.ts` (`toForecastRecordState`).

No marketing plan evaluation, contract, work order, or sale path reads submitted forecasts.
`evaluateMarketingPlan` scores planted acreage, sale shares and strategy coherence — not
forecasts. This matches `lat.md/marketing-channels.md#Marketing plans` ("Plans are intent
records, not settlement authority") and the tool description ("Forecasts are provisional
estimates … and never change farm physics"). It is not a defect; an agent expecting its
submitted forecast to shift a decision should understand the mechanic is scoring/calibration
only.

## Marketing decision link

No forecast (engine or submitted) changes a marketing contract or sale price. Price forecasts
are scored against `market.closeHistory`, which is the canonical quote; they do not feed
`adviceSalePriceMultiplier`, contract pricing, or the limit-order sweep. That keeps the price
surface honest (no self-fulfilling forecast) but means an agent gets no decision return from a
price forecast beyond its calibration record.

## Verdict for this stage

Engine forecasts shift observable decisions (harvest frost gate, pest advisory, work-window and
pickup risk). Submitted forecasts are deliberately scoring-only; the documentation says so.
