# 58 - settlement and evidence

- Status: **works** for forage; no seed revenue to evidence.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/markets.ts#sell_forage`, `advanceForageNight`, `src/farmbench/engine/scoring.ts#collectRawSums` (inventory).

## What works

A fixed-seed 365-day run can cut, bale, test and sell hay: the lab result revalues the lot, the sale moves cash and reduces inventory, and NAV (inventory bucket) drops by the removed book value while cash rises by the settled price. The committed scripted driver calls `sell_forage` (`runner/scripted.ts:1343`), so the path is exercised by reference runs.

## What is broken

There is no seed revenue to show - the seed path is an input cost only (stage 5).

## Fix

Stage 5.
