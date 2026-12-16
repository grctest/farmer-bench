# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Reputation key | `COUNTERPARTY.processor = 'processor'` (`src/farmbench/engine/reputation.ts:26`) | source-verified |
| Channel exists | processor channel with 42 km recorded haul basis (`src/farmbench/engine/crop-haul.ts` RECORDED_HAUL_DISTANCE_KM) | source-verified |

## Trace

- Tool: `send_to_processing`, sell tools
- Symbols: `COUNTERPARTY.processor`
- Class: source-verified

## Assessment

Pass.
