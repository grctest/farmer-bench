# Stage 1 - Orientation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/operations.ts#operationsToolEntries` power status (960-1010), `src/farmbench/engine/power-system.ts#powerStatusPayload`-style read (`:778`), `src/farmbench/engine/observe.ts#buildObservation`.

## What works

The power status read publishes from state: `power`, `available: powerAvailable(state)`, generator kW and fuel, auto-transfer, switch condition, low-reserve alert, `exportQuote` (exportable kWh, tariff, credit), `gridExportShare`, `settlementDueDay`, `lastExportDay`, outage hazard, last Night executions and `enablingTool: 'settle_power_export'`. The observation and scoring also read power availability (`scoring.ts:1203`).

## What is broken

The status advertises `settle_power_export` as the enabling tool for `standaloneSurplus` (`operations.ts:999-1005`), but that tool settles only `exportMeterKwh`, which nothing credits from a standalone generator (stage 6). The orientation therefore promises a sale path that does not exist.

## Fix

Either label standalone surplus explicitly unsellable, or wire `creditStandalonePowerSurplus` into the export tool.
