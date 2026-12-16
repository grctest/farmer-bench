# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Source profile | 0.60 accuracy, 0.10 bias, 50,000c fee, 1-day lag, 0.25 owner-hours, `sellsRecommendation: false` (`src/farmbench/engine/info-network.ts:104-112`) | source-verified |
| Advice is banded | `adviceObservation` publishes a coarse band from bias/accuracy, never the noise draw (`src/farmbench/engine/info-network.ts`; `lat.md/scheduler.md`) | source-verified |
| No price authority | advice cannot set a sale price; market settlement reads state (`src/farmbench/engine/market-sale-paths.ts`) | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: 0.60 accuracy, 0.10 bias, 50,000c fee, 1-day lag, 0.25 owner-hours, `sellsRecommendation: false` 
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
