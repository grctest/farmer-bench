# Stage 1 - Orientation before decisions

Persona move: on day 1 the agent asks "what is my power state, is there an outage, and can I earn anything from export before I commit capital?"

Docs consulted: `lat.md/land-water.md#Farm utilities`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Observation and memory`, `lat.md/enterprise-economics.md#Final energy settlement guards`, `lat.md/scoring.md#NAV and outcomes`.

## What works

- `buildObservation` projects a live `infrastructure.power` block whenever the power seam exists: `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `generatorKw`, `autoTransfer`, `installedAutomationLoadKw`, `generatorReserveHours` and the paused-automation list with its asset ids - `src/farmbench/engine/observe-views.ts#projectInfrastructureView` (power block at `:2898-2916`), consumed by `src/farmbench/engine/observe.ts#buildObservation` (`infrastructure: infrastructureView` at `:4622`).
- Outage and refuel deadlines are projected into the deadline wall - `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`:939-965`), and outage/fuel alerts at `:1713-1721` and `:3239-3250`.
- `get_power_status` is a real read-only `*`-phase tool that publishes the power state, availability, generator reserve, low-reserve alert, export quote, grid export share, settlement due day, last export day and a hypothetical standalone surplus - `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (`:973-1043`).
- The opportunity catalogue has both `energy` ("Convert a field to energy contracts", `convert_field_to_energy`) and `sell_power_export` ("Settle metered power exports at the engine tariff") - `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` (`:203-205`, `:353-358`), and `sell_power_export` gets a reserved persona slot in observation selection - `src/farmbench/engine/observe.ts#PERSONA_CRITICAL_OPPORTUNITY_IDS` (`:134-147`).

## What is broken or missing

1. **The opening farm has no power seam at all.** `buildStartingState` creates no `extendedSystems.power` (`src/farmbench/engine/scenario.ts` has no power/generator write), so `infrastructure.power` is `null` until the first outage report or generator purchase. `powerAvailable` deliberately returns `true` with no seam (`src/farmbench/engine/power-system.ts#powerAvailable`, `:233-242`), so the agent starts "powered" with no grid tie and no electric bill. That is legacy-compatible but it means orientation shows nothing about power on day 1.
2. **The export/credit term is absent from the power block.** Export meter, tariff and credit appear only in the `sales.energyExport` slice, and only when `exportMeterKwh > 0` (or a digester NAV delta exists): `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`:1790-1801`). Before the day-365 settlement there is no export term in the observation at all; the agent must know to call `get_power_status`.
3. **The net-metering opportunity is undiscoverable until after conversion.** `opportunityAvailable('sell_power_export')` is true only with an export meter, an energy site or a digester - `src/farmbench/engine/profit-opportunities.ts` (`:640-645`). A fresh farm therefore sees no sell-side power lever; the only way in is to find `convert_field_to_energy` in the tool index or read `get_power_status`.
4. **A `generator_refuel` deadline can name a generator that does not exist** when an outage creates the seam with `generatorKw: 0` and `generatorFuelL: 0` (`src/farmbench/engine/power-system.ts#reportGridOutage`, `:312-318`; `src/farmbench/engine/observe-alerts.ts`, `:955-964`). `refuel_generator` then returns `UNKNOWN_ID` ("no installed automatic-transfer generator") - `src/farmbench/tools/registry/infrastructure.ts` (`:780-787`). See F54-L3.

## Fix

- Extend the `infrastructure.power` projection with `exportMeterKwh`, `exportTariffCentsPerKwh`, `exportCreditCents` and `settlementDueDay` so orientation carries the export term before decisions, not only after the meter is credited.
- Keep the `energy` opportunity visible with its `convert_field_to_energy` prerequisite (or a `requires` string) instead of hiding the whole net-metering family until capital is already committed.
- Gate the `generator_refuel` deadline on `generatorKw > 0` (and point it at `buy_automation` when no generator is installed).

## Evidence summary

- Works: `observe-views.ts#projectInfrastructureView` -> `observe.ts#buildObservation`; `operations.ts#get_power_status`; `profit-opportunities.ts#PROFIT_OPPORTUNITIES`.
- Gap: no power seam in the opening state; export term only in the post-settlement sales slice; opportunity gated on already-owned energy state.
