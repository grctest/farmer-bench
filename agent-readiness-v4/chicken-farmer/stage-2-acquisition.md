# Stage 2 — Acquisition (v4)

## Intended behavior

`lat.md/livestock.md` and `lat.md/tool-catalog.md` promise `buy_livestock` for chicks/layers/broilers, `order_input` for feed and bedding, and housing-capacity checks via `checkHousingCapacity`/`HOUSING_KINDS`. `prompts/01-chicken-farmer.md` §4 names `src/farmbench/engine/housing.ts#checkHousingCapacity` and `src/farmbench/tools/livestock/registry-livestock.ts`.

## Current state

**Works.** `buy_livestock` registers a real purchase (ledger, herd, movements) at `src/farmbench/tools/livestock/registry-livestock-sales.ts`; same-day input orders are deduplicated by `src/farmbench/core/ids.ts#uniqueNoticeId:149` applied in `src/farmbench/tools/registry/inputs.ts` (CF-8). Both buy and place paths resolve housing and call `checkHousingCapacity` (`src/farmbench/engine/poultry.ts#placeChicks:239`, CF-11). Adult-purchase birth dates are now invariant-safe: `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843` clamps `bornYearIndex` to `>= 0` and `bornDay` to `[1,365]`, and `registry-livestock-sales.ts:1200` uses it — this post-v3 fix also closes the general adult-buy crash.

**Broken/missing.** No poultry-specific acquisition defect remains. The opening scenario still has no housing structures, so the `checkHousingCapacity` branch is dormant in a default seed-1 run (CF-11 residual, Low): an `enablingTool: 'create_housing'` hint or a seeded coop would make the capacity mechanic visible to an agent.

## Fix (residual)

Seed a default coop in the opening scenario or emit a housing hint when no structure is found.

## Verdict

Acquisition is exposed, reachable and functional; the only residual is observability of the housing cap.
