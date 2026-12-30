# 07 — Caller-price rejection

**Question:** is a caller-supplied spike price rejected in favour of the engine
quote?

**Result:** yes — for `sell_spot` and the engine-level `sellSpotLot` path, a
caller price never settles.

## What works

- **Tool-level rejection before any mutation.**
  `sellSpotToolEntries` calls `attemptedSpotPriceArgs(input)` against
  `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221-237`) and
  returns `code: "INVALID_SALE"` with
  `rejectionCode: "CALLER_PRICING_IGNORED"`, `ignoredArgs`, `field` and
  `reason` before `sellSpotLot` or any ledger write
  (`markets-tool-sell-spot.ts:243-257`).
  `runtime-probed`: `sell_spot` with `priceCents: 999_999` returned
  `INVALID_SALE`, `ignoredArgs: ["priceCents"]`, `rejectionCode:
  "CALLER_PRICING_IGNORED"`, and `cashUnchanged: true`
  (`probes/probe-price-spike-loop.seed1.out`).
- **Engine-level guard.** `sellSpotLot` refuses to settle a caller-supplied
  price unless `priceIsStateDerived === true`
  (`src/farmbench/engine/markets.ts:1057-1060`); a sample-grade lot always
  settles at the authoritative quote. `sellSpot` is the engine-internal API
  that passes `priceIsStateDerived = true` for its engine-authored quote
  (`markets.ts:791-850`).
- **One quote authority.** `spotQuoteForLot` and the sale tool both derive the
  price from `marketPrice(market, crop)` and `settledLotPriceCents`, so there
  is no caller-supplied price path through `sell_spot`.
- The price-spike bump is therefore applied only through the engine quote
  (`pricesCents × spikeMultiplier`), not through any caller argument.

## What is broken or missing for an AI agent

1. **Alias coverage at the boundary.** The handler's `IGNORED_SALE_PRICE_ARGS`
   is broad (`price`, `priceCents`, `price_cents`, `priceCentsPerUnit`,
   `valueCents`, `markCents`, …), but `sell_spot`'s validation schema is the
   domain migration union; only keys present in that union reach the
   `CALLER_PRICING_IGNORED` path. Keys outside the union are rejected earlier
   with `VALIDATION_ERROR` instead of the clearer "spot price is
   engine-controlled" message. Verified for `priceCents` (reached the handler);
   the union's contents are visible via `findTool('sell_spot').inputSchema`.
2. **Rejection is an error, not a correction.** The agent gets the error code
   and must retry without the price key. A note in the error naming
   `get_spot_quote` (currently only the generic reason is returned) would make
   the recovery path clearer.

## Fix

- Give `sell_spot` a narrow explicit schema and include every alias from
  `IGNORED_SALE_PRICE_ARGS` in it (or intercept them before schema validation
  in `validateToolArgs`) so every caller-price attempt returns the consistent
  `CALLER_PRICING_IGNORED` payload with `ignoredArgs`.
- Add `enablingTool: "get_spot_quote"` to the `CALLER_PRICING_IGNORED` data so
  an agent can recover in one call.

## Evidence

- `doc-verified`: `lat.md/events-markets.md#Markets and prices`,
  `lat.md/marketing-channels.md`, `lat.md/tools.md`.
- `source-verified`: `markets.ts#IGNORED_SALE_PRICE_ARGS`,
  `markets.ts#sellSpotLot`, `markets-tool-sell-spot.ts#sellSpotToolEntries`,
  `tools/tool-validation.ts#validateToolArgs`.
- `runtime-probed`: `probes/probe-price-spike-loop.seed1.out`.
