# Stage 1 — Identity, catalog and acquisition (beef cow-calf)

Intent: `beef_cow_calf` distinct from `feedlot`/`dairy`, 6–40 head at 150,000¢/head, cash debited.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Catalog entry | source-verified | `animals.json`: `{id:"beef_cow_calf", name:"Beef cow-calf", units:"6-40", housing:"pasture + hay barn", feed:[...hay,silage,mineral-mix], cycle:"283 d gestation", purchase_price_cents_per_head:150000}`. |
| Caps live | source-verified | `HERD_CAPACITY_CAPS.beef_cow_calf=40` (`registry-livestock-sales.ts:1318`); `HERD_MIN_CAPACITY_CAPS.beef_cow_calf=6` (`:1335`); `HERD_HOUSING_CAPS` mirror (`livestock-constants.ts:53`). |
| Distinct choice | source-verified | `canonicalSpeciesId:1368-1376` maps `beef/beef_cow/beef_cow_calf` → cow-calf and `beef_feedlot/feeder_cattle/feedlot_cattle` → feedlot; `dairy/dairy_cow` → dairy_cow (`:1377-1379`). |
| Purchase | source-verified | `buyLivestock:1403+` uses catalog price, rejects unknown species before mutation. |

## Works / gaps
Caps and alias separation live; no dispatcher probe for out-of-range/unfunded rejection.

## Fix / regression
Expose min/max and price in `availableToolsForState`. +: 6 head debits 900,000¢; −: 41 head rejected without cash movement.
