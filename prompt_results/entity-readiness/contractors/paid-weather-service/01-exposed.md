# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Source profile | 0.82 accuracy, 0.01 bias, 2,000c fee, 0-day lag, 0 owner-hours (`src/farmbench/engine/info-network.ts:123-131`) | source-verified |
| Subscription coverage | `coveredSourceIds: ['paid_weather_service']` (`src/farmbench/engine/info-subscriptions.ts:54`) | source-verified |
| Free alternatives | `extension_bulletin` 0.78 (`info-network.ts:62-70`) and `neighbour_coffee` 0.55 (`:53-61`) | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: 0.82 accuracy, 0.01 bias, 2,000c fee, 0-day lag, 0 owner-hours 
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
