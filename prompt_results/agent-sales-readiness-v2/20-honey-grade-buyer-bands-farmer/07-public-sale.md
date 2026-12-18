# Stage 7 — Public sale

**Prompt stage:** call the honey sale tool; confirm the engine-derived quote is used and caller
prices rejected.

**Stage verdict: WORKS for `sell_product` (with dead aliases).** The registered honey sale uses the
engine quote, rejects caller price keys and settles through the ledger. The `manage_bees` sale
aliases are dead ends, and one of them silently ignores its sale flag.

## What the docs intend

- `lat.md/marketing-channels.md` (Marketing channels): every path prices from engine state and a
  failed grade reduces payable cash.
- `lat.md/tools.md` (Tool contracts and perception): `fallbackArgKeysFor` filters caller-price
  aliases so a schema-driven provider can never express a caller `sale_price_cents`.
- `lat.md/tool-plumbing.md` (Bees and apiary): `honeyTradeBlocked` is the shared hold every honey
  outlet calls before cash or inventory moves.

## Traced reality

- Registered sale: `src/farmbench/tools/registry/markets.ts#sell_product` entry (order 52,
  909–1135) delegates livestock products to
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (1077–1082).
- Caller price rejection: `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts` 205–217) is checked at
  518–530 and returns `INVALID_SALE` (`product price is catalog-controlled`) before any pricing.
  The provider schema removes the same keys via `REJECTED_PRICE_ARG_KEYS`
  (`input-schema-fallbacks.ts` 752–762, 1402–1416).
- Engine quote: `livestockProductBaseQuoteCents` reads the catalog `base_price` (223–227), passed to
  `settledLotPriceCents` (678–683); the band premium is applied in `settlementStageMultiplier`
  (1226–1230); the ledger posts at 1487–1497 and cash is read back from the ledger (1504–1507).
- Direct channel: `market-channels.ts#sell_direct` also delegates to the same handler for livestock
  products (1021–1025) and adds the channel premium and labour (1032–1091).
- Apiary aliases: `apiary.ts#invokeApiaryTool` (28–37) runs `honeyTradeBlocked` for
  `sell_honey|sell|trade`, but `manageBeesCore` handles no such actions and falls through to
  `VALIDATION_ERROR` (`registry-livestock-bees.ts` 273–274). `harvest` with `sell: true` is routed to
  `harvestApiaryHoney`, which never reads `sell` and does not list it in `ignoredCallerArgs`
  (`registry-apiary-harvest.ts` 62–66, 241–251).

## What works

- Caller prices are rejected, not echoed, on `sell_product`.
- The engine quote is authoritative; the band and grade stages multiply it once.
- Honey hold/withdrawal is checked at `sell_product` (547–550) and at the alternate outlets
  (`markets.ts` 986–1000; `market-channels.ts` 963–979; `community.ts#neighbourSaleBlock` 383–395).
- `processor` channel books a receivable and a scheduled pickup that settles cash on its due day
  (`market-system.ts#settleProcessingItems` 1136–1173).

## What is broken or missing for an AI agent

- **F8 Dead apiary sale verbs.** `manage_bees action:sell_honey` (and `sell`/`trade`) passes the hold
  check and then fails as an unknown action; `harvest sell:true` harvests but does not sell and
  reports no ignored arg. A text-only agent following the apiary surface can believe it sold honey
  when it only extracted it.
- **F7 `sell_product` disappears on an apiary-only farm.** `LIVESTOCK_ONLY_TOOLS` gates
  `sell_product` on `hasDomain(state,'livestock')` or value-added inventory (`registry.ts`
  1041–1077); `activeDomains` only reports `apiary`/`bees` for colonies (`active-domains.ts` 11–18).
  A farm that sells its herds but keeps bees loses its canonical honey sale tool (though
  `sell_direct` remains).
- **F11e Auction channel has no economics.** `channel: 'auction'` for honey is only a nectar-season
  gate (`registry-livestock-sales.ts` 566–605) and a memo label (1614); it prices and caps exactly
  like spot.
- **F11f Processor pickup for honey is labelled `unit: 'head'`** with a quantity in pounds
  (`livestock-processing.ts#processorPickupFromSale` 510–520, called at
  `registry-livestock-sales.ts` 1438–1455).

## Fix

- Remove the `sell_honey|sell|trade` branch or route it to `harvest` followed by `sell_product`;
  either implement `harvest sell:true` or add `sell` to `ignoredCallerArgs`.
- Admit `sell_product` when `hasDomain(state,'apiary')` is true (the handler already validates the
  product), or split livestock-product sale into its own always-available tool.
- Give the auction channel its own fee/premium or drop it from the allowed list.
- Set the pickup unit from the sold product (`lb` for honey) instead of `head`.

**Evidence:** source-verified; no dispatcher probe was run.
