# Worst time to engage and freshness consequences

## Scope

Buying a forecast before a multi-day gap, or treating advice beyond three days
as current, wastes the 2,000¢ fee and can send a crew into a storm or frost.
Check advice freshness is enforced, that a stale report cannot be relabelled
fresh, and that a paid forecast does not override the actual weather state.

## Evidence matrix

| Gate | Public surface / source symbol | Verified behaviour | Evidence class |
|---|---|---|---|
| Purchase window | `get_advice` (paid) | `expiresAt = current + 3`; a day-4 reference returns `STALE_ADVICE` (no charge on the stale check) | source-verified |
| Duplicate-day guard | `get_advice` `adviceRequestKeys` | same `source/topic` key on one crop-year day returns `DUPLICATE_ADVICE_REQUEST` before charging; weather topics use `advice:<source>:<topic>:<year>:<day>` | source-verified |
| Duplicate ring bound | `info-advice.ts` `.slice(-MAX_PENDING_ADVICE)` (24) | an old key can be evicted after 24 keys in one day, allowing a repeat charge (finding PW-21) | source-verified |
| Stale signal gate | `registry-work-orders.ts` | the harvest frost scan resolves each delivered ref through `adviceSaleDecision`; an expired ref fails `adviceSignalFresh` and is skipped | source-verified |
| Stale read cannot be relabelled | `info-advice.ts` `staleRead` | checked before source parsing and before ledger post; returns `STALE_ADVICE` | source-verified |
| Actual weather remains authoritative | `weather.ts#dailyWeather`, `harvest-gates.ts#harvestFrostOutcome` | the seeded-weather frost gate still runs on every harvest independently of any advice signal; the paid signal can only add a refusal, never clear one | source-verified |
| Storm signal after the window | `info-advice.ts` `weatherAdviceGround('storm')`, `registry-work-orders.ts` | truth is the purchase-day cached lightning window; the signal stays fresh for 3 days and the gate does not re-derive the storm, so a day-old `storm: true` can block a clear day when the caller passes its ref (PW-20) | source-verified |
| Forecast does not mutate weather | `get_advice` handler | reads `dailyWeather` / `forecastWeatherWithConfidence` / `workWindowGate`; writes only ledger, infoNetwork, wellbeing | source-verified |
| Consequence of a false forecast | `createOperationWorkOrder` | a false-positive frost forecast refuses harvest with `FROST_RISK`; the agent must re-buy or override (no automatic retry) | source-verified |

## Analysis

- Freshness is genuinely enforced on both the read (`adviceReadId`) and the
  delivered signal (`signalRef`): both are server-dated and both fail closed.
- A stale report cannot be re-labelled fresh because the handler never accepts
  a caller date and derives the expiry from `state.clock`.
- The paid forecast never overrides the actual weather state: actual weather
  gates (`harvestFrostOutcome`, `workWindowGateForOrder`, trafficability) still
  run, and the advice gate is additive.
- Worst time to engage is genuinely a waste: buying before a multi-day gap adds
  only a 2,000¢ charge plus a 3-day signal whose value is only a possible
  harvest refusal. It cannot tell the agent anything the free
  `get_weather_forecast` tool did not already give.
- The stale storm truth (PW-20) is the one way an old paid signal can block
  work after the underlying condition cleared.

## Outcome

**Pass (with PW-20 / PW-21 caveats)** — freshness is enforced and the actual
weather remains authoritative.

Evidence class: `source-verified`. Runtime path not re-probed.

