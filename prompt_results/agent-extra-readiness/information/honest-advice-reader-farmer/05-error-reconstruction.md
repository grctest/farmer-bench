# 05 — Error reconstruction

## Scope

Can a published absolute error plus a known realized value solve for the hidden truth, making the withholding cosmetic?

## The published error is a coarse scale, not a realized error

`adviceObservation` (`src/farmbench/engine/info-network.ts:432-478`):

```
value   = round2( truth * (1 + bias) + noise * (1 - accuracy) * |truth| )
bound   = ( |bias| + (1 - accuracy) ) * max(1, |value|) * 1.5 * fidelity
band    = ceil(bound * 4) / 4
fidelity = clamp(fidelityMultiplier, 0.15, 1)
```

- `fidelityMultiplier` comes from the published fidelity chain (`info-advice.ts:590-601`): sensor × subscription × `adviceQualityMultiplier` × `adjustedRiskRate`.
- The realized noise draw and the realized `|value - truth|` are never published (`info-network.ts:451`), and `band` is not a guaranteed upper bound of the error.
- The `value ± band` interval for a truthful read is therefore an interval, not a single value: knowing a later realized outcome does not identify the earlier `truth` because the noise draw is unknown and the band is not tied to it.

Fixed-seed evidence (`--seed 1`, dispatcher, day 1 `market_analyst/price`):

| Field | Observed |
|---|---|
| `truth` (day-1 corn price) | 460 |
| `observation.value` | 454.54 |
| `observation.errorBand` | 170.5 |
| `|value - truth|` (realized error) | 5.46 |
| `value - errorBand` … `value + errorBand` | 284.04 … 625.04 |

The realized error (5.46) is not the published absolute error (170.5), and the band interval contains many possible truths. So the price path is not algebraically reconstructible from the band.

The same formula holds for `heat`: truth 9.6, value 7.91, band 2.25 (again a wide interval, no exact solve).

## But reconstruction is moot where the truth is published directly

For `weather`, `cold`, `frost` the exact truth is available in the same response as `coldIndex` and/or `forecast.point.tMinC`, and for `storm` as the boolean `storm`. On those topics an agent need not solve anything; it can read the concealed value from a sibling field. The 365-day seed-1 scan found this on all 365 days for `cold`.

## Known realized value

The "known realized value" formulation does not rescue the withholding anywhere:

- For price/oracle topics the realized price is public on later days, but the concealed value was the request-day truth already imprinted in `value`; the band still does not solve for it.
- For weather topics the realized forecast point is already public in the same response (and via the free `get_weather_forecast` point forecast), so the perturbation masks nothing.
- `outcomeToDate` on the observation surface (`observe.ts:4221-4235, 5811`) is only populated from `resolvedForecastOutcomes(state.forecasts)`; it is an after-the-fact resolved record, not an early disclosure.

## Verdict for this stage

**Guard passes for the band, fails for the response.** The `value ± errorBand` algebra cannot recover truth, but the live `get_advice` response for weather topics includes the truth directly, so the withholding is cosmetic for those topics.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 dispatcher; 365-day handler scan)
- Outcome: **finding** F1.

## Fix

- Remove the weather truth side fields (F1); keep `errorBand` as the coarse published scale.
