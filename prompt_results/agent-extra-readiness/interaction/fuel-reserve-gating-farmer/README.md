# Fuel-reserve-gating farmer — audit index

Persona: an AI agent running a fixed-seed (`--seed 1`) season, quoting/ordering fuel via `refuel`, draining tanks through work orders and `end_phase`, then inspecting `get_machinery_status`, `get_inventory` and the ledger. The lens is whether burn, reserve and delivery gate field work and post real cost.

## Overall verdict: MOSTLY WORKS — burn/reserve/delivery are live and charged; two price-authority gaps weaken the economy lever

`machineFuelBurnL` and `FUEL_TANK_RESERVE_L` are consumed by the machinery tick and scheduler gates; `refuel` posts real cash/ledger entries and schedules next-morning delivery priced by `fuelDeliveryCostCents`. Two gaps: the pump path uses `dieselCentsPerL + ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` instead of `fuelDeliveryCostCents`, and `postWorkOrderCosts` prices on-board burns at the base 120¢/L (plus shock multiplier), ignoring the delivered price/bulk discount the agent actually paid.

Evidence classes: **source-verified** and **runtime-probed** (seed-1 Node 26 type-stripping + Bun I/O shim; no Bun binary). No whole-season burn/delivery replay was run.

## Stage documents

`01-orientation.md` … `08-evidence-and-settlement.md`, plus `findings-and-fixes.md`.

## Design docs read

`README.md`; `lat.md/machinery-labor.md#Fuel and logistics`, `#Inputs and upkeep`; `lat.md/scheduler.md#Scheduling loop`; `lat.md/tools.md#Observations`. No `plans/`, `deferred/` or test-doc folders were read.
