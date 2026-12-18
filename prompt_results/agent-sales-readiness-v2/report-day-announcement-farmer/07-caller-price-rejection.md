# Stage 7 - Caller-price rejection: can the agent sell at the engine-derived post-report quote, with any forged caller price rejected?

**Verdict: WORKS - forged caller prices are rejected at the tool boundary and ignored at settlement; the engine quote (which carries the report step) is the only price authority.**

## What the docs promise

`lat.md/events-markets.md` §Markets and prices: every quote is state-derived; "`sellSpotLot` settles a caller-supplied price at the authoritative grade-adjusted quote unless the caller marks it as engine-derived (sample-grade lots always settle at the engine quote)". `lat.md/crops.md` §Engine-authoritative settlement repeats the anti-mint rule.

## What the code does

- Tool boundary: `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` collects `attemptedSpotPriceArgs(input)` against `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (price, priceCents, priceCentsPerUnit, salePriceCents, valueCents, premiumCents, markCents, ...) and returns `INVALID_SALE` with `rejectionCode: 'CALLER_PRICING_IGNORED'` before any quote, inventory or ledger change.
- Provider schema: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` filters `REJECTED_PRICE_ARG_KEYS` (the union of `IGNORED_SALE_PRICE_ARGS`, livestock and finished-good aliases) except for keys a tool genuinely reads in `PRICE_ARGS_USED_BY_TOOL`, so a schema-driven model cannot even express a caller spot price.
- Engine settlement: `src/farmbench/engine/markets.ts#sellSpotLot` (lines 1032-1039) computes `settlementPriceCents = effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived ? authoritativePriceCents : priceCentsPerUnit`. A caller price is honoured only when the caller passes `priceIsStateDerived = true` *and* the lot is not sample-grade.
- The `sell_spot` tool passes `priceIsStateDerived = true` only with `effectivePrice`, which it derived from the canonical lot quote plus bounded advice/certification stages (comment at lines 781-784). It is not a caller number.
- `sellSpot` (the legacy engine API) also passes `true`, but its price is documented as an engine-authored quote from its caller, not an agent attestation.

## What works

- An agent cannot set the spot price: the argument is rejected if attempted, absent from the provider schema, and ignored by `sellSpotLot` unless the engine-derived flag is set.
- The price that settles is the one built from `spotQuoteForLot`/`marketPrice`, i.e. the post-report quote, so the announcement reaches the realised price.

## What is broken or missing

- **F16 (docs) - the docs overstate the acceptance of caller prices.** `lat.md/events-markets.md` says a caller price settles "unless the caller marks it as engine-derived", and `lat.md/crops.md` says "any caller price above twice the quote is overridden unless the caller marks the price state-derived". The code applies no twice-the-quote rule: every non-state-derived caller price is ignored at any magnitude. The code is stricter and safer than the docs; the docs should be corrected.
- `sellSpot`'s `priceIsStateDerived = true` is an engine-API trust assumption: any internal caller of `sellSpot` is trusted to pass an engine quote. The agent-facing path does not call `sellSpot` when a lot exists (it calls `sellSpotLot`), so the trust boundary is fine for agents but worth noting for internal callers.

## How to fix

Update the two docs to match `sellSpotLot` (F16). No code change is needed for the agent-facing rejection.

## Evidence

- `lat.md/events-markets.md` §Markets and prices; `lat.md/crops.md` §Engine-authoritative settlement.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`.
- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, `#sellSpotLot`, `#sellSpot`.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
