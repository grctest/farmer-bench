# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Source profile | 0.55 accuracy, 0.08 bias, 0c fee, 1-day lag, 0.25 owner-hours, `sellsRecommendation: false` (`src/farmbench/engine/info-network.ts:53-61`) | source-verified |
| Rumour reliability banded | `RUMOUR_RELIABILITY` per tag (`info-network.ts:150-170`) | source-verified |
| Owner hours are charged | `market-advice.ts` adds advice hours to `extendedSystems.wellbeing.workedHoursToday` (`src/farmbench/engine/market-advice.ts:166-187`) | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: 0.55 accuracy, 0.08 bias, 0c fee, 1-day lag, 0.25 owner-hours, `sellsRecommendation: false` 
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
