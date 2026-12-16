# Stage 4 - Economics

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` (83), `ENERGY_METER_PROFILES` (94), `ENERGY_CONTRACTED_FLOOR_SHARE` (105), `DIVERSIFIED_RESALE_SHARE` (266), `DIVERSIFIED_DECOMMISSION_SHARE` (268), `ENERGY_GRID_EXPORT_SHARE` (283).

## What works

- Solar: 900,000 c/acre capital, 120,000 c/acre annual contract, 12 kW/acre, PR 0.8. Wind: 1,400,000 c/acre, 160,000 c/acre, 6 kW/acre, PR 0.35. These constants have live callers in the quote, conversion, settlement and status paths (`:181`, `:379`, `:386`, `:646`).
- The decommission obligation is 10% of capital, booked as a real payable, and the structure carries 60% resale.
- Export share 0.5 routes half of metered generation to the export meter instead of the contracted payment, so the same kWh is not paid twice.

## What is broken

`ENERGY_ECONOMICS` is a code literal (provisional), not catalog-backed, while the power tariff is catalog-backed (`catalogPowerPrices`). Two price authorities for the same enterprise.

## Fix

Move the per-technology capital/revenue into the enterprise catalog beside the power tariff, or document why the contract rate must differ from the market tariff.
