# Stage 1 — Identity, catalog and acquisition (feedlot)

Intent: `feedlot` resolves with alias `beef_feedlot`, pen 0–60 head at 120,000¢/head, no cash minting.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Catalog entry | source-verified | `animals.json`: `{id:"feedlot", name:"Feedlot", units:"0-60", housing:"pen", feed:[cattle-grain,hay,silage], cycle:"4-6 mo", products:[graded-carcass,manure], purchase_price_cents_per_head:120000}`. |
| Alias | source-verified | `canonicalSpeciesId:1373-1376` maps `beef_feedlot/feeder_cattle/feedlot_cattle` → `feedlot`. **Nuance:** `parseAnimalCatalog:17-46` has no alias resolution; the alias lives at the tool boundary, not in catalog loading. `beef_feedlot` is also a calibrated species id (`calibrated-livestock.ts:27,52`). |
| Cap | source-verified | `HERD_CAPACITY_CAPS.feedlot=60` (`registry-livestock-sales.ts:1319`), `HERD_HOUSING_CAPS.feedlot=60` (`livestock-constants.ts:54`); no minimum cap entry (0 allowed). |
| Purchase | source-verified | `buyLivestock:1403+` catalog price + cap; unknown species rejected before mutation. |

## Works / gaps
Alias and cap live; no dispatcher probe for over-capacity/unfunded rejection.

## Fix / regression
Clarify in `lat.md/catalog-loaders.md` that aliases are tool-level. +: 60 head debits 7,200,000¢; −: 61 head rejected without cash movement.
