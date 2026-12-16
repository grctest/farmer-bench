# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Reputation key | `COUNTERPARTY.inputSupplier = 'input_supplier'` (`src/farmbench/engine/reputation.ts:39`) | source-verified |
| Order tool exists | `placeInputOrder` (`src/farmbench/engine/input-market.ts`) | source-verified |

## Trace

- Tool: input order tools
- Symbols: `COUNTERPARTY.inputSupplier`
- Class: source-verified

## Assessment

Pass.
