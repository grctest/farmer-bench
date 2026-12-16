# Stage 6 - Alerts

## What works (source-verified)

- `waterOpsAlerts` publishes due frost arms (high) and one unresolved frozen-trough alert per herd from the latest check (medium), deduped by herd.
- `thermalReserveForHerd` in the tick computes thermal inputs (tMin/tMax bands, wind chill) and the herd readout surfaces frozen-water alerts with `manage_water_ops` as the enabling tool (`observe-alerts.ts` lines ~1770-1785).
- The work-window and labour status expose the day's outdoor conditions.

## Gaps for an agent

- **The frozen-water alert is reactive**: it exists only after a `checkStockWater` round records a freeze (or after the herd's frozen fraction is stamped). There is no forecast-driven alert before the freeze night (High - the prompt's caveat). Fix: on Night, if the *next* day's tMin will freeze the trough and a herd lacks a heater, emit a proactive alert with `manage_water_ops` and the heater action.
- Heater alerts do not rank herds by expected loss (Low).

## Verdict

**Functional after the fact**; not proactive.
