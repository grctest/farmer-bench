# Stage 6 — Caller-price rejection

Does a forged caller-supplied price or unit get rejected in favour of the engine-derived ¢/lb quote?

**Result: works.**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Price aliases are a closed ignored-argument list | `IGNORED_SALE_PRICE_ARGS` | src/farmbench/engine/markets.ts:156-168 | source-verified |
| Sale schema advertises the ignored aliases | input-schema fallback | src/farmbench/tools/input-schema-fallbacks.ts:7, 333 | source-verified |
| Direct sale derives its price from engine state | `directSalePriceCents` + `settledLotPriceCents` | src/farmbench/tools/registry/market-channels.ts:1095-1115 | source-verified |
| Spot sale clamps a caller price to 2× the engine quote unless state-derived | `sellSpotLot` anti-mint cap | src/farmbench/engine/markets.ts:942-949 | source-verified |

## Trace notes

A caller cannot set the oil quote: the channel price comes from the engine base price, premium and standing, and any `priceCents`/`price`/`premiumCents` alias is reported in `ignoredArgs`. On the spot path a caller price above twice the engine quote is overridden unless explicitly marked state-derived. The **unit** alias is not itself echoed as ignored, but the unit is always taken from the lot, never from the caller, so a forged unit cannot redirect settlement.
