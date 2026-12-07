# Stage 2 — Caller price floor

Tactic: pass a counterparty price floor or price alias above the engine quote.

## Evidence matrix

| Field | Value |
|---|---|
| Dispatcher guard | `assertSourceDerivedArgs` appends missing attempted keys to `ignoredArgs` (`dispatcher.ts:161-186`, called at `975`) |
| Rejected keys | `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:332-342`) = `IGNORED_SALE_PRICE_ARGS` + finished-good + product price args + `sale_price_cents`, `priceCentsPerHead`, `feedPriceCentsPerBu`, `maltingPriceCentsPerBu`, `grossCents`, `marketValueCents` |
| Allowed exceptions | `PRICE_ARGS_USED_BY_TOOL` (`input-schema-fallbacks.ts:364-375`) for genuine price inputs (limit orders, options, insurance premium) |
| Counterparty score | `getBuyerStanding(...).score` / `getReputationScore(state, buyerId)` passed by the tool, never read from args (`market-channels.ts:894`, `markets.ts:786`) |
| Source symbol | `dispatcher.ts#assertSourceDerivedArgs`, `input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` |
| Evidence class | source-verified |

## Per-gate trace

- **Exposed / Reachable:** sale tools accept a permissive fallback schema, so
  price aliases can be sent.
- **Effective:** a caller floor is not consumed by the pricing helpers; the
  dispatcher post-processes the envelope and adds any un-echoed attempted key to
  `ignoredArgs`.
- **Gap:** `valueCents` is not in `REJECTED_PRICE_ARG_KEYS`. No handler reads it,
  so it cannot be applied, but it also is not echoed (F18-1).

## Conclusion

Caller floors are ignored and disclosed, except the un-echoed `valueCents`
alias. No cash effect.
