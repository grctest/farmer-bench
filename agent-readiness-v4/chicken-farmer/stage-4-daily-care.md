# Stage 4 — Daily care (v4)

## Intended behavior

`lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`, and `lat.md/livestock-systems.md` describe feed/water/collect, litter and egg chores, predation controls, bedding and welfare as real daily mutations.

## Current state

**Works.** `manage_livestock collect` is restricted by `DAILY_COLLECT_PRODUCTS` (`src/farmbench/tools/livestock/registry-livestock.ts:183-202`) so layers cannot relabel eggs as spent hens (CF-5). Chores, predation controls and husbandry actions mutate state through their registry entries (`src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/registry/species-husbandry.ts`, `src/farmbench/engine/predation.ts`). Calibrated feed-conversion ratios are live in the tick (`src/farmbench/engine/livestock-tick.ts` via `CALIBRATED_SPECIES_BY_ID`, CF-13). Unique notice ids keep same-day input/chore notices from colliding (`src/farmbench/core/ids.ts#uniqueNoticeId:149`).

**Broken/missing.** CF-19 (Low, still-open): `lat.md/nutrient-herd-detail.md#Reserves and mortality` still documents `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts`) and `reserveCoverageDays` as the live path, but the only caller of `dailyMortality` is `src/farmbench/engine/livestock.ts#mortalityCheck:149`, explicitly labelled a superseded stub at `src/farmbench/engine/livestock-tick.ts:3-5`. The live tick uses its own discipline/cohort/disease/thermal mortality terms. The `productUnitsByProductId` pool is only partially accrued for multi-output species (harmless for poultry; CF-5 residual).

## Fix

Either import `dailyMortality` into `advanceHerdForTick`, or remove the stale re-export and update `lat.md/nutrient-herd-detail.md` to cite the live expression.

## Verdict

Daily care is functional; only a documented-stub mismatch remains.
