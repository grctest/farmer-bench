# Stage 1 — Identity, catalog and acquisition (broiler)

Intent: `broiler` distinct from `layer`, batch 300–2,500, 400¢/head, no cash minting.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Catalog entry | source-verified/runtime-probed | `animals.json broiler`: id `broiler`, name `Broiler`, `units:"300-2,500/batch"`, `purchase_price_cents_per_head:400`, feed phases, `daily_manure_kg_per_head:0.03`. |
| Caps live | source-verified | `HERD_CAPACITY_CAPS.broiler=2500` (`registry-livestock-sales.ts:1317`); `HERD_MIN_CAPACITY_CAPS.broiler=300` (`:1332-1337`) with comment that sub-minimum flocks are rejected before mutation; `HERD_HOUSING_CAPS.broiler=2500` (`livestock-constants.ts:52`). |
| Distinct alias | source-verified | `canonicalSpeciesId:1384-1387` maps `broiler/chicken/meat_chicken` → `broiler`; `layer/layers/hen` → `layer` (`:1380-1383`) — no collapse. |
| Purchase debits cash | source-verified | `buyLivestock:1403+` reads catalog price and checks head bounds before mutation. |

## Works / gaps
Acquisition is enforced from published constants. No dispatcher probe run, so tool-level rejection codes are **not re-probed**.

## Fix / regression
Expose min/max in `availableToolsForState` and observation. +: 300-head batch accepted at 120,000¢; −: 299 or 2,501 rejected with specific code and no cash movement.
