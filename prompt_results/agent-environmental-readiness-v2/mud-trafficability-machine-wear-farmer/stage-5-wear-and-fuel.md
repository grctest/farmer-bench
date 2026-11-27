# Stage 5 — Wear and fuel

**Question:** does muddy or frozen work add real wear and fuel burn (`applyMachineWear`, `machineFuelBurnL`)?

## What works — this is the strongest part of the lens

- `MachineWearInput` now carries an optional `MachineWeatherContext` (`src/farmbench/engine/machinery.ts:143-147`), and `weatherWearMultiplier` (`:95-118`) publishes a bounded multiplier: mud 2.5×, frozen 1.6×, forced work ×1.5. `terrainFuelUplift` (`:121-140`) publishes 15% mud, 5% frozen, +10% forced.
- `applyMachineWear` (`:175-198`) multiplies base wear by the weather multiplier and persists `mudWorkHours` / `weatherWearDeltaPct` only when the multiplier exceeds 1.
- The context is derived from **real field state**, not constants: `machinery-system.ts#workWeatherContext` (`src/farmbench/engine/machinery-system.ts:96-139`) reads `soil.waterMm / soil.fieldCapacityMm`, `soil.temperatureC`, and `soilTrafficabilityReason`; the live machinery tick passes it to wear and fuel (`:173-201,231,248`), and `workOrderFuelBurnL` passes it to fuel (`:438-453`).
- The scheduler prices forced work separately: `forcedWorkWeatherContext` (`scheduler/index.ts:1122-1144`) builds the same soil context, `postWorkOrderCosts` (`:1155-1194`) posts fuel to `fuel` and wear to `repairs` with a balancing `cash` credit, and the per-order settlement multiplies wear by `weatherWearMultiplier` and burn by `terrainFuelUplift` via `workOrderFuelBurnL` (`:1499-1521`).

## What is broken / missing for an agent

- The mud threshold is `waterFraction >= 0.85` where `waterFraction = waterMm / fieldCapacityMm` (`machinery.ts:75,106-109`), while the trafficability block uses 95% plant-available water. A field can be blocked with no forced work (no wear debit) and can be worked "muddy" well before it is blocked. The two curves are not calibrated to one another, so the agent cannot predict the extra cost from the trafficability readout.
- Cold work wear in the machinery tick uses `wearFactor = freezing ? COLD_WEAR_MULTIPLIER (2) : 0.5` with `freezing` from calendar-aware `isFreezingSeason(day, weather.temperatureC)` (`machinery-system.ts:180,217`), which stacks with `weatherWearMultiplier`'s frozen 1.6×. The combined multiplier is undocumented in tool output, so the quoted cost of forced winter work is opaque.

## How to fix

Publish a single `mudWorkCostPreview` helper returning `{ wearMultiplier, fuelUplift, expectedCents }` from the same `MachineWeatherContext`, call it from `createOperationWorkOrder`/the planting and harvest work-order tools, and include the preview in the `FIELD_NOT_TRAFFICABLE` and forced-override result data. Align the mud threshold to `plantAvailableWaterFraction` used by `isTrafficable`, and document the cold × forced stacking in `lat.md/machinery-labor.md#Machinery wear`.

**Docs:** `lat.md/machinery-labor.md#Machinery wear`, `#Fuel and logistics`; `lat.md/scheduler.md#Capacity`.
