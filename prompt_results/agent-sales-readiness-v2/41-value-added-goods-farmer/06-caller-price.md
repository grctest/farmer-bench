# Stage 6 — Caller price: is a caller-supplied price rejected in favour of the engine price?

## What the docs promise

`lat.md/tools.md` § *Tool contracts and perception*: `fallbackArgKeysFor` filters caller-price
aliases out of provider schemas, and the ignored-argument policy admits them only as an echo
contract. `lat.md/crops.md` § *Engine-authoritative settlement*: caller-supplied values never mint
cash; each priced concept settles through one authority.

## What the code does

- `src/farmbench/tools/registry/markets.ts#FINISHED_GOOD_PRICE_ARGS` (`:140-147`) lists `price`,
  `priceCents`, `price_cents`, `priceCentsPerKg`, `pricePerKg`, `unitPriceCents`.
- `sell_product`'s finished branch echoes any supplied key in `ignoredArgs` (`:942-947`) and never
  passes it to `sellFinishedGoodLot` (which takes only state/product/quantity/memo).
- `sell_direct` echoes the same keys plus `IGNORED_SALE_PRICE_ARGS` and `grade`/`gradeId`
  (`:924-932`) and prices from the engine quote.
- `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` (`:752-762`) unions those
  sets, and `fallbackArgKeysFor` (`:1401-1420`) removes them from the provider-facing schema except
  for the six tools in `PRICE_ARGS_USED_BY_TOOL` (`:783-793`).
- `sellSpotLot` (`markets.ts:1032-1039`) settles at the authoritative quote unless
  `priceIsStateDerived` is true; both finished-good callers pass `true` because their price came
  from the register, not from the agent.

## What works

- The probe sent `priceCentsPerKg: 999_999` and `grade: 'florist_a'` to `sell_product`: the result
  was `OK` at `8,500c/kg` (`112,200c`), with `ignoredArgs: ['priceCentsPerKg', 'grade']`. The caller
  value had no effect on cash.
- The provider schema does not advertise the rejected keys, so a schema-driven agent cannot even
  express them; a text agent that does is shown the discard.

## What is broken or missing for an AI agent

1. The echo happens **after** a successful sale, so an agent that supplied a price gets `OK` and
   may believe its price applied. There is no refusal code naming the discarded field (a design
   choice, but weaker than `sell_spot`'s explicit `CALLER_PRICING_IGNORED` rejection,
   `markets-tool-sell-spot.ts:249-260`).
2. `unit` and `lotId` are not echoed even though both are advertised and ignored
   ([04-sale-tool.md](04-sale-tool.md)).
3. `sell_direct` accepts the same price aliases but its settlement is book-capped, so "engine price
   is used" is true only up to the book value ([03-price-helper.md](03-price-helper.md)).

## Fixes

- Either refuse with `INVALID_SALE` / `CALLER_PRICING_IGNORED` naming the field (matching `sell_spot`)
  or keep `OK` but add a top-level `priceSource: 'engine-register'` and the discarded keys.
- Echo `unit` alongside the price keys.
