# Stage 5 — Shrink and fees

**Question:** trace `elevatorScaleShrink` and `elevatorDryingFeeCents` into the settlement ticket and net cash.

## What the source shows

- `src/farmbench/engine/elevator.ts#elevatorScaleShrink` (L248–287) returns `grossQuantityBu`, `paidQuantityBu`, `shrinkQuantityBu`, `shrinkPct` from the catalog shrink rate above the drying gate; it throws if shrink reaches 100%.
- `src/farmbench/engine/elevator.ts#elevatorDryingFeeCents` (L206–245) charges `quantity × rate × (moisture − gate)` when a per-point rate is supplied, or `quantity × 8` (flat) when it is not.
- `settle_elevator` (`tools/registry/logistics.ts` L1403–2164) computes shrink from the catalog midpoint (L1664–1681) and drying with a **hard-coded `8` c/bu/point** (L1654–1659), crediting any `dryingFeePaidCents` already on the lot.
- Both go to `src/farmbench/engine/markets.ts#sellSpotLot` (L932–1138): `grossRevenueCents = round(paidQuantity × settlementPriceCents)` (L1040), `revenueCents = gross − dryingFeeCents` (L1044), then the ledger postings (`cash`/`crop_sales`, `storage` for drying).
- Other outlets resolve the drying rate differently: `sell_spot` uses the catalog midpoint (`tools/registry/markets-tool-sell-spot.ts` L548–555), the Night limit fill uses the midpoint (`engine/market-system.ts` L1654–1661), and forward delivery uses the midpoint (`engine/marketing-contracts.ts` L1266–1273).
- Catalog (`catalog/data/grain-handling.json`): corn gate 15 / shrink 1.3–1.4 / fee 4–8; soybean gate 13 / shrink 3 / fee null; winter wheat gate 13.5 / shrink **null** / fee null; oats, barley, sorghum, dry bean shrink **null**; canola gate 10 / shrink 1–1.2 / fee 4–6.

## Fixed-seed probe

Seed `1`, 1,000 bu corn at 20%:

| Outlet | Drying fee | Shrink | Paid bushels | Net |
|---|---|---|---|---|
| `settle_elevator` | **40,000 c** (8 × 5) | 67.5 bu | 932.5 | 337,663 c |
| `sell_spot` (evening) | **30,000 c** (6 × 5) | 67.5 bu | 932.5 | 347,663 c |

The same lot, same day, same catalog, same seed pays 10,000 c more drying at the elevator than at spot. For a crop with a null catalog fee (wheat), `settle_elevator` still charges 8 c/bu/point while `sell_spot` falls back to a flat 8 c/bu: a seed-1 1,000 bu wheat lot at 15% paid **12,000 c** drying at the elevator versus **8,000 c** at spot, with `shrinkQuantityBu: 0` on both.

## Verdict

**Live but not one authority.** Shrink really reduces paid bushels and drying really reduces cash (both reconciles, see stage 6). But the drying rate is selected at four call sites with two policies, so the price depends on which tool the agent uses. Scale shrink is also silently zero for five of the nine grain/oilseed profiles because the catalog value is null; the elevator still charges drying on those crops, so wet wheat pays a drying fee and keeps its wet bushels. Barley recovers part of that through the separate `BARLEY_MOISTURE_DOCK_ROWS` dock; wheat/oats/sorghum/dry bean do not.

## Fix

- Add one authority in `engine/elevator.ts`, e.g. `elevatorDryingRateCentsPerBuPerPoint(profile)`, and use it in `settle_elevator`, `sell_spot`, `limitFillHandling`, `marketing-contracts` and `rankHaulDestinations`. Remove the hard-coded `8` at `logistics.ts` L1658.
- Publish a shrink rate for every grain/oilseed profile, or derive it from dry-matter conservation (`shrinkPct = 100 × (1 − (100 − moisture)/(100 − target))`) when the catalog row is null, so wet bushels are never paid in full.
- Add a test that the same lot settles the same drying/shrink cents through every outlet.

## Evidence

Source-verified: `engine/elevator.ts#elevatorScaleShrink`, `#elevatorDryingFeeCents`; `tools/registry/logistics.ts` L1654–1681; `tools/registry/markets-tool-sell-spot.ts` L548–587; `engine/market-system.ts` L1654–1667; `engine/marketing-contracts.ts` L1239–1274; `engine/markets.ts#sellSpotLot`; `catalog/data/grain-handling.json`.
Runtime-probed: seed-1 `settle_elevator` vs evening `sell_spot` on the same 1,000 bu / 20% corn lot.
