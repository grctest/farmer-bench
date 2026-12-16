# Stage 4 - Heated troughs

## What works (source-verified)

- `src/farmbench/engine/water-operations.ts#installTroughHeater(state, herdId, clock)` is a real paid action: it refuses an unknown herd, an already-heated herd (`ALREADY_CONTAINED`), more than 16 heated troughs (`RECORD_CAP_EXCEEDED`) or insufficient cash, then debits `TROUGH_HEATER_COST_CENTS` to repairs/cash and persists the herd id in `heatedTroughs`.
- `checkStockWater` records a freeze-exposure round from real state, and `effectiveWaterHeated` folds the heater state into the husbandry and irrigation reads.
- `waterOpsAlerts` surfaces an unresolved frozen trough per herd and due frost arms.

## Gaps for an agent

- The heater is a binary per-herd asset with no operating cost or failure; a heater never needs power or repair, so the winter rescue is free after installation (Medium).
- No heater capacity/coverage model (16 records globally), so the agent must choose herds blind of expected loss (Low).

## Verdict

**Functional**: heating mutates the water state and is priced at installation.
