# Stage 6 — Sale or home use

Agent goal: sell surplus `hay` lots through public market tools, or feed them to the home herd; confirm lot consumption is real.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise`: `baleForage` mints an ordinary `hay` lot "so existing ration paths consume it without a parallel feed economy". `lat.md/tool-catalog.md#Markets and logistics`: `sell_product` is livestock-only and crop products get a validation reject with `redirect: ['sell_spot','settle_elevator']`; `sell_spot` settles an explicitly graded lot by id (`src/farmbench/engine/markets.ts#sellSpotLot`). `lat.md/livestock-systems.md#Nutrition and growth` lists `hay` in `TMR_COMPONENTS`; `lat.md/livestock.md#Herds` covers the home herd; `lat.md/enterprise-economics.md#Chains and sale paths` says sale paths pay settled lot value.

## What works now (verified on seed 1)

- Baling genuinely mints a `hay` inventory lot with `storageQuality` and category `feed` (`src/farmbench/engine/forage.ts:398-422`).
- An alternative instant seam exists: `manage_pasture {action:'cut', forage:'hay'}` mints an ordinary `hay` lot from standing pasture using the catalog base price and a maturity factor (`src/farmbench/tools/registry/field-work.ts:926-975`). Probe: day-1 assignment of 40 acres plus a cut minted `L-PASTURE-0-1-5` with 48,000 kg valued 864,000¢.
- `sell_spot` lot-id settlement works for catalog crops (`src/farmbench/engine/markets.ts#sellSpotLot`), and `hay` is a catalog feed product (`src/farmbench/catalog/data/products/feed.json:149`, base price 18¢/kg).
- `hay` is listed in `TMR_COMPONENTS` (`src/farmbench/engine/livestock-ration.ts:92`), and winter hay/silage debits are real for ruminant herds (`src/farmbench/engine/livestock-tick.ts:513-552`).

## What is broken or missing now (current source)

- **S3 (still-open, Blocker): no usable sale path for a `hay` lot.** Verified on seed 1 with a minted hay lot in the evening phase:
  - `sell_spot {crop:'hay', quantity:100}` → `INVALID_SALE {"reason":"no current spot quote is available"}`; adding `lotId` does not help because the quote check runs first (`src/farmbench/tools/registry/markets.ts:197-212`). `marketPrice('hay')` is 0 (`src/farmbench/engine/markets.ts#marketPrice` at :316-318; no `hay` key in `catalog/data/markets/markets.json`) and `hay` is not a crop, so the catalog base-price fallback at `:201-205` does not fire.
  - `sell_product {product:'hay', quantity:100}` → `UNKNOWN_ID {"productId":"hay"}`. The redirect guard requires `catalogProduct === undefined` (`src/farmbench/tools/registry/markets.ts:986`, `:995`), but `hay` **is** a catalog product, so the crop redirect at :997-1007 never fires and the request falls into the livestock-only path at :1021.
  - `sell_direct {crop:'hay', channel:'csa'}` → `UNKNOWN_CHANNEL`.
  - `mix_tmr` has no hay slot: component slots are only `grainLotId`/`proteinLotId`/`mineralLotId` (`src/farmbench/tools/registry/inputs.ts:335-337`). Probe: passing a hay lot everywhere → `VALIDATION_ERROR {"grainShare":0,"reason":"grain must be 40-85% of the mix by weight"}`.
- **N1 (new, Medium): both hay seams dead-end.** The `manage_pasture cut` workaround mints a hay lot but that lot is equally unsellable (`sell_spot`/`sell_product`/`sell_direct` all reject it), so there is no settlement route regardless of how the hay was produced. `settle_elevator` is bushel/grain-only and is not a hay route.
- **Feed-home path is dead for this persona:** the opening herd is 60 **layers** (poultry), not ruminants. Winter hay debits in `src/farmbench/engine/livestock-tick.ts:513-552` use `winterRationForHousing`, which yields stored hay/silage only for ruminant species (beef/dairy/sheep/feedlot), so the baled hay lot is never consumed. `forageCoverDays` counts hay in inventory regardless of whether any herd can eat it.
- Quality/lab results are not used by any sale path (`testedRfv` is never read outside the status view — see stage 5).

## Exact fixes

- Add a hay sale route. Minimal: in `src/farmbench/tools/registry/markets.ts#sell_spot`, when `crop` is `hay`/`silage` (or `lotId` resolves to such a lot), quote from the product catalog `base_price` (18¢/kg, 6¢/kg for silage) and settle by lot id through a `sellSpotLot`-equivalent posting, applying `qualityPct`/`testedRfv` as a price multiplier. Alternatively add a `sell_forage` action to `manage_forage` that consumes the provenance lot and its `hay` inventory lot.
- Broaden the `sell_product` redirect at `src/farmbench/tools/registry/markets.ts:980-1007` to also cover inventory lots whose product id is a feed/forage product, so it returns `VALIDATION_ERROR` with `redirect` rather than `UNKNOWN_ID`.
- Add a `hayLotId`/`quantityKg` component to `mix_tmr` (`src/farmbench/tools/registry/inputs.ts:335-337`), or a `manage_livestock {action:'feed_hay'}` action that debits a hay lot into a herd's `feedReserveKg` and integrates with `evaluateRation`/`TMR_COMPONENTS`.

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#baleForage`
- `lat.md/tool-catalog.md#Markets and logistics` → `src/farmbench/tools/registry/markets.ts#sell_spot`, `#sell_product`
- `lat.md/livestock-systems.md#Nutrition and growth` → `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS`, `src/farmbench/tools/registry/inputs.ts#mix_tmr`
- `lat.md/enterprise-economics.md#Chains and sale paths` → `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`
