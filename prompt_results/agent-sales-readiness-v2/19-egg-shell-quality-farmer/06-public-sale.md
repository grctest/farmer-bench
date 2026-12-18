# Stage 6 — Public sale: does `sell_product` settle the engine quote and reject caller prices?

## What the docs promise

- [[lat.md/marketing-channels.md#Marketing channels]] says every path prices
  from engine state and "a failed grade reduces payable cash rather than just
  relabelling the lot" (marketing-channels.md:7).
- [[lat.md/tool-catalog.md#Tool catalog]] says `sell_product` is exposed once a
  herd exists (tool-catalog.md:21).
- [[lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths]]
  says caller-supplied prices cannot override the settlement (enterprise-economics.md:39-41).

## The tool and the chain

`sell_product` is registered in
`src/farmbench/tools/registry/markets.ts` (markets.ts:909-918). Its handler
normalizes aliases and calls `sellLivestockProduct`
(`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
registry-livestock-sales.ts:476). Availability:
`src/farmbench/tools/registry.ts` admits it when the livestock domain is active
(the opening farm has a layer herd) or value-added inventory exists
(registry.ts:1041-1051, 1053-1078). Phase `M/A/E` (markets.ts:915).

## Caller prices are rejected / echoed

- `PRODUCT_PRICE_ARGS` (registry-livestock-sales.ts:205-217) is checked before
  product resolution; a hit returns `INVALID_SALE`
  `{field, reason: 'product price is catalog-controlled'}` (lines 518-530).
- Quality/standing attestations (`eggPremium`, `eggPremiumPct`, `grade`,
  `qualityGrade`, `buyerStanding`, `tankTempC`, …) are listed in
  `ignoredCallerArgs` and echoed (registry-livestock-sales.ts:487-516).
- The provider fallback schema for `sell_product`
  (`src/farmbench/tools/input-schema-fallbacks.ts`, keys at 297-325, 1401-1420)
  contains no price keys, and the generated schema is closed
  (`additionalProperties: false`, registry.ts:434-464), so a strict provider
  cannot even send them.

## The engine quote

- Base = catalog `base_price` via `livestockProductBaseQuoteCents`
  (registry-livestock-sales.ts:223-227), passed as both
  `marketPriceCentsPerUnit` and `basePriceCentsPerUnit` to
  `settledLotPriceCents` (lines 677-683).
- Grade = `worstGrade([settledLotGrade, apiaryHoneyGrade])` (lines 649-676),
  priced by `qualityAdjustedPriceCents` (market-sale-paths.ts:397-405).
- Then the shell/housing stage (line 1226-1230), welfare
  (line 1228), certification (line 1227) and honey buyer stage.
- Ledger: `livestockSaleBookValueEntries` (livestock-value.ts:369-…)
  books proceeds to `cash` (or `receivables` for a processor pickup), credits
  `inventory`/`livestock`, and posts the margin to `livestock_sales`
  (registry-livestock-sales.ts:1487-1518).

## Unit handling

For eggs the catalog unit is `dozen`, so `unitsPerPriceUnit` = 12 and the
inventory unit is `egg` (registry-livestock-sales.ts:612-615). Quantity is in
eggs and revenue divides by 12 (line 1242-1245). Eggs are minted with unit
`egg` by collection (`registry-livestock.ts:1772-1783`, lot at 1985-2032), so
the filter matches.

## Alternate outlet and its unit hazard

`sell_direct` routes livestock products through the same
`sellLivestockProduct` (market-channels.ts:1021-1025) and adds a channel
premium (market-channels.ts:1032-1055). However:

- A livestock product is accepted by **any** direct channel regardless of
  `crop_ids` (market-channels.ts:539-545).
- `channelSaleUnit` defaults to `bu` for a crop with no override
  (`src/farmbench/engine/direct-channels.ts`, direct-channels.ts:37-42), and
  eggs have no `unit_by_crop` entry in the catalog.
- The capacity counter therefore counts egg units as bushels
  (`directSalesCounterKey(channel, 'eggs', 'bu')`, market-channels.ts:938) and
  the lot guard compares egg lots to a bushel `expectedUnit`
  (market-channels.ts:601-611, 630-639).

## Probe

`--seed 1` play probe: `sell_product {product: eggs, quantity: 12}` was
reachable and returned `INSUFFICIENT_INVENTORY`
`{productId: 'eggs', quantity: 12, availableQuantity: 0}` after one day,
because the opening flock had no drinkable water and laid nothing. It did not
fail on schema, phase or availability.

## Findings for this stage

- **F10 (Low):** `sell_product`'s fallback schema omits `pickupDay` (and
  `schedulePickup`), although the handler reads them
  (registry-livestock-sales.ts:552-565, 1436-1455); `channel: 'processor'`
  still reaches the receivable path, but the pickup day is silently
  `day + 14`.
- **F11 (Low):** the direct-channel egg outlet resolves capacity/units in
  bushels for an egg sale.
- **F8 (Low):** the response's `priceCentsPerUnit` is `settledUnitCents`
  before the shell/housing/welfare stages (registry-livestock-sales.ts:1524)
  and `productQualityMultiplier` (1234-1241) omits housing and welfare, so the
  reported numbers do not reconcile with `revenueCents`.

## Fixes

- F10: add `schedulePickup`/`pickupDay` to the generated fallback or remove
  the unused read.
- F11: resolve `eggs` to unit `egg` in `channelSaleUnit` (or reject livestock
  products on channels that do not declare their unit).
- F8: report the effective per-unit price after every stage and include the
  same stages in `productQualityMultiplier`.
