# Stage 1 - Orientation: wool, fish and carcass lots with grade and dressing yield before sale

## What the loop needs

Before selling, the agent should see each animal-product lot with its grade and the value basis (dressing yield for carcass sales), so it can choose the outlet.

## Source trace

- Saleable lots (`src/farmbench/engine/observe-views.ts:860-951`): grade, quantity, unit, quote, enabling tool.
- Fish ponds: `src/farmbench/engine/observe.ts:3818` publishes the pond grade from `fishGrade`; `get_fish_pond_status` (`src/farmbench/tools/registry/crop-animal-expansion.ts:697-735`) publishes pond status and the published grade multipliers, fish price and economics.
- Wool: the lot grade is stamped at clip (`src/farmbench/engine/livestock-husbandry.ts#applyWoolClip:2098-2113`); the animal-care result reports `woolLb`.
- Carcass: the processor payout basis string and grade are produced inside the sale (`src/farmbench/tools/registry/markets.ts:1658-1697`, `1968-1972`); `carcassGrade` and dressing share are not projected into observation beforehand.

## What works

Lot grades are visible for wool and fish, and fish pond status is a rich pre-sale readout including the grade-multiplier table.

## What is broken or missing

Carcass grade and dressing yield are not observable before the processor sale, so the agent cannot compare the processor, auction and product outlets on a stated basis (F-21-06).

## Fix

Publish `carcassGrade`, `dressingShare` and `payoutPerHead` for a herd in `get_herd_status` using the same `calfCullGrade`/species grade helpers the sale uses.
