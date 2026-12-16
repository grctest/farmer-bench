# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Advice source profile | 0.65 accuracy, 0.20 bias, 0c fee, 0-day lag, 0.25 owner-hours, `sellsRecommendation: true` (`src/farmbench/engine/info-network.ts:95-103`) | source-verified |
| Used machine state | `USED_MACHINE_CONDITION = 58` (`src/farmbench/engine/machinery.ts:632`) | source-verified |
| Standing-neutral relationship | `COUNTERPARTY` has no dealer key; recommendation/quote helpers read catalog state (`lat.md/machinery-labor.md`) | source-verified (documented) |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: 0.65 accuracy, 0.20 bias, 0c fee, 0-day lag, 0.25 owner-hours, `sellsRecommendation: true` 
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
