# Caller-price rejection

## Scope

Is a caller-supplied limit or base price rejected in favour of the engine quote?

## Evidence

- `source-verified`: for limit orders, `src/farmbench/tools/registry/markets.ts#place_limit_order` treats `priceCents` / `priceCentsPerBu` strictly as a crossing threshold (`amountCents`). At fill time `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` calls `spotQuoteForLot` and executes `sellSpotLot(..., quoteCents, ..., true)`; the caller threshold is never the settlement price.
- `source-verified`: `src/farmbench/tools/registry/markets-tool-sell-spot.ts` checks `attemptedSpotPriceArgs(input)` before pricing and returns `INVALID_SALE` with `rejectionCode: 'CALLER_PRICING_IGNORED'` and `reason: 'spot price is engine-controlled'`. The same handler later applies buyer standing once to the engine quote.
- `source-verified`: `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` blocks price-like sale arguments in provider-facing schemas, while `#PRICE_ARGS_USED_BY_TOOL` explicitly permits `priceCents` only on tools that genuinely read it as a threshold/input (`place_limit_order`, `amend_limit_order`, `make_negotiation_offer`, etc.).
- `runtime-probed` (`--seed 1`): a seed-1 `place_limit_order` with `priceCents: 1` filled 1,000 bu at the engine quote `460c`, not at 1c. A separate ambiguous order (no lot or product) was rejected with `VALIDATION_ERROR`.
- `runtime-probed`: `place_limit_order` ignores any appended price-like execution argument not in its handler; the only price it records is the threshold, and it has no path to accept a caller base price.

## What works

- The engine quote is the single settlement price for limit fills; caller input cannot mint a higher price.
- Spot sales explicitly reject caller pricing rather than silently ignoring it.
- The provider schema disallows sale-price arguments on engines that guard them.

## What is broken or missing

- `limit_order` threshold rejection is implicit (the price is only a threshold, so it is never "rejected" as a sale price); an agent that expects a limit price to cap upside must understand that a fill above the limit still pays the engine close. This is documented in `lat.md/marketing-channels.md#Resting limit orders` but the response payload only calls it `amountCents` and does not restate that it is a lower-bound threshold.
- `place_limit_order` has no closed `inputSchema`, so price aliases other than the documented set may reach the handler; the fallback key list is broad. The handler still ignores them, but the schema does not enforce the contract.

## Fix

- Rename/alias `amountCents` as `limitCents` in the `place_limit_order` response and echo `executionPricePolicy: 'engine_close'` and `thresholdRole: 'minimum_crossing_price'` so the contract is unambiguous.
- Add a closed `inputSchema` with `additionalProperties: false` to `place_limit_order` (and keep `priceCents` in `PRICE_ARGS_USED_BY_TOOL` only for that schema).

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Runtime probe: seed 1 fill at 460c from a 1c limit; ambiguous order rejected
- Outcome: **caller price cannot settle; threshold semantics need clearer response labelling**
