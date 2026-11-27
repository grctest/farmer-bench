# Stage 7 — Milk and block

The persona needs both daily milk output and a sale-blocking gate that reflects withdrawal, SCC and cooler failure. `milkAndBlock` is live on three paths, but the sale path's temperature clamp means the helper's own cold-chain block does not fire there.

## What works

- `milkAndBlock` (`dairy-operations.ts:334-380`) returns `saleBlocked: true` with reasons `WITHDRAWAL`, `SCC`, or cooler-related when the bulk tank is warm. It is called by `registry-livestock.ts:731` during `collect` (the unified milking gate, per comment `:722`), by `livestock-cohorts.ts:981` in the detail tick, and by `registry-livestock-sales.ts:521` at sale.
- `registry-livestock-sales.ts:535-547` maps block reasons to `WITHDRAWAL_BLOCKED`, `SCC_DUMPED` or `COOLER_FAILURE`, so withdrawal and high-SCC milk genuinely cannot be sold.
- `milkAndBlock` also drives `dumpedKg`, so a blocked milking removes saleable volume, not just a label. [[lat.md/livestock#Dairy and processing]]

## What is broken or missing for an AI agent

- At sale, `tankTempC: Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` (`registry-livestock-sales.ts:531`) deliberately prevents the helper's warm-tank block from firing; cold-chain loss is instead handled by `tankDumpShare`/`milkSpoilageShare` at `:722-753`. The helper's own cooler-failure reason is therefore dead on the sale path (though live at collect/detail tick).
- SCC block threshold (>400k, `sccLimit: 400` at `:534`) conflicts with the calibrated rejection tier (≥750k, `calibrated-livestock.ts:135`); see stage 3 (F-03).
- No alert or enabling tool tells the agent which herd caused a block; the result data reports only the averaged SCC.

## How to fix

Pass the real tank temperature to `milkAndBlock` at sale (and rely on it for the cooler gate), align the SCC threshold with the calibration table, and include the offending herd id in block data.

## Evidence

- `src/farmbench/engine/dairy-operations.ts:334-380`; `tools/livestock/registry-livestock.ts:722-731`; `engine/livestock-cohorts.ts:981-991`; `tools/livestock/registry-livestock-sales.ts:521-547`.
- Probe unavailable (F-08). [[lat.md/livestock-systems#Nutrition and growth]]
