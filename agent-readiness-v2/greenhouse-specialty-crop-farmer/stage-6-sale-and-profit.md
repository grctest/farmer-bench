# Stage 6 — Sale and profit: direct/specialty channels and a 365-day payback

**Agent goal:** sell the graded lot through a direct/CSA/food-hub or specialty premium channel and determine whether a fixed-seed season repays structure + postharvest capital and energy.

Intent: `lat.md/marketing-channels.md#Direct channels`, `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/events-markets.md#Markets and prices`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/validity-evidence.md#Baselines`.

## Intended behavior

Direct channels and specialty contracts trade price premiums for labour, standing and documentation constraints (`lat.md/marketing-channels.md#Direct channels`, `#Specialty contracts`); settlement posts real cash (`lat.md/finance.md#Ledger`) and NAV follows the dual-basis rule (`lat.md/scoring.md#NAV and outcomes`). The published reference baseline is "reproducibility evidence, not a profitability guarantee," and the reference-year check enforces no profitability floor (`lat.md/validity-evidence.md#Baselines`).

## Sale tools exposed (all reachable)

| Tool | Phase | Lot id arg? | Quantity arg? | Notes |
|---|---|---|---|---|
| `sell_spot` | E | yes (`lotId`) | yes | Uses `settledLotPriceCents` so grade/quality value reaches cash (`src/farmbench/tools/registry/markets.ts:430-463`); needs drying + `scheduleHaul:true` for wet grain. |
| `settle_elevator` | M/A/E | yes | yes | Requires `storageStructureId === 'elevator'`. |
| `sell_direct` | M/A/E | no — first matching lot by `productId` | yes (`quantity`, default 0) | Channels `direct_csa`, `food_hub`, `direct_local` (`src/farmbench/tools/registry/market-channels.ts:206-630`). |
| `settle_specialty_contract` | M/A/E | yes (required) | yes | IP/malting premium (`src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`). |
| `sell_product` | M/A/E | livestock only | — | Crop products get `redirect:['sell_spot','settle_elevator']`. |

There is no sale tool keyed specifically to a "produce"/"vegetable" grade; postharvest lots keep their original `productId` and are sold through the ordinary crop paths.

## What works now

- **Direct-channel premium/standing/capacity gates are real and reachable.** `directPremiumPct`, `directSalePriceCents`, `directCapacityRemaining`, `directLabourCostCents`, `deliveryWindowStandingDelta`, `directStandingDelta` are live (`src/farmbench/engine/direct-channels.ts`; `lat.md/marketing-channels.md#Direct channels`). Probe: `sell_direct {channel:'direct_csa', crop:'potato', quantity:100}` on a positive-quantity graded lot → `OK`, `priceCentsPerUnit:1434`, `basePriceCentsPerUnit:1243`, standing `70 → 72`, `labourCents:4500`, `revenueCents:143400`, cash increased by 138,900 ¢. `food_hub` adds a certification requirement (`src/farmbench/tools/registry/market-channels.ts:269-292`).
- **`sell_spot` pays settled lot value.** `settledLotPriceCents` treats a lot's book value/grade as authoritative and uses the graded market quote as a floor; caller price overrides cannot mint money (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`).
- **Specialty settlement accepts a grade argument and pays IP premiums when documentation passes** (`lat.md/compliance-trade.md#Specialty contracts and identity preservation`).
- **Grade table coverage is FIXED (v1 G6 partial).** `GRADE_DISCOUNTS` now covers `A`, `B`, `C`, `grade_1`, `malting`, `feed`, etc. (`src/farmbench/engine/market-sale-paths.ts:21-36`), so a graded lot prices differently from an ungraded one on the paths that use the table.

## What is broken or missing now

1. **The graded postharvest lot does not exist — CRITICAL (G2, still open).** After `processHarvestLot`, `quantity: 0` (`src/farmbench/engine/postharvest.ts:227-233`), so `sell_direct` returns `INVALID_SALE`/`INSUFFICIENT_INVENTORY` and `settle_specialty_contract` rejects an empty lot. Probe (seed 1): processed lot `quantity:0`, `sell_direct INVALID_SALE {quantity:0}`. No premium channel ever sees an upgraded lot. See [stage 5](stage-5-harvest-and-postharvest.md).

2. **Direct sale ignores the booked grade premium (G6, still open).** `sell_direct`'s produce arm computes `price = directSalePriceCents(basePrice, channel premium, standing)` and calls `sellSpotLot` with that market-derived price (`src/farmbench/tools/registry/market-channels.ts:516-544`); `sellSpotLot` revenue is `paidQuantity × priceCentsPerUnit` and ignores `lot.valueCents` for payout (`src/farmbench/engine/markets.ts:410,423-435`). Probe: a grade-`A` lot booked at 3,000 ¢/unit sold at 1,434 ¢/unit on `direct_csa`. **Fix:** route `sell_direct` through `settledLotPriceCents` (or pay the processing premium at lot creation).

3. **No fixed-seed season pays back — CRITICAL outcome (G5, still open).** The reference scripted year is **0/3 profitable** on fixed seeds — seed 1 `profitCents: -5549834` (−$55.5k), seed 2 `−5007120`, seed 3 `−4858164` (`docs/reference/scripted-year-baseline.json`); opening NAV is 27,486,000¢. `scripts/check-reference-year.ts` enforces no profitability floor (`lat.md/validity-evidence.md#Baselines`). The protected strategy adds structure + postharvest capital and nightly energy on top of costs that already exceed one field's revenue, with its premium paths inert. **Verdict:** there is no profitable protected-cultivation year on seed 1 under the shipped mechanics; this is an uncalibrated-economics/design decision, not a missing-tool problem (`agent-readiness/implementation-status.md:180-183`).

4. **Capital recovery is structurally impossible in one year (G5, still open).** `buildProtectedStructure` records `resaleValueCents = round(costCents * 0.5)` (`src/farmbench/engine/protected-cultivation.ts:181`) and `buildPostharvestLine` does the same (`src/farmbench/engine/postharvest.ts:156-166`). A $2.4M greenhouse enters NAV at $1.2M, so even a large cash crop would need to earn well over $1.2M plus energy and interest to restore NAV. Structures are also priced per whole-field acre, which makes the cheapest unit unaffordable at the $100k opening (`src/farmbench/engine/protected-cultivation.ts:130-135`). **Fix:** price per covered acre, carry capital at cost in the holding NAV basis (haircut only on forced liquidation), and expose a term-credit lever in `get_profit_levers`. Requires external economic data for defensible replacement values.

## Intent vs reality

- `lat.md/marketing-channels.md#Direct channels` and `#Specialty contracts` describe real, reachable gates; the failure is upstream — no saleable graded lot reaches them, and the direct arm does not pay a booked grade premium.
- Root `README.md:3-7` already says the benchmark is not a proven-playable scored benchmark and crop economics are "intentionally partial and uncalibrated." This audit confirms that warning specifically for protected cultivation.
- `lat.md/validity-evidence.md#Baselines` withholds a profitability floor because the shipped economics do not clear one — appropriate, and it should stay that way until G2 and the economics calibration land.

**Next:** [consolidated findings and fixes](findings-and-fixes.md).
