# Stage 3 — Outage handling

Outage handling is a real, mutating seam — the v1 "notice-only" suspicion is disproved. `reportGridOutage` writes state, and `advancePowerNight` burns priced generator fuel nightly with a balanced utilities/cash posting and recomputed cash.

## What works

- `reportGridOutage(state, days, cause)` (`src/farmbench/engine/power-system.ts:106-134`) validates 1..30 days and writes a `PowerState` with `gridUp:false`, `outageDaysRemaining`, cause and prior generator settings. Storms ingress through `reportStormGridOutage`/`stormOutageDays` (`:223-258`, event system caller). [[lat.md/events-markets#Events]]
- `advancePowerNight` (`:170-220`) decrements the outage, burns `generatorNightFuelLitres` (`:156-163`) and posts `utilities` debit / `cash` credit using `fuelDeliveryCostCents`, recomputing `finance.cashCents`. The nightly caller is `src/farmbench/engine/automation.ts:371`.
- The `report_grid_outage` tool exposes the mutation and returns `powerAvailable` after it (`src/farmbench/tools/registry/operations.ts:704-725`); `get_power_status` reads the resulting seam (`:731-745`).
- Low-reserve alerts with `enablingTool: 'refuel_generator'` are published (`src/farmbench/engine/power-system.ts:441-479`).

## What is broken or missing for an AI agent

- With no generator installed, an outage has no fuel cost — only automation/herd work stops. The persona cannot avoid or monetize the outage through power sales.
- The outage does not gate manual irrigation (F-03), so the largest power cost continues uninterrupted.
- Export settlement does not check grid state: `settlePowerExport` has no `gridUp` precondition (`power-system.ts:359-439`), so credits can be booked while the grid is down.

## How to fix

1. Apply the power gate to irrigation (F-03).
2. Require `gridUp` (or a metered export allowance) for power-export settlement and document storm impacts on the export meter.
3. Add a fixed-seed scenario that reports an outage and reconciles fuel cash with the observed `outageDaysRemaining`.

## Evidence

`src/farmbench/engine/power-system.ts:106-134,141-220,223-258,441-479`; `src/farmbench/engine/automation.ts:371`; `src/farmbench/tools/registry/operations.ts:704-745`; [[lat.md/land-water#Farm utilities]] Probe unavailable (EIO), see F-10.
