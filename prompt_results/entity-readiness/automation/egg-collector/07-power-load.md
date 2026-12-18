# Stage 7: Power and load

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_power_status` (operations order 80, phase `*`) and `report_grid_outage` (order 79, phase `*`) are registered; `refuel_generator` exists in the infrastructure group; `buy_automation` sells the generator asset. |
| Reachable | PASS | No availability predicate on the reads; the collector's rule checks power at Night. |
| Executed | PASS | `powerAvailable` is consulted before any non-irrigation rule or bound asset executes. |
| Effective | PARTIAL | The 2 kW load correctly gates the all-or-nothing outage decision, but `automationLoadWithinBackup` is literally `powerAvailable` (true whenever the grid is up), grid energy is never billed, and generator fuel burn is sized by generator capacity rather than load. |
| Observable and recoverable | PASS | `get_automation_status` publishes `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`; `get_power_status` publishes `available`, generator kW/fuel, switch condition, `lowReserveAlert`, `pausedAutomation`, `lastNightExecutions`; `POWER_UNAVAILABLE` notices name `refuel_generator`/`buy_automation`. |
| Settled and durable | PASS | `PowerState` is persisted and bounded by `assertLeverageState`; outage nights are consumed by `advancePowerNight`; fuel is posted once per carried night. |
| Repeatable and economical | NOT VERIFIED | No run executed. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | `get_power_status` (hand schema via `schemaWithExtraArgs`, extra `generatedKwh`), `report_grid_outage` (generated schema: `action`, `days` + shared keys), `buy_automation`, `service_automation`, `refuel_generator` (infrastructure group, keys `grade`, `litres`, `source`). |
| Registration/availability | `operationsToolEntries` orders 76-80; `infrastructureToolEntries` for `refuel_generator`; all admitted by `providerVisibleTools`, `get_power_status`/`report_grid_outage` phase `*`. |
| Handler | `get_power_status` invoke reads `state.extendedSystems.power`, switch conditions from automation assets and `lowGeneratorReserveAlert`; `report_grid_outage` invoke reads `days`, `cause`, `extend` and calls `reportGridOutage`. |
| Engine mutation | `src/farmbench/engine/power-system.ts#reportGridOutage` sets `gridUp: false` and `outageDaysRemaining` bounded 1..`MAX_OUTAGE_DAYS` (30); `#advancePowerNight` decrements and burns fuel on carried nights; `#installGenerator` adds kW/fuel and sets `autoTransfer: true`; `#powerAvailable` is `true` without a power seam, `true` when the grid is up, else `generatorUsable && generatorKw × infrastructureFactor >= installedAutomationLoadKw`. |
| Scheduler/Night caller | `runNightAutomations` checks `powerAvailable(next)` before every rule and every bound asset, then calls `advancePowerNight` at the end of the Night. |
| Persisted state/invariants | `PowerState` (`gridUp`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `outageDaysRemaining`, optional cause/bucket/export fields); `assertLeverageState` bounds outage days to `MAX_OUTAGE_DAYS` and non-negative kW/fuel; `assertPowerAvailabilityParity` checks the opt-in bucket. |
| Observation | `get_power_status`, `projectAutomationView` (`totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`), `projectInfrastructureView` (`pausedAutomation`), `alertFanIn` (`lowGeneratorReserveAlert`), `POWER_UNAVAILABLE` notices. |
| Ledger/NAV settlement | Generator fuel burn posts `utilities` debit / `cash` credit through `fuelDeliveryCostCents(litres)`. There is no grid electricity charge for the 2 kW draw (`POWER_BUY_CENTS_PER_KWH = 8` is only a reported price for export settlement). With `enablePowerAvailabilityBucket` on, the outage also writes `power.availabilityFactor`, which `environmentalQualityBreakdown` prices as `-automationCapital × (1 - availability)`; off by default. |
| Exact source symbol | `src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`, `#advancePowerNight`, `#installGenerator`, `#installedAutomationLoadKw`, `#generatorBurnForNight`, `#generatorNightFuelLitres`, `#lowGeneratorReserveAlert`; `src/farmbench/engine/automation-assets.ts#automationLoadKw`, `#automationLoadWithinBackup`, `#pausedAutomationAssetsForState`. |
| Evidence class | **source-verified**. |

## Entity-specific checks

- Load for one collector is `AUTOMATION_POWER_KW.egg_collector = 2` kW, summed only over assets with `conditionPct > 0` (`installedAutomationLoadKw`). A generator with 20 kW and fuel covers it; a 1 kW unit does not.
- With a grid outage and no usable generator, `powerAvailable` is false, the rule row is `power_unavailable`, and a `POWER_UNAVAILABLE` notice is appended; no wear, no lot, no ledger. The eggs keep accruing and the floor-egg pass keeps degrading them, which is the visible cost of the outage.
- `generatorUsable` requires `autoTransfer`, positive kW and fuel, a non-failed infrastructure generator, and (when a `generator_auto_transfer` automation asset exists) at least one with condition > 0. It does not derate capacity by the automation generator's condition, and `installedAutomationLoadKw` counts full load for a 1%-condition asset - both sides are all-or-nothing.
- Fuel burn uses `generatorKw`, not the automation load: a 20 kW generator carrying a 2 kW collector still burns `max(1, 20 × 0.05) = 1 L` per outage night. The 2 kW figure gates *whether* the outage is carried, not how much fuel is burned.
- `automationLoadWithinBackup` returns `powerAvailable(state)`, so on a normal grid-up day it reports `true` even with zero generator capacity; the status field is a power-availability read, not a backup-sufficiency read (EC-F10).

## Findings

- [EC-F10 (Low)](findings-and-fixes.md#ec-f10).
- [EC-F6 (Low)](findings-and-fixes.md#ec-f6).

Back to the [pack index](README.md).
