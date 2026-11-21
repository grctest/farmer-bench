# Stage 2 — Capital

This stage covers acquiring and keeping the equipment that performs sold field work: `buy_machine`/`lease_machine`, the fuel tank and bulk buys, `schedule_maintenance`, and `manage_shop` parts/repair jobs. Intent is in `lat.md/machinery-labor.md#Machinery wear`, `#Fuel and logistics`, `#Acquisition and auctions`, and `#Shop, parts and preventive maintenance`.

## Intended behavior

- Machines can be bought or leased, wear accumulates, and condition/resale scale from a stable basis (`lat.md/machinery-labor.md#Acquisition and auctions`, `src/farmbench/engine/equipment-acquisition.ts#buyMachine`:7).
- Fuel has tank capacity, reserve, bulk discounts and delivery cost; maintenance and shop jobs restore machines through the real repair model (`lat.md/machinery-labor.md#Fuel and logistics`, `#Shop, parts and preventive maintenance`).

## What works now

- `buy_machine` is live and functional (`src/farmbench/tools/registry/machinery.ts#buy_machine`:220). Seed-1 probe: buying `utility_tractor_75` created `M-11`, cost 2,800,000¢, cash 10,000,000 → 7,200,000, machine count 10 → 11. The canonical opening gifts the fleet (see below).
- `lease_machine` (machinery.ts:589) and `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts`) are registered. `refuel` probe: 500 L at a 2% bulk discount cost 66,150¢ (`discountCents:1350`, `source:'delivery'`, yard-tank delivery due day 2), so bulk pricing and the yard-tank seam are real (`lat.md/machinery-labor.md#Fuel and logistics`).
- `schedule_maintenance` is registered and functional (`src/farmbench/tools/registry/machinery.ts#schedule_maintenance`:545) but phase-gated to Evening (`phase:'E'`); calling it in the morning correctly returned `PHASE_NOT_ALLOWED`, which is a phase-planning requirement, not a defect.
- `manage_shop` (order/due/open/complete/status) mutates real parts and repair-job state through `src/farmbench/engine/shop.ts#orderParts`/`#openRepairJob`/`#completeRepairJob` (`src/farmbench/tools/registry/shop.ts`:22-105). Probe: `manage_shop action=status` returned `{parts:[],jobs:[],bayHours:16}`; wrong verb (`order_parts`) correctly returns `VALIDATION_ERROR` — the available verbs are `due`, `order`, `open`, `complete`, `status`.
- `get_action_capacity` reports state-derived slots (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`:55): probe morning returned `crew:1`, `machines:10`, `trucks:1`, `availableCrewHours:5.66` — so buying kit or hiring crew raises binding capacity (`lat.md/scheduler.md#Crew capacity caveat`).

## What is broken or missing now

- **No service-operator opening.** The canonical opening builds ten machines unconditionally from `catalog.equipment.starting_fleet` (`src/farmbench/engine/scenario.ts`:312) and $10,000,000 cash (probe). `ScenarioDef` has no fleet/opening field (`src/farmbench/runner/scenario-library.ts#ScenarioDef`:26-45); the `custom-hire-operator-year` scenario (`:88`) only selects `difficulty:'standard'`, so it inherits the same ten machines. Capital payback for a business that should start with 1–2 machines cannot be measured (F13, still-open).
- **Equipment financing is provisional.** `PROVISIONAL_EQUIPMENT_LOAN_RATE_BPS = 800` and a 365-day term are hard-coded in `machinery.ts:48-49`; `leaseMachineCostCents` (`equipment-acquisition.ts#leaseMachineCostCents`:46) is a plain multiplication with no catalog-backed terms. Leasing is reachable but not calibrated to a lender product.
- **No custom-work-specific capital seam.** `post_custom_offer` requires no equipment gate, so a job can be recorded with no machine, no fuel and no wear posted by the revenue tool (the cost inputs are caller-supplied; see stage 5 and NEW-1).

## Exact fixes

1. Add a `custom_hire_operator` opening with 1–2 machines and reduced cash, selectable through run config/scenario (extend `ScenarioDef` with an `openingId` and route through `buildOpeningState`), then measure payback against that capital base (F13).
2. Source lease rate/term from `CALIBRATED_LENDERS` (`src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS`) instead of the provisional constants at machinery.ts:48-49.
3. Require an owned/available machine (or an explicit `hire_contractor` booking) before `record_ancillary_income` settles a custom job, and derive fuel/wear cost inputs from machine state rather than trusting the caller (ties F8/F2 to capital).
