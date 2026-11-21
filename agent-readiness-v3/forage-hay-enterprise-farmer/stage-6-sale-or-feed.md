# Stage 6 — Sale / home use

Agent goal: sell `hay` lots via public market tools, or feed them through `mix_tmr`/ration; confirm lot consumption is real.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise` says `baleForage` mints an ordinary `hay` inventory lot "so existing ration/feed paths consume it without a parallel feed economy". `lat.md/tool-catalog.md#Markets and logistics` lists `sell_spot`/`sell_product`/`sell_direct` and notes `sell_product` is livestock-only with redirects for crop products. `lat.md/livestock-systems.md#Nutrition and growth` and `lat.md/livestock.md#Herds` describe ration consumption of hay. `lat.md/enterprise-economics.md#Chains and sale paths` and `lat.md/events-markets.md#Markets and prices` require settled-value, grade-aware sales against inventory lots.

## What works now (verified seed 1)

- **S3 FIXED — a real sale tool exists.** `sell_forage` is registered in `src/farmbench/tools/registry/markets.ts:944-1031` (order 51.9, phase M/A/E). It validates `product ∈ {hay, silage}` and a positive `quantityKg`, resolves an inventory lot by `lotId` or product (`979-995`), reads the catalog `base_price` (`:996-1001`: hay 18¢/kg, silage 6¢/kg from `src/farmbench/catalog/data/products/feed.json:165-187`), and settles through `sellSpotLot` (`:1007-1017`, `src/farmbench/engine/markets.ts#sellSpotLot:376-455`). Verified: selling 1,000 kg returned `OK`, `revenueCents: 18000`, cash +18,000¢, inventory lot quantity 201,080 → 200,080, and `valueCents` reduced pro rata. Selling the entire ~197,552 kg lot returned `revenueCents: 3,555,936` with real cash and ledger posting.
- **S3 FIXED for feed paths:** `hay` and `silage` are `RATION_PRODUCTS` / `TMR_COMPONENTS` (`src/farmbench/engine/livestock-ration.ts:24-25,93-95`), and winter ration top-up consumes stored hay/silage FIFO from inventory through `topUpWinterReserve` (`src/farmbench/engine/livestock-nutrition.ts:657-692,701-724`), called from `src/farmbench/engine/livestock-tick.ts:611-636`. So a ruminant herd genuinely debits the baled lot; no parallel feed economy is needed.
- **N1 fixed at settlement:** the alternate instant seam `manage_pasture {action:'cut', forage:'hay'}` (`src/farmbench/tools/registry/field-work.ts#manage_pasture:1085-1148`) mints a `hay` lot that `sell_forage` can now sell too.

## What is broken or missing now (current source)

- **S6a (High, stage 5):** sale price ignores the lab result and quality — `sell_forage` uses catalog base price with `rfv` read from the inventory lot (always 100). A rain-ruined lot booked at 6¢/kg sells for 18¢/kg; a high-RFV lot gets no premium. Caller prices are correctly ignored (`src/farmbench/tools/registry/markets.ts:952`), but grade handling is effectively absent.
- **F4 (Low) — forage lot not synced on sale.** `sell_forage` reduces the inventory lot via `sellSpotLot`, but the matching `ForageLotRecord.quantityKg` and `depleted` flag are never updated (the forage seam is untouched by `src/farmbench/tools/registry/markets.ts:1007-1017`). Verified: after selling the whole 201,080 kg inventory lot down to 197,477 kg and beyond, `manage_forage status` still reports `quantityKg: 201080` and `depleted: false`. `availableForageKg` (`src/farmbench/engine/forage.ts:643-654`) sums inventory quantity, so cover days are right, but provenance/quantity reporting is stale.
- **N1 residual (Low):** two parallel hay-minting seams remain. `manage_pasture cut` bypasses curing, work orders, storage spoilage, lab and provenance; the forage seam is the only one with them. Status/`availableForageKg` covers both only insofar as they share the `hay` product id.
- **`mix_tmr` is not the hay path.** `src/farmbench/tools/registry/inputs.ts#mix_tmr:365-395` accepts only grain/protein/mineral lots and rejects a hay-only mix ("needs at least grain and protein lots"). Hay home-use happens automatically in the winter livestock tick, not through `mix_tmr`; an agent that tries `mix_tmr` with hay gets a validation error. This matches the code but is easy to misread from the design docs.
- **Home-herd caveat (scope):** the seed-1 opening herd is 60 layers (`H-001`), a monogastric species with no hay/silage winter ration, so no hay is consumed on the canonical opening; feeding hay home realistically requires acquiring a ruminant herd (out of the persona's primary scope but allowed "where hay feeds a herd").

## Exact fixes

- Price `sell_forage` from the provenance lot's settled value/RFV (stage 5 fix), e.g. `priceCentsPerKg = max(1, round(lot.valueCents / lot.quantity))` when a `L-FORAGE-...` lot is sold, or apply the stamped `testedRfv`/`qualityPct` multiplier; keep the catalog base as a floor only.
- After `sellSpotLot` in `sell_forage` (`src/farmbench/tools/registry/markets.ts:1007-1028`), update the forage seam lot: when `inventoryLotId` matches, set `quantityKg` to the inventory lot's remaining quantity and `depleted` accordingly via a new exported helper in `src/farmbench/engine/forage.ts` (F4).
- Unify the seams by having `manage_pasture cut` (`src/farmbench/tools/registry/field-work.ts:1085-1148`) delegate to the forage seam (mint a `ForageLotRecord` + work order) or, minimally, label its lot `productId:'hay'` with `storageQuality` so spoilage/lab paths can see it (N1 residual).

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#baleForage:443-504`, `src/farmbench/engine/forage.ts#availableForageKg:643`
- `lat.md/tool-catalog.md#Markets and logistics` → `src/farmbench/tools/registry/markets.ts#sell_forage:947`, `src/farmbench/engine/markets.ts#sellSpotLot:376`
- `lat.md/livestock-systems.md#Nutrition and growth` → `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS:93`, `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve:701`, `src/farmbench/engine/livestock-tick.ts:627`
