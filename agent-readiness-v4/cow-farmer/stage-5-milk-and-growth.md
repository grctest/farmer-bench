# Stage 5 — Milk and growth (v4)

## Intended behavior

`lat.md/livestock.md#Dairy and processing` and `prompts/02-cow-farmer.md` §3.5 require `dailyMilkKg`, Wood's curve, component pricing, SCC discounts, `dairyTankTick`/cold-chain failure and `shouldDryOff`; for beef, growth curves and weight classes via `manage_markets bid/weight`.

## Current state

**Works (source-verified, runtime not re-probed).** The calibrated dairy stack is live: `dailyMilkKg` calls `woodLactationYieldLbPerDay` with `calibratedPeakYieldKg()` (`src/farmbench/engine/dairy-operations.ts:53-65`), and `milkSettlementMultiplier` uses Class III base plus component/SCC pricing (`:403-506`). Collect books a ledger-neutral lot; the multiplier is applied once at settlement with spoilage (`src/farmbench/tools/livestock/registry-livestock-sales.ts:548-599`), and tank ambient comes from weather (`src/farmbench/engine/livestock-tick.ts:734-741`) — F5/F18 fixed core. `manage_markets weight` accepts cattle aliases (`src/farmbench/engine/market-rhythm.ts:64-70`, L3 fixed). N3 largely resolved: lactation plateaus at dry-off.

**Broken/missing.** F5 residual: `peakYieldKg: 27` remains in advisory/cohort paths (`registry-livestock-husbandry.ts`, `src/farmbench/engine/livestock-cohorts.ts`) and live dry-off still uses the default 305-day `shouldDryOff` instead of `CALIBRATED_DAIRY.dryPeriodDays`. F6 (still-open): `GROWTH_SPECIES = ['feedlot','swine','broiler']` (`src/farmbench/engine/livestock.ts`) — no `beef_cow_calf`/`dairy_cow` growth curves; feedlot carcass payout is still a 14-day receivable (`src/farmbench/tools/registry/markets.ts`).

## Fix

Replace hardcoded peaks with `calibratedPeakYieldKg()`, call `dairyDryOffDue` in the tick, add cow growth curves via `weightAtAgeKg`, and calibrate purchase vs carcass price/dressing share.

## Verdict

Dairy pricing is live and correct at settlement; dry-off calibration and beef growth remain open.
