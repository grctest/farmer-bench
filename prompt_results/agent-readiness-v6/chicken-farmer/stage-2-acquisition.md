# Stage 2 - Acquisition

Question: does `buy_livestock` for `layer`/`broiler` and aliases return a real herd id and
starter reserves, with cash and housing caps enforced?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Tool | `buy_livestock` | speciesId/species, head/headCount, housing, housingId, facilityId | `src/farmbench/tools/livestock/livestock.ts:106-115`; `registry-livestock-sales.ts:1854-1990` | source-verified |
| Species alias | canonical id | `canonicalSpeciesId` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1719-1724`, `:1874-1878` | source-verified |
| Min flock | broiler 300, layer 1 | `HERD_MIN_CAPACITY_CAPS` | `registry-livestock-sales.ts:1692-1697`, `:1882-1892` | source-verified |
| Species cap | 1500 layer, 2500 broiler | `HERD_CAPACITY_CAPS` | `registry-livestock-sales.ts:1675-1690`, `:1911-1935` | source-verified |
| Housing structure | optional `housingId` | `checkHousingCapacity` | `registry-livestock-sales.ts:1925-1945`; `src/farmbench/engine/housing.ts` | source-verified |
| Cash | price/head + starter feed | `INSUFFICIENT_FUNDS` with enabling tool | `registry-livestock-sales.ts:2036-2090` | source-verified |
| Starter reserves | 3 days feed + water | `PURCHASE_STARTER_RESERVE_DAYS = 3`; `feedReserveKg`, `waterReserveL` | `registry-livestock-sales.ts:1700`, `:2040-2050`, `:2240-2250` | source-verified |
| Purchase age | layer 126, broiler 0 | `SPECIES_GROWTH_CURVES[...].daysToMarket` | `registry-livestock-sales.ts:1992-2028`; `src/farmbench/engine/livestock-growth.ts:51-69`, `:123-136` | source-verified |
| Herd merge | one herd per species | existing herd index | `registry-livestock-sales.ts:2098-2110`, `:2190-2210` | source-verified |
| Caller age flags | ignored | `ignoredPurchaseArgs` | `registry-livestock-sales.ts:1950-1965` | source-verified |

## What works

- Both species are purchasable by canonical id or alias, with the advertised minimum flock size (broiler 300) and species caps enforced before any ledger mutation.
- The purchase is priced from the catalog `purchase_price_cents_per_head` (350c layer, 400c broiler), charges starter feed at the nominal feed value, and refuses with `INSUFFICIENT_FUNDS` naming `borrow_operating_line`.
- Starter feed and water reserves are written onto the new herd, so day-1 care is covered.
- A layer is bought at point of lay (126 days) by the growth curve, never by a caller age flag; ignored age flags are echoed.
- Housing capacity is checked against the optional structure and the species cap.

## What is broken or missing

- **Starter water is free.** `starterWaterL` is granted to the herd but only `starterFeedCostCents` enters `totalCostCents` (`registry-livestock-sales.ts:2040-2062`, `:2244-2248`). Feed is charged, water is not - a small inconsistency in acquisition pricing.
- **One herd per species.** Buying more birds merges into the existing herd (`existingIndex >= 0`), which is convenient but means the agent cannot run two independent layer cohorts with different housing or registration; the whole flock shares one `poultryCycle`.
- **No purchase-time prophylaxis or quarantine requirement.** A bought flock enters the farm with no standstill or health screen; disease state comes from the tick, not the purchase. This may be intended but is not disclosed in the acquisition result.
- **Housing is optional.** With no `housingId`, the species cap (1500/2500) governs and `placeChicks` later reports `HOUSING_FULL` without the structure check; the flock can be bought without a coop even though placement will need one.

## Verdict for this stage

Functional for the basic purchase; the free starter water and the optional housing are localized inconsistencies.

## Fixes

1. Charge `starterWaterL` at a published water basis, or document water as free.
2. Return the merged herd id and the pre/post head in the purchase result so the agent can see a merge.
3. Require a housing id (or create a default coop) for poultry purchases, or return the `create_housing` hint at purchase time.

## Regression scenarios

- Positive: buying 300 broilers charges `300 x 400c + feed`, returns a herd id and reserves, and the herd has 3 days of feed/water.
- Negative: buying 299 broilers is refused with `BATCH_BELOW_MINIMUM`; buying beyond 2500 is refused with `HOUSING_CAP_EXCEEDED`.
