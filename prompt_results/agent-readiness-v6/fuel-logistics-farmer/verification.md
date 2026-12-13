# Verification - method and limits

- Read every non-test Markdown file directly under `lat.md/` (58 files) plus root `README.md` and `CHANGELOG.md`; did not read `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/`.
- Traced `refuel`, `order_input`, `get_machinery_status`, `get_input_market`, `get_supply_shocks` and `get_action_capacity` through their registry entries and handlers.
- Followed `fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`/`fuelBulkDiscountRate`/`fuelDeliveryCostCents`/`fuelLotExitGate`, `machinery.ts#dieselQuoteCentsPerL`/`machineFuelBurnL`/`machineWeightFuelUpliftPct`/`fuelBurnAgainstReserve`/`lowFuelReserveObservation`/`refuelTank`/`YARD_TANK_CAPACITY_L`/`FUEL_TANK_RESERVE_L`/`deliveredFuelPriceCentsPerL`/`fuelConsumptionPosting`, `machinery-logistics.ts#refuelToolEntry`/`consumeDiesel`/`persistedFuelGrade`/`scheduleFuelDelivery`/`orderYardFuel`, `machinery-system.ts#deliverDueFuel`, `scheduler/index.ts#postWorkOrderCosts`, `supply-shocks.ts#supplyShockPriceMultiplier`/`rationedSupplyQuantity`, `input-market.ts` delivery path, the opening scenario fuel stamp and `assertStateInvariants`.
- Re-derived FG-1 by matching the delivered-lot shape against `persistedFuelGrade` and the `refuel` refusal branch; re-checked prior F1/F2/F3 at their current owners.
- No `bun test`, no full check chain, no `lat check`, no app run, no dispatcher probe, no live provider. Runtime behaviour is **not re-probed**.
- No fixed seed was set because no run was executed; ruleset `realism_v1`, canonical `standard` opening and 365-day horizon are recorded for a future probe.
- No EIO or mount error was encountered.
- Evidence classes: source-verified only; prior audit ids are historical leads re-checked in source.
