# Stage 3 — Parameter rejection: does a caller price reach `sell_spot`?

## Stage map

The anti-mint rule has two layers: the agent-facing schema must not offer a price field, and a caller
that supplies one anyway (raw JSON, legacy alias, direct engine consumer) must be refused before any
quote or cash movement.

Relevant `lat.md` design docs:

- `lat.md/tool-domains.md` → Schema fallbacks, Ignored argument policy.
- `lat.md/tools.md` → Tool contracts and perception.
- `lat.md/events-markets.md` → Markets and prices ("a forged quote cannot move cash").
- `lat.md/error-model.md` → Tool result codes.

## Trace

1. **Provider schema strips price keys.**
   `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (:1400–1420) merges the per-tool
   key list, common handler keys and aliases, then filters `REJECTED_PRICE_ARG_KEYS`
   (input-schema-fallbacks.ts:752–762), which is the union of `IGNORED_SALE_PRICE_ARGS`
   (`src/farmbench/engine/markets.ts`:221–236), `FINISHED_GOOD_PRICE_ARGS`, `PRODUCT_PRICE_ARGS` and
   extra aliases, unless the tool genuinely reads them (`PRICE_ARGS_USED_BY_TOOL`:783–793;
   `sell_spot` is not listed). The generated schema is closed
   (`src/farmbench/tools/registry.ts#fallbackInputSchema`:435–457, `additionalProperties: false`), so
   a schema-driven provider cannot send `priceCents`, `price`, `premiumCents`, `markCents`, etc.
2. **Dispatch validation.** `src/farmbench/runner/tool-validation.ts#validateToolArgs` validates against
   the closed schema and then applies `unsupportedToolArgs` (:134–160). `sell_spot` is a generated
   mutation, so its dispatch schema is the broad markets vocabulary
   (`src/farmbench/tools/registry.ts#validationSchemaFor`:260–279). The broad vocabulary still
   contains price spellings (they come from `ALL_TOOL_ARG_KEYS` /
   `src/farmbench/tools/input-schema-fallbacks.json`), so a raw caller can reach the handler with
   `priceCents`.
3. **Handler rejects.**
   `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` collects
   `IGNORED_SALE_PRICE_ARGS` present in the input (:102–107, :249) and returns
   `{ code: 'INVALID_SALE', data: { rejectionCode: 'CALLER_PRICING_IGNORED', ignoredArgs, field,
   reason: 'spot price is engine-controlled' } }` (:250–261) before the quote is computed and before
   any haul/ledger posting.
4. **Other caller overrides are echoed.** `destination`, `dest`, `venue`, `buyer`, `deliveryDay`,
   `deliveryYearIndex` are reported in `ignoredArgs` (:109–122, :859–864, :952); `enforceDelivery`
   is echoed when it was overridden upward (:861–863).

## What works

- A caller price is **both** stripped from the provider schema and rejected by the handler. It cannot
  reach `settledLotPriceCents`, `sellSpotLot`, or the ledger.
- The rejection names the offending field and the reason, and returns the attempted aliases.
- Other caller overrides are echoed rather than silently applied.

## What is broken or missing

### F12 [Low] Rejection has no enabling tool and is ordered after other gates

The `CALLER_PRICING_IGNORED` payload carries `field`, `reason` and `ignoredArgs` but no
`enablingTool` (markets-tool-sell-spot.ts:250–261), which is the one deliverable the prompt asks the
rejection to name. Because the check runs after the buyer-standing block (:203–217) and the lien guard
(:218–248), a caller that sends both a price and a blacklisted/pledged lot sees `BUYER_SUSPENDED` or
`SALE_REQUIRES_LIEN_RELEASE` and never learns that its price was the other problem. It is still a
pre-settlement refusal, so the anti-mint rule is not weakened.

Fix: either move the price check to the top of the handler (before standing/lien), or include
`attemptedPriceArgs` in every later refusal payload; add `enablingTool: 'sell_spot'` (retry without the
field) or an `unsupportedArgs` array.

### Denylist is not the whole price vocabulary

For `sell_spot`, keys such as `fairPriceCents`, `bidCents`, `basePriceCentsPerHead` or
`priceCentsPerLb` exist in the broad validation vocabulary (verified from
`src/farmbench/tools/input-schema-fallbacks.json` with a read-only Bun probe) but are not in
`IGNORED_SALE_PRICE_ARGS`. They are neither declared by the provider schema (so `unsupportedToolArgs`
skips them) nor read by the handler, so they are silently discarded with no `ignoredArgs` echo. They
cannot change proceeds, but they violate the no-silent-ignore policy the docs state.

Fix: derive the rejected set from one price-like-key authority and echo every supplied price-like key,
or reject unknown price-like keys with `VALIDATION_ERROR`.

## Stage verdict

**Pass on the anti-mint rule; partial on ergonomics and policy.** The price is stripped and rejected;
the error does not name an enabling tool, and the denylist is hand-maintained.
