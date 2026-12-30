# 05 — Advice fidelity

Question: does `sensorIrrigationAdvice` change its recommendation when the multiplier tightens?

## Contract

`lat.md/land-water.md#Farm utilities` (`lat.md/land-water.md:85,106`) says `sensorIrrigationAdvice` proposes a pass from a bounded, seeded reading of field moisture whose error shrinks when an active soil probe is installed; the exact hidden moisture is never published. `lat.md/information-programs.md:25` says sensors improve the fidelity of advice reads.

## Code path (`source-verified`)

- `sensorIrrigationAdvice` (`src/farmbench/engine/sensor-irrigation.ts:265`) reads `moistureNoiseMultiplier` (`:232`), draws a seeded `uniform` error scaled by `BASE_MOISTURE_ERROR_MM * noise`, and returns `advisedMm`, `uncappedDeficitMm`, `observedMoistureMm`, `noiseMultiplier`, `confidencePct = round((1 - noise) * 100)`.
- Live callers:
  - `schedule_irrigation` — `src/farmbench/tools/registry/crop-animal-expansion.ts:336-358` (creates a real `irrigate_run` work order from `advice.advisedMm` through `createIrrigateWorkOrder` and `assertIrrigationOrderGates`).
  - `get_observation` field block — `src/farmbench/engine/observe-views.ts:4935-4958` (`irrigationAdvice`, adding `sensorDerived` and `sensorCount`).
- Paid advice: `get_advice` (`src/farmbench/tools/registry/info-advice.ts:271`) folds `weatherSensorMultiplier` (`:579`) or `marketSensorMultiplier` (`:581`) into `fidelityMultiplier` (`:590-602`), and publishes `errorBandBeforeSensor`/`errorBandAfterSensor` (`:830-840`).

## Fixed-seed runtime evidence (`--seed 1`)

### Irrigation advice (the prompt's target)

`probes/probe-sensor-ab.seed1.out` → `advice` and `noise`:

| Field | Without sensor | With soil probe |
|---|---|---|
| `noiseMultiplier` | `1` | `0.62` |
| `observedMoistureMm` | `151.3` | `147` |
| `uncappedDeficitMm` | `-1` | `3` |
| `advisedMm` | `0` | `3` |
| `confidencePct` | `0` | `38` |
| `sensorDerived` / `sensorCount` | `false` / `0` | `true` / `1` |

The same value is returned by `schedule_irrigation` (`probes/probe-sensor-ab.seed1.out` → `irrigationDecision`):

- without sensor: `NO_IRRIGATION_NEEDED` (`advisedMm: 0`);
- with sensor: `WELL_CAPACITY_EXCEEDED` (`requestedMm: 3`, `remainingCapacityMm: 0.4231`, `suggestedMm: 0.42`).

So the purchase changes the recommendation and the decision branch of a real tool; it is not cosmetic. The sensor-advised pass itself is still capacity-gated (F-03, see [findings-and-fixes.md](findings-and-fixes.md)): `probes/probe-sensor-irrigation-order.seed1.out` shows that following `suggestedMm: 0.42` via `irrigate_field` creates `WO-001` (`irrigate_run`, `effectData.kind: 'irrigate_field'`, `mm: 0.42`) — the decision completes only after the agent re-submits with the clamped depth.

### Paid price advice (control)

`probes/probe-sensor-price-advice.seed1.ts` buys `market_terminal` (`0.7` multiplier) and calls `get_advice` `market_analyst`/`price`:

| Field | Without terminal | With terminal |
|---|---|---|
| `observationFidelity` | `0.5` | `0.35` |
| `marketSensorMultiplier` | `1` | `0.7` |
| `errorBandAfterSensor` | `170.5` | `123.5` |

The price-advice sensor path works.

### Paid weather advice — blocked (F-01)

`probes/probe-weather-advice.seed1.ts` calls `get_advice` `paid_weather_service` with `topic: 'weather'` and `topic: 'storm'` on the dispatcher; both return:

```
code: VALIDATION_ERROR
data: { tool: 'get_advice', reason: 'INVARIANT_VIOLATION', message: 'weather advice request is invalid' }
```

Cause (`source-verified`): `get_advice` stages a weather request in `weatherSignalRequests` (`src/farmbench/tools/registry/info-advice.ts:714-733`) with the weather topic string (`weather`, `storm`, … from `WEATHER_ADVICE_TOPICS`, `:74-85`). The state invariant `pendingAdviceRequestInvalid` (`src/farmbench/engine/state/invariants-extra.ts:1640-1654`) rejects a topic unless `isAdviceTopic(request.topic)` (`src/farmbench/engine/market-advice.ts:32-45`), and `ADVICE_TOPICS` contains only market topics (`price`, `yield`, `basis`, `hta`, `options`, `supply_shock`, `buyer_reputation`) — not `weather`/`storm`. The weather-specific validation at `src/farmbench/engine/state/invariants-extra.ts:1709-1724` therefore rejects every staged weather request. This blocks the weather-station sensor multiplier from reaching paid weather advice entirely.

(The existing tests call `get_advice` directly on a state and never run the dispatcher invariant, so the defect passes the suite — `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts:137-190`.)

## Verdict

**Partial.** Irrigation advice fidelity works end-to-end through two public read/decision tools. Price advice tightens. Paid weather advice is rejected by the pending-advice invariant (F-01), so the weather-station fidelity cannot reach that advice path.
