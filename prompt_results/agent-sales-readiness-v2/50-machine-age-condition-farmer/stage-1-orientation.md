# Stage 1 — Orientation

The agent needs engine hours, condition and full-condition value before a repair/sale decision. Current source exposes these through `get_machinery_status` and the `sales.assetSales` slice, though the base `infrastructureView` still carries only a subset.

## What works

- `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:239-300`) returns `condition`, `engineHours`, `hoursUntilService`, `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `estimatedAgeYears` and `conditionAtResaleCents` (`:242-299`).
- `buildSalesObservationSlices` publishes `assetSales.machines` with `quoteCents = machineSaleQuoteCents(machine)` and `bookCents = machineBookValueCents(machine)` plus `enablingTool:'sell_machine'` (`src/farmbench/engine/observe-views.ts:810-822`), attached to `sales` (`observe.ts:1216,1249`).
- `get_upkeep` and `get_machinery_status` also surface `dueInHours`/`maintenanceScheduled` (`:245-247`), so the agent can plan repairs.

## What is broken or missing for an AI agent

- **`buildObservation.infrastructure.machines` is still thin**: only `machineId`, `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours` (`observe-views.ts:1075-1084`). An agent reading only the main observation cannot see hours/condition/full basis.
- **No age-depreciation breakdown.** The status tool returns `estimatedAgeYears` but not the 4%/year factor or the `appraisalResaleCents` age/haircut terms, so the agent cannot see how age moves the quote.
- **No valuation read tool.** There is no `get_machine_valuation`; the agent must call `get_machinery_status` or the asset-sales slice. [[lat.md/tool-catalog#Tool catalog#Machinery and labor]]

## How to fix

- Fold hours, condition, `resaleValueCents`, `fullConditionValueCents`, `estimatedAgeYears` and `saleQuoteCents` into `infrastructureView.machines` (`observe-views.ts:1075-1084`) so one observation read suffices.
- Add an `ageDepreciationPct`/`wearCents` breakdown to `assetSales.machines` and a read-only `get_machine_valuation` tool with a `machineId` key.

## Evidence

Source-verified: `tools/registry/machinery.ts:239-300`; `observe-views.ts:810-822,1075-1084`; `observe.ts:1216,1249`. Runtime probe unavailable (F-08).
