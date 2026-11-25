# Stage 5 — Milk and growth

## Intent

`lat.md/livestock.md#Dairy and processing`, `lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/events-markets.md#Market report rhythm`, and `prompts/02-cow-farmer.md` §3.5 require a live Wood's lactation curve, component/SCC pricing, dry-off, cold chain, beef growth, weight classes and cattle market bids.

## Surface trace

| Surface | Exposed | Reachable | Functional | Agent can discover/execute? |
|---|---|---|---|---|
| `dailyMilkKg` / Wood's curve | Engine path | Yes | Yes | Live in herd production and per-cow reads |
| Component/SCC settlement | `sell_product milk` | Yes | Partial | Live once; hard SCC dump and tank inconsistencies remain |
| `dairyTankTick` / cooler | Automatic + `manage_dairy` | Yes | **No for reliable warm-weather dairy** | No public capacity upgrade; emergency cool is temporary |
| `shouldDryOff` / `dairyDryOffDue` | Tick + advisory | Yes | Yes | Live tick stops milk at day 245; observation still uses day 305 |
| Feedlot growth | Night tick | Yes | Yes | Live for feedlot; cow-calf/dairy aggregate weight does not grow |
| `manage_markets weight` | Yes | Yes | Advisory-only | Accepts cattle aliases and returns class advice |
| `manage_markets bid` | Yes | Yes | **No for cattle** | Crop-price lookup returns null for cattle |
| Livestock market report | Night pass | Yes | **No for cattle** | `cattle`/`hog` have no market price key, so the report does nothing |

## What works

- `dailyMilkKg` calls `woodLactationYieldLbPerDay` with the calibrated peak (`src/farmbench/engine/dairy-operations.ts:53`; `src/farmbench/engine/calibrated-livestock.ts:143`). Arithmetic-only check: 23,452.6 lb over 305 days, close to the documented 24,500–26,500 lb band.
- Component and calibrated SCC adjustments are live at sale through `milkSettlementMultiplier` (`src/farmbench/engine/dairy-operations.ts:487`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:676`). Collect books catalog value and settlement applies the multiplier once.
- The live tick uses `dairyDryOffDue` and stops production from day 245, implementing the 60-day dry period (`src/farmbench/engine/livestock-tick.ts:646`; `src/farmbench/engine/livestock-tick-helpers.ts:502`).
- Feedlot/swine/broiler aggregate growth uses calibrated FCR and cohort gain ceilings (`src/farmbench/engine/livestock.ts:37`; `src/farmbench/engine/livestock-tick.ts:384`). Arithmetic-only: feedlot 250→650 kg takes 319 days under the live ceiling, inside 365 days.
- Individual-detail growth can evaluate cow curves, but it does not rewrite the aggregate herd weight (`src/farmbench/engine/livestock-detail-tick.ts:253`).

## Broken or missing now

1. **C1 — the default cooler cannot hold temperature in ordinary summer heat.** At 35 C ambient and 3 C tank, passive gain is `(35−3)×0.12 = 3.84 C/tick`; default removal is 1.5 (`src/farmbench/engine/dairy-operations.ts:106`, `src/farmbench/engine/dairy-operations.ts:157`). Net warming is +2.34 C/tick. `service_cooler` restores the same 1.5 capacity (`src/farmbench/tools/registry/animal-care.ts:1331`). `cool_tank` resets to 3 C but the next tick warms again (`src/farmbench/tools/registry/animal-care.ts:1300`). The repository's own test requires 4.1 C/tick to hold 3 C (`tests/unit/engine/w6-livestock-environment.test.ts:53`), but no public tool installs that capacity. Buying `bulk_tank` does not alter the cooler seam.
2. **C1 runtime consequence.** The six-cow seed-1 year had only 40 successful collections, sold 20,595 lb for 744,877 cents, and lost 5,711,902 cents of NAV. Warm-tank failures/dumps recurred in two long warm periods. This was an ordinary paid-feed, used-parlor run; it did not call emergency cooling, but source analysis shows emergency cooling cannot protect the non-interactive Night.
3. **H1 — no lactating purchase.** See Stage 2. The ordinary open-cow route calves around day 284 and gets about 81 days of milk. A near-term `bred:true` purchase can calf early enough for a managed 245-day milk phase, but that is an implicit workaround rather than a production-class acquisition path.
4. **M4 — SCC policy conflicts.** Collect hard-dumps at SCC >400 (`src/farmbench/tools/livestock/registry-livestock.ts:742`), while calibrated settlement only rejects at 750k and applies a penalty at 350–500k (`src/farmbench/engine/calibrated-livestock.ts:191`). Milk between 400k and 750k is discarded instead of discounted.
5. **M4 — the milk-sale temperature branch is unreachable.** `sellLivestockProduct` passes `Math.min(milkTankTempC, 4)` into `milkAndBlock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:521`), so it cannot return `TEMPERATURE`; later code separately applies `tankDumpShare` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:723`). The two gates can disagree in code/result semantics.
6. **M4 — dry-off observation is stale.** `enterpriseAlerts` still calls default `shouldDryOff` (day 305) rather than `dairyDryOffDue` (day 245) (`src/farmbench/engine/observe-alerts.ts:1039`). Production has already stopped for 60 days when the “due for dry-off” alert appears.
7. **H7 — carcass grade is fixed and dressing share is missing from inventory conversion.** `process_livestock` always mints grade `A` (`src/farmbench/tools/registry/animal-care.ts:973`), and `livestockProductLotAmounts` multiplies full live weight by carcass price (`src/farmbench/engine/animal-enterprises.ts:65`). The processor path correctly uses 62% for feedlot (`src/farmbench/tools/registry/markets.ts:1029`), so the same animal is worth 300,931 cents through `process_livestock` versus 186,577 through `send_to_processing`.
8. **M5 — cattle market rhythm is dead.** `MARKET_REPORTS` includes `livestock_on_feed` for cattle/hog (`src/farmbench/engine/market-rhythm.ts:31`), but `advanceMarketRhythmNight` only changes keys already in `market.pricesCents` (`src/farmbench/engine/market-rhythm.ts:103`). No cattle/hog price is seeded. `cashBidCents` is also crop-price-only (`src/farmbench/engine/market-rhythm.ts:137`), so `manage_markets bid` returns null for cattle. `weight` is advice only and never affects sale price.

## Exact fixes

- Make cooler capacity a purchased/installed property: tie `bulk_tank` or a dedicated upgrade to at least the maximum passive gain plus recovery margin; make `service_cooler` restore that installed capacity; require power for active cooling.
- Add validated lactating-dairy purchase state and a first-year dairy reference path.
- Use one SCC policy end-to-end: calibrated discount through 500k, rejection at 750k, with withdrawal/antibiotic rejection separate.
- Pass the real tank temperature into the unified sale gate; remove the clamp or apply only one graded dump path.
- Change dry-off alerts to `dairyDryOffDue`.
- Apply species-specific dressing yields in `livestockProductLotAmounts`, derive carcass grade from weight/condition/health, and use the same valuation in inventory and processor outlets.
- Add cattle/hog market price series and make report steps, cash bids, weight classes and final sale pricing share one state-derived quote.

## Verdict

**Blocked for reliable dairy; partial for beef.** The calibrated milk math is genuinely live, but the cold-chain capacity defect makes warm-weather milk production unreliable. Beef growth is live, while the advertised cattle market rhythm is not.
