# Stage 3 — Reproduction (v4)

## Intended behavior

`lat.md/livestock-systems.md#Genetics and breeding` and `prompts/02-cow-farmer.md` §3.3 require breeding windows, `manage_livestock breed`, sync protocols, embryo transfer, gestation, calving, colostrum and cull decisions to be live.

## Current state

**Works (source-verified, runtime not re-probed).** `buyLivestock` accepts `bred`/`daysBred` (`registry-livestock-sales.ts`); `daysSinceBirth` advances once per Night (`src/farmbench/engine/livestock-tick.ts:399-401`); `breed` defaults `gestationDays` from `BREEDING_WINDOWS[expected].gestationDays` = 283 (`src/farmbench/tools/registry/livestock/livestock-husbandry.ts`-family handler). Night calving calls `advanceGestation`, records a birth, resets daysSinceBirth/lactation/mastitis/SCC and seeds a colostrum reserve (`livestock-tick.ts:965-998`). `parturition`/`calving` is a live `manage_livestock` action; `advanceGestation` is called from `src/farmbench/engine/livestock-breeding.ts`. `get_herd_status` exposes all dairy breeding fields (`foundation.ts#herdStatus`). The adult-purchase crash (N4) that blocked the documented mature-cow route is fixed via `purchaseBirthDate`.

**Broken/missing.** F3 residual: `COLOSTRUM_WINDOW_DAYS = 1`; a two-lactation-in-one-year path (~day 357) is theoretical and unproven. F21: `replacementRate` (`src/farmbench/engine/livestock-genetics.ts`) still has no callers — cull/replacement economics are not derived from it. F5 residual: live dry-off still uses `shouldDryOff(lactationDay)` default 305 rather than the calibrated 60-day period (`src/farmbench/engine/dairy-operations.ts#dairyDryOffDue`).

## Fix

Widen colostrum grace, wire `replacementRate` into replacement planning, and call `dairyDryOffDue` from the tick.

## Verdict

The cow-calf chain is live end-to-end; remaining gaps are grace windows and dead advisory helpers.
