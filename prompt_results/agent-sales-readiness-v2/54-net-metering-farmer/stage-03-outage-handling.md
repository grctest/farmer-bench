# Stage 3 - Outage handling: do `reportGridOutage` and `advancePowerNight` mutate state with economic consequences?

## What the docs intend

`lat.md/land-water.md#Farm utilities`: a bounded outage burns fuel nightly and stops automation until supply returns, with an exhaustion notice on the Night that empties the reserve.

## What the source does

- `reportGridOutage` (`power-system.ts:248-327`) validates `1..MAX_OUTAGE_DAYS` (`MAX_OUTAGE_DAYS = 30`, `power-system.ts:115`), refuses `ALREADY_OUT` unless `extend`, stores `gridUp:false`, remaining days, cause, and re-derives the availability bucket.
- `advancePowerNight` (`power-system.ts:363-436`) decrements the outage, burns `generatorNightFuelLitres` when a generator carries load, prices it with `fuelDeliveryCostCents` (`fuel-pricing.ts:42`, 120 c/L diesel + 15 c/L delivery, bulk discount), posts `utilities` debit / `cash` credit, updates `finance.cashCents`, clears the cause on the last night, and emits `OUTAGE_FUEL_EXHAUSTED` with `enablingTool: 'refuel_generator'`.
- Night wiring: `automation.ts:806` calls `advancePowerNight` after rule evaluation. Storm entries: `events.ts:1152` (`reportStormGridOutage`) and `events.ts:1258` (`reportGridOutage(next, GRID_OUTAGE_DAYS)` for the seeded background roll). `stormOutageDays` (`power-system.ts:448`) maps storm severity to 1..4 days.
- Recovery tools: `refuel_generator` (`tools/registry/infrastructure.ts:730`) and generator purchase (`automation-assets.ts:235` -> `installGenerator`, `power-system.ts:477`).
- `get_power_status` exposes `lowReserveAlert` (`lowGeneratorReserveAlert`, `power-system.ts:816`).

## Assessment

Works: an outage is a real state mutation with a real cash cost and a real automation consequence. Two notes:

1. `report_grid_outage` is an agent-callable tool that takes the grid down on purpose (`operations.ts:834-860`), accepting `days`, `cause` and `extend`. There is no penalty or validation that the cause is real, so an agent can self-inflict an outage (costing fuel and stewardship score). It is not a value leak, but it is a perverse lever worth documenting or restricting to event-driven causes.
2. Export metering survives an outage: `PowerState` export fields are preserved by `reportGridOutage` (spread of `prior`) and settlement refuses with `GRID_DOWN` (`power-system.ts:661`), matching `lat.md/machinery-labor.md`.

Runtime status: not re-probed.
