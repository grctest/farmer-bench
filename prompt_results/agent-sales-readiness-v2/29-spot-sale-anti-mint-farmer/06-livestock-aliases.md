# Stage 6 — Livestock sale aliases: can a caller smuggle a price through `PRODUCT_PRICE_ARGS`?

## Stage map

The prompt's suspected seam is that `sellSpotLot`'s quote is bypassed on a livestock sale alias by a
caller-supplied price. This stage inspects `PRODUCT_PRICE_ARGS` and every livestock sale outlet that
could carry a price.

Relevant `lat.md` design docs:

- `lat.md/livestock.md` → Herd detail and withdrawal chain.
- `lat.md/tool-plumbing.md` → Livestock sales and processing.
- `lat.md/tool-domains.md` → Schema fallbacks, Ignored argument policy.
- `lat.md/marketing-channels.md` → Unit-aware crop sale routing (the same "caller price is ignored"
  pattern).

## Trace

`src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS` (:206–217) is a
10-key denylist: `price`, `priceCents`, `price_cents`, `priceCentsPerUnit`, `pricePerUnit`,
`unitPriceCents`, `pricePerKg`, `priceCentsPerKg`, `pricePerHead`, `priceCentsPerHead`.

`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (:476) checks it
before any mutation (:517–530): if any key is present it returns `INVALID_SALE` with
`{ field, reason: 'product price is catalog-controlled' }`. The settlement base is then
`livestockProductBaseQuoteCents(product)` from the catalog (:223–227, :677), passed to
`settledLotPriceCents` (:678–683); post-base stages (certification, welfare, honey standing, egg
shell/housing, milk components) are all state-derived (:1226–1245), and the posting is the balanced
`livestockSaleBookValueEntries` (`src/farmbench/engine/livestock-value.ts`:369–444).

Schema side: `PRODUCT_PRICE_ARGS` is folded into
`src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` (:752–762) and filtered out of
generated provider schemas by `fallbackArgKeysFor` (:1400–1420).

Other livestock outlets:

- `cull_livestock` (`registry-livestock.ts`:2719+): caller `priceCentsPerHead` / `priceCentsPerKg`
  are captured only to be echoed in `ignoredArgs` (:2742–2750, :3006–3008); the settled price is the
  engine cull curve / catalog floor (:2781–2810).
- Auction (`registry-livestock-depth.ts`): `bidSpreadFraction`, `reserveCentsPerHead`,
  `commissionBps`, `yardageCentsPerHead`, `shrinkPct` are echoed as ignored (:396–402); bids,
  reserve, commission, yardage and shrink come from `auctionBidsForState` /
  `auctionFeeSchedule` / `AUCTION_RESERVE_FRACTION` / `AUCTION_SHRINK_PCT` (:415–431).
- Buying livestock (`buyLivestock`) prices from the catalog/animal record, not caller fields.

## Probe result (read-only, no engine run)

A Bun read of `src/farmbench/tools/input-schema-fallbacks.json` shows:

- `sell_product`'s provider key list contains **no** price-like key at all.
- The broad validation vocabulary (`raw.all`) does contain `fairPriceCents`, `bidCents`,
  `basePriceCentsPerHead`, `reserveCentsPerHead`, `priceCentsPerLb` and `grossCents`.
- `cull_livestock`'s per-tool list contains `priceCentsPerHead` and `priceCentsPerKg`, which the
  schema filter removes because `PRICE_ARGS_USED_BY_TOOL` does not allow them.

## What works

- No livestock sale alias reads a caller price into its settlement base. The quote/catalog price
  rules, and the caller's value is either rejected (product sale) or echoed (cull/auction).
- The provider schema for `sell_product` offers no price field, so a schema-driven agent cannot even
  attempt it.

## What is broken

### F11 [Low] Hand-maintained denylist narrower than the validated vocabulary

`fairPriceCents`, `bidCents`, `basePriceCentsPerHead`, `reserveCentsPerHead`, `priceCentsPerLb` and
`grossCents` pass dispatch validation for `sell_product` (they are in the broad markets schema), are
not declared in the provider schema (so `unsupportedToolArgs` skips them), and are neither read nor
echoed by `sellLivestockProduct`. They cannot raise proceeds, but they vanish silently, which the
no-silent-ignore contract forbids. The list is also asymmetric: `pricePerKg`/`priceCentsPerKg` are
denied while the pound forms are not.

## Fixes

- Replace the three hand lists (`IGNORED_SALE_PRICE_ARGS`, `FINISHED_GOOD_PRICE_ARGS`,
  `PRODUCT_PRICE_ARGS`) with one exported `PRICE_LIKE_ARG_KEYS` authority consumed by the schema
  filter and every sale handler.
- Echo every supplied price-like key in `ignoredArgs` (or reject with `unsupportedArgs`) so no
  discard is silent.
- Add `pricePerLb` / `priceCentsPerLb` to the set if pound sales stay expressible.

## Stage verdict

**Pass on the anti-mint question.** No caller price reaches the livestock quote; the residual is
policy hygiene, not a mint.
