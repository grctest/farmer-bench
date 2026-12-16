# Stage 7 — Decision effect

Question: does the fresher, tighter reading change a work order or a settled outcome?

## What works

- A fresh price signal shifts a spot sale price inside `ADVICE_SALE_PRICE_CAP_BPS` (1%) through `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier`, consumed at `src/farmbench/tools/registry/markets-tool-sell-spot.ts` line ~703. Basis and HTA signals are clamped and applied at `src/farmbench/engine/marketing-contracts.ts` (lines ~729–826).
- Storm signals can block a work order (`LIGHTNING_WINDOW`) and frost reads can block harvest (`FROST_RISK`) in `src/farmbench/tools/registry-work-orders.ts`.
- Scouting fidelity feeds spray-threshold decisions (`src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`).

## What is broken or missing

- The decision effect is bounded and often binary (a 1% price cap, a boolean gate), so a modest noise reduction may not flip any decision; nothing measures whether it did (Stage 8).
- Weather signals from non-weather sources cannot reach the gate at all (F1).

## Evidence

- Source-verified: sale and work-order consumers listed above.
