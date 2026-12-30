# Noise floor

## Scope

`sensorNoiseMultiplier` and `MIN_ADVICE_ERROR_BAND_MULTIPLIER` must keep reconstruction impossible.

## Intent and authority

- [lat.md/information-programs.md#Sensors and subscriptions](../../../lat.md/information-programs.md)
  states both the hardware and subscription catalogs multiply active multipliers and clamp the
  product to a 0.15 floor, "so stacking hardware never drives error to zero".
- [lat.md/information-programs.md#Advice and rumours](../../../lat.md/information-programs.md)
  documents `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` as the floor on the published band.
- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (line 203) and
  `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` (line 405).

## Verification (source + runtime)

The sensor product is clamped at both ends:

```ts
// src/farmbench/engine/info-sensors.ts:219
return Math.max(0.15, Math.min(1, multiplier));
```

`subscriptionNoiseMultiplier` (`src/farmbench/engine/info-subscriptions.ts:172`) applies the same
0.15 clamp. `get_advice` also floors the composed fidelity multiplier at 0.15 before calling
`adviceObservation` (`src/farmbench/tools/registry/info-advice.ts`, fidelity clamp).

Fixed-seed probe (`seed: '1'`): every catalog sensor was purchased through `buy_sensor`:

```text
D.purchases        rain_gauge OK, soil_moisture_probe OK, yield_monitor OK,
                   farm_weather_station OK, market_terminal OK
D.installedCount   5
D.rawProduct       0.093744     // 0.72 * 0.62 * 0.60 * 0.50 * 0.70
D.combinedAll      0.15         // clamped to the floor
D.marketOnly       0.70         // market_terminal alone (price advice path)
D.duplicate        DUPLICATE_SENSOR
```

Stacking all five devices would have produced 0.0937; the function returns 0.15. Buying a second
copy of an installed sensor is refused with `DUPLICATE_SENSOR`, so the multiplier cannot be scaled
to zero by repetition.

Band floor: `adviceObservation` applies

```ts
const fidelity = Math.max(
  MIN_ADVICE_ERROR_BAND_MULTIPLIER,
  Math.min(1, Number.isFinite(fidelityMultiplier) ? fidelityMultiplier : 1),
);
```

Probe (`seed: '1'`, truth 460):

```text
E.fidelityBands { f1: 201, f015: 30.25, f0001: 30.25, minMult: 0.15 }
```

A fidelity of 0.001 is clamped to the 0.15 floor, producing the same 30.25 band as 0.15, so the
band approaches a positive floor and never collapses to 0.

## State, codes and score effects

- `buy_sensor` debits catalog cash and owner hours; it never mints NAV
  (`sensorResidualCents` is valued at or below purchase cost).
- Duplicate installs: `DUPLICATE_SENSOR`, no state change.
- The sensor and subscription multipliers only narrow noise inside a 0.15..1 band; no sensor
  purchase can make the observation exact.
- Score effect: none from the noise floor itself; hardware improves observation quality only.

## Outcome

**Verified** — `evidence: source-verified + runtime-probed`. Both the noise multiplier and the
published band have a live 0.15 floor; stacking all sensor tiers cannot zero the error.
