# Stage 5 - Timing

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Condition | Owner | Where consumed |
|---|---|---|
| Work-window suitability | `assessWorkWindow`, `workWindowAlerts`, `workWindowGateForOrder` (`src/farmbench/engine/work-windows.ts`) | order creation (`registry-work-orders.ts:653`), labour Night (`src/farmbench/engine/labor-system.ts:591`) |
| Soil trafficability | `isTrafficable` (`src/farmbench/engine/soil.ts`) | creation refusal (`field-work.ts:689-696`), scheduler pause (`src/farmbench/engine/scheduler/index.ts:962-990`) |
| Forecast frost | seeded weather in the frost gate (`registry-work-order-harvest.ts:508-540`) | `frostOverride` is explicit and applies a bounded quality risk |
| Calibrated dry-down / shatter | `calibratedDrydownRatePctPerDay`, `soybeanShatterBushelsPerAcre` (`src/farmbench/engine/calibrated-weather.ts`) | completion (`crop-completion-harvest.ts:526-607`) |
| Moisture-coupled loss | `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:373`) | completion (`crop-completion-harvest.ts:570-590`) |
| Operator skill | `workerSkillFactor` (`src/farmbench/engine/workforce.ts`) | operator qualification and completion quality |

## Queued-order revalidation

The scheduler re-checks, for every progressing order, operator exhaustion and
injury/illness (`scheduler/index.ts:852-870`), operator qualification
(`:933-955`), and field trafficability / infrastructure blocks (`:956-990`),
pausing with `paused_weather` or `paused_operator` and an enabling tool. A
queued or active harvest therefore does not complete with stale trafficability
truth.

## Overrides

- `trafficOverride` is explicit and priced (extra mud wear/fuel settlement in
  the harvest path; `field-work.ts:650`).
- `frostOverride` is explicit and priced (bounded quality risk;
  `registry-work-order-harvest.ts:508-540`).
- Caller `forecastMinC` cannot clear the frost gate: seeded weather is
  authoritative.

## Stage verdict

**Fully functional (source-verified).** Timing gates are state-derived,
overrides are explicit and priced, and running orders revalidate conditions.
