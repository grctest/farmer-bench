# Verification — `fuel_tank` / `water_system`

## What was verified

Every material claim in this pack carries one evidence class: **source-verified** (read from current `src/`), **committed-artifact** (a checked-in catalog or tool-manifest row), **runtime-probed** (an executed dispatcher run), or **historical** (an earlier audit or changelog statement).

This pack is a **source-only audit**. No `bun test`, no full check chain, no live model provider and no fixed-seed 365-day dispatcher probe were run. The operator explicitly skipped the optional fixed-seed probe, so **runtime behaviour was not re-probed** and no dynamic path is described as succeeding.

## Source and corpus inspected

Design corpus (non-test Markdown directly under `lat.md/`, plus root docs), read before any finding was formed:

- `lat.md/finance.md`, `lat.md/events-markets.md`, `lat.md/machinery-labor.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/livestock.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md` (implementation map context), `lat.md/tools.md` (implementation map context), `lat.md/marketing-channels.md`, plus root `README.md` and `CHANGELOG.md`.
- Excluded per prompt: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.

Pack-specific source inspected (symbols, not whole-file dumps):

- `src/farmbench/engine/machinery.ts` — `YARD_TANK_CAPACITY_L`, `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L`, `FUEL_TANK_RESERVE_L`, `FUEL_RESERVE_LOW_ALERT_CODE`, `dieselQuoteCentsPerL`, `deliveredFuelPriceCentsPerL`, `lowFuelReserveObservation`, `fuelBurnAgainstReserve`, `machineFuelBurnL`, `refuelTank`, `GROUNDED_CONDITION`, `resaleValueAtCondition`, `structureResaleValueAtCondition`, `applyStructureConditionWrite`, `assetFullConditionValueCents`, `auctionRealisedGrossCents`, `auctionSettlement`, `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`.
- `src/farmbench/engine/fuel-pricing.ts` — `DIESEL_PRICE_CENTS_PER_L`, `FUEL_DELIVERY_FEE_CENTS_PER_L`, `FUEL_BULK_DISCOUNT_TIERS`, `fuelBulkDiscountRate`, `fuelDeliveryCostCents`, `fuelLotExitGate`, `postFuelTankLeakCostOnce`.
- `src/farmbench/tools/registry/machinery-logistics.ts` — `refuel`, `scheduleFuelDelivery`, `orderYardFuel`, `nextMorning`, `deliveryOutsideHorizon`, `yardDieselLitres`, `pendingFuelLitres`, `lay_up_machine`, `implementFoulingPct`.
- `src/farmbench/engine/water-operations.ts` — `waterSystemStatus`, `checkStockWater`, `installTroughHeater`, `advanceWaterOpsNight`; `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`; `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` and water-availability path.
- `src/farmbench/engine/infrastructure-assets.ts` — `applyStructureWeatherDamage`, `protectAssetsFromFlood`, `applyFloodAssetExposure`, `applyStructureConstruction`, `structureProvidesService`, `advanceInfrastructureNight`; `src/farmbench/engine/infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT`.
- `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`; `src/farmbench/engine/events.ts` storm/flood damage callers.
- `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` / `repair_structure`; `src/farmbench/tools/registry/structures.ts#structuresToolEntries`, `structureInUse`, `structureSaleGrossCents`.
- `src/farmbench/engine/scenario.ts#STRUCTURES`; `src/farmbench/engine/state/storage-state.ts#StructureState`; `src/farmbench/catalog/data/equipment.json#starting_fleet`.
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY`, `TOOL_BY_NAME`, `isAgentAdmitted`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `withDryRunEntries`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and committed `src/farmbench/tools/input-schema-fallbacks.json`.
- `src/farmbench/engine/observe.ts#buildObservation` (fuel block); `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry` / `#hasLedgerOnceKey`; `src/farmbench/engine/scoring.ts#structureNavBasisCents` / `#structureWriteDownCents` / `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` post-invoke invariant call.
- `src/farmbench/engine/machinery-system.ts` — `fuelBurnAgainstReserve` work-order caller, `deliverDueFuel`, `applyMachineOdometer`, low-reserve notices.
- `src/farmbench/engine/scheduler/capacity.ts#capabilityConstraint` (`FUEL_EMPTY` → `fuel-buffer`); `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`.

## Probes

**None.** No dispatcher probe was authorized, so all dynamic paths are marked not re-probed. The only forward projection is a source-derived arithmetic fact: a day-365 fuel order resolves to year 2 via `#nextMorning` and is refused by `#deliveryOutsideHorizon` with `LIMIT_REACHED`. No claim of runtime success is made.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries and uniqueness, phase/domain availability, handlers, engine mutations, constants, quote arithmetic, gates, once-keys, ledger/NAV/scoring and invariant boundaries |
| committed-artifact | `equipment.json#starting_fleet`, `input-schema-fallbacks.json` provider keys, catalog diesel product row where cited |
| runtime-probed | nothing in this pack |
| historical | prior pack finding IDs and the prompt's post-remediation "Resolved" list, re-checked against current source |

## Limits

Source inspection proves registration, wiring, schema admission and arithmetic; it cannot prove that a seeded dispatcher path succeeds, that a bulk tier is actually reached by an agent, or that a season is profitable. Economic conclusions are arithmetic on published engine constants (commission, transport, tier rates) and are explicitly separated from technical support. Prior committed artifacts are dated evidence, not proof that today's source behaves identically; each was re-derived from current symbols.

Back to the [pack index](README.md).
