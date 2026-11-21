# Stage 5 — Welfare and housing

The agent must be able to read and influence welfare bands (which price the carcass premium), choose confinement vs free-range, manage space/heat stress and parasite load, and dispose of dead stock. Design intent: `welfareBand`/`welfarePremiumMultiplier` price welfare, `herdWelfare` aggregates the score, and housing/stocking pressure feeds mortality and condition (`lat.md/livestock-systems#Livestock systems#Welfare and husbandry`, `#Housing and grazing`, `lat.md/environmental-systems#Manure storage and valorization`).

## Intended behavior

- `welfareBand`, `welfareIndex`, `farmMeetsWelfareStandard` and `welfarePremiumMultiplier` define a priced welfare score (`src/farmbench/engine/livestock-welfare.ts#welfareBand`, `#welfarePremiumMultiplier`).
- `checkHousingCapacity` and stocking-pressure helpers bound headcount and price overstocking (`src/farmbench/engine/housing.ts#checkHousingCapacity`, `src/farmbench/engine/housing-grazing.ts#overstockingMortalityUplift`).
- Dead stock compounds nightly until disposed (`src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `lat.md/finance-night#Lifecycle and household`).

## What works now (verified seed 1)

- **The welfare premium reaches cash.** Probe: `send_to_processing` computes `welfare = herdWelfare(state, herd)` and `welfareMultiplier = welfarePremiumMultiplier(welfare.score) * transportMultiplier`, applying it to the payout (`src/farmbench/tools/registry/markets.ts:1398-1403`). A processed herd with `welfareScore: 64` settled at `welfareMultiplier: 1`, and `sell_product('pork')` reported `welfareScore: 64`, `welfareMultiplier: 1`. The v1 claim that welfare "reaches payout" is confirmed.
- `buy_livestock` accepts `housing: 'confined' | 'range'` and stamps it on the herd (`src/farmbench/tools/livestock/registry-livestock-sales.ts:649-664`); range flocks take a health/fox-raid trade-off in the tick (`src/farmbench/engine/livestock.ts`).
- Dead-stock disposal and bedding notices are emitted; `manage_livestock` exposes bedding/disposal actions and a broken-water hint (`lat.md/tool-catalog#Field and animals`).

## What is broken or missing now

- **SP-6 (Medium, STILL OPEN) — pig manure billed at the beef-cow rate in the storage seam.** `calibratedSpecies` maps only layer/broiler/sheep and falls through to `beef_cow_calf` for swine (`src/farmbench/engine/manure-storage.ts:162-166`), so `dailyManureKg` uses 25 kg/head/day (`src/farmbench/engine/calibrated-livestock.ts:56-61`) instead of the catalog 1.5 kg/head/day (`src/farmbench/catalog/data/animals/animals.json:105`) or `SPECIES_LIFECYCLE_BASELINES.swine_finish` (`:44-49`). A manure-storage facility fills ~17× too fast for pigs. v1 F10 confirmed still open. (The per-tick `herd.manureKg` uses the catalog 1.5, so the inflation is specific to the storage/valorization seam.)
- **SP-9 (Medium, STILL OPEN) — housing matrix disconnected from welfare.** The rich `HOUSING_GUIDE_MATRIX` (`src/farmbench/engine/housing.ts:113-192`) is only read by `getHousingGuide`; `herdWelfare` hard-codes space/heat bands and does not consume the matrix or pig-specific space/heat/parasite terms (`src/farmbench/engine/livestock-welfare.ts:81-157`). Housing compatibility is not enforced at purchase — `checkHousingCapacity` gates assignment, not buying (`housing.ts:334-351`).
- **SP-9 (cont.) — `herdDiscipline` early-return.** Heat intake, bunk space, acidosis and piglet-chilling penalties require an active management seam; a plain pig herd (as bought in the probe) gets the quiet result (`src/farmbench/engine/livestock-husbandry.ts:121`). Probe: health fell to ~82 on the first feed and recovered with water, but no heat/bunk/creep penalties were exercised because no `feedLot`/`creepZoneWarmed` seam was set by the purchase.
- **v1 F15 status:** still open — housing matrix disconnected and no pig-specific welfare inputs, as above.

## Exact fixes

1. Map `swine → 'swine_finish'` in `calibratedSpecies` (`src/farmbench/engine/manure-storage.ts:162-166`), or read `animal.daily_manure_kg_per_head` from the catalog directly; add a test asserting a 40-head swine herd generates 60 kg/day in the storage seam.
2. Consume `HOUSING_GUIDE_MATRIX` in `herdWelfare` and add species-specific space, heat-stress and parasite terms; enforce species→housing compatibility at `buyLivestock` time, not only at assignment.
3. Provide default bunk/trough/creep values for all herds and remove the all-or-nothing early return in `herdDiscipline` (`livestock-husbandry.ts:121`), keeping enhancements additive so standard hashes stay stable when no seam exists.
