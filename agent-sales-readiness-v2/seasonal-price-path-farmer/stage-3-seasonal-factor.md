# Stage 3 — Seasonal factor

The persona's edge assumes pre-harvest and harvest pulses are placed into the quoted close on days when the agent actually holds grain.

## What works

- `[src/farmbench/engine/markets.ts#seasonalMarketFactor]` (`markets.ts:337-361`) applies Gaussian pre-harvest (`PRE_HARVEST_PREMIUM = 0.04`, width 45 d) and harvest (`HARVEST_DISCOUNT = 0.1`, width 36 d) pulses via circular day distance; it is applied inside the close at `:424-430`, and pulse ordering is unit-tested (`tests/unit/engine/markets-finance.test.ts:46-53`).
- Profiles are resolved through `[src/farmbench/engine/markets.ts#marketCrop]` (`:520-525`), so `corn_early`/`winter_wheat` aliases share the corn/wheat path.

## What is broken or missing for an AI agent

- Peak days are hard-coded: corn/soy pre-harvest 150 and harvest 225, wheat 85/130 (`markets.ts:180-208`). Catalog harvest windows are Sep 20–Nov 10 for corn (`catalog/data/crops/corn.json:45-52`, ≈ day 263+) and Jul 5–20 for winter wheat (`winter_wheat.json:45-52`, ≈ day 186). The +4% pre-harvest pulse therefore fires ~113 days before corn is harvestable and ~101 days before wheat; the "harvest" pulse is a −10% *discount* centred ~38 days before corn harvest and ~56 days before wheat.
- Opening inventory has no grain (`scenario.ts#INVENTORY:110-137`: diesel, layer ration, bedding, spare parts), and no crop stands exist at start, so a year-1 agent cannot sell into either pre-harvest pulse. Capturing day-150 next year needs ~235 nights of carry at ~0.1%/night bin shrink (`src/farmbench/engine/market-system.ts:257-367`; `[[lat.md/marketing-channels#Elevator and freight]]`), dwarfing a 4% premium.

## How to fix

- Re-anchor `preHarvestPeakDay`/`harvestPeakDay` to each crop's catalog harvest window (derive from `crop.harvest.window` instead of literals) and register the offsets.
- If "sell into the strongest realized close" is the intent, make the harvest term neutral or a premium, and publish a seeded pulse-vs-immediate counterfactual showing a net-cash gain after shrink/friction.

## Evidence

- `markets.ts:180-208,337-361,424-430`; `catalog/data/crops/corn.json:45-67`; `catalog/data/crops/winter_wheat.json:45-67`; `scenario.ts:110-137`; `market-system.ts:257-367`.
- `[[lat.md/events-markets#Markets and prices]]`; probe unrun (EIO), no runtime pulse observation claimed.
