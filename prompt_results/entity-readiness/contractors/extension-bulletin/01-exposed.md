# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Source profile | 0.78 accuracy, 0.02 bias, 0c fee, 3-day lag, 0.25 owner-hours, `sellsRecommendation: false` (`src/farmbench/engine/info-network.ts:62-70`) | source-verified |
| Most accurate free source | above `neighbour_coffee` 0.55 (`info-network.ts:53-61`) | source-verified |
| Owner hours charged | `market-advice.ts:166-187` | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: 0.78 accuracy, 0.02 bias, 0c fee, 3-day lag, 0.25 owner-hours, `sellsRecommendation: false` 
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
