# Stage 7: Power and load

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PARTIAL | `report_grid_outage` and `get_power_status` are registered, but the exported `report_grid_outage` schema does not admit the handler's `days`/`extend`/`cause` (F-VC-01); `get_automation_status` publishes load and raw backup capacity. |
| Reachable | PASS | Both power tools are phase `*`; `buy_automation` can install the 20 kW / 200 L automatic-transfer generator. |
| Executed | PASS | `advancePowerNight` runs at the end of every Night automation pass; `powerAvailable` gates every rule and asset. |
| Effective | PARTIAL | The 4 kW load is compared with generator capacity during outages, but `report_grid_outage` cannot receive `days` on the provider surface and cannot receive `extend`/`cause` at dispatch (F-VC-01), and grid-supplied automation load is never billed. |
| Observable and recoverable | PARTIAL | `get_power_status` publishes `available`, generator kW/fuel, switch condition, low-reserve alert and last executions; `get_automation_status` publishes `totalLoadKw`, raw `backupCapacityKw` and `loadWithinBackup` (F-VC-14). |
| Settled and durable | PASS | Outage remaining, fuel and grid state persist on `extendedSystems.power`; generator fuel is posted once per carried Night. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12. |

## Trace

| Link | Exact source |
|---|---|
| Public tools | `report_grid_outage` (`operations.ts`, order 79, `*`), `get_power_status` (order 80, `*`) |
| Exported schema | `report_grid_outage`: per-tool keys `action`, `days`, but `mutationToolArgKeys` prunes `days` (the description says "nights"), leaving `action` (+ `dry_run`); `extend`/`cause` are absent from the whole vocabulary. `get_power_status`: `action`, `generatedKwh` (explicit `schemaWithExtraArgs`, handler validates finite >= 0) |
| Power state | `power-system.ts#PowerState` (`gridUp`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `outageDaysRemaining`, optional `availabilityFactor`, `cause`, export meter fields) |
| Availability | `power-system.ts#powerAvailable` (lines 233-242): no seam -> true; grid up -> true; else `generatorUsable` AND `generatorKw * generatorInfrastructureFactor >= installedAutomationLoadKw` |
| Generator usable | `power-system.ts#generatorUsable` (lines 137-157): seam, `autoTransfer`, kW > 0, fuel > 0, infrastructure factor > 0, and (if a generator asset exists) at least one with condition > 0 |
| Load | `power-system.ts#installedAutomationLoadKw` (lines 160-167): sum of `AUTOMATION_POWER_KW[kind]` over assets with condition > 0; ventilation = 4 |
| Outage report | `power-system.ts#reportGridOutage` (lines 246-325): days 1..30 (`MAX_OUTAGE_DAYS`), refuses `ALREADY_OUT` unless `extend`, keeps the prior cause on extend, clamps remaining to 30 |
| Night advance | `power-system.ts#advancePowerNight` (lines 361-434): decrements remaining, restores grid at 0, burns generator fuel while `!gridUp && generatorUsable`, posts `utilities`/`cash`, emits `OUTAGE_FUEL_EXHAUSTED` with `refuel_generator` |
| Burn | `generatorBurnForNight(generatorKw) = max(1, round(kW * 0.05))` -> 1 L for the 20 kW unit; `generatorNightFuelLitres` floors at 1 L |
| Install | `power-system.ts#installGenerator` from `buyAutomationAsset` for `generator_auto_transfer` (20 kW, 200 L; `GENERATOR_REGISTRATION_KW` exported) |
| Low reserve | `power-system.ts#lowGeneratorReserveAlert` (lines 805-828), `GENERATOR_LOW_RESERVE_NIGHTS = 2`, enabling tool `refuel_generator`; published by `get_power_status` and the observation alert tail |
| Paused automation | `automation-assets.ts#pausedAutomationAssetsForState`: serviced assets with kW > 0 when power is unavailable; in `buildObservation().infrastructure.power.pausedAutomation` |
| Persisted state | `extendedSystems.power`, `extendedSystems.automationAssets`, `finance.cashCents` |
| Invariant | `invariants-extra.ts#assertLeverageState` power bounds; `#assertPowerAvailabilityParity` on the opt-in bucket |
| NAV | `scoring.ts#environmentalQualityBreakdown` power-continuity bucket only when `availabilityFactor` is written (opt-in) |
| Evidence class | source-verified |

## Entity-specific checks

- **Load is profile-derived.** For one ventilation controller, `installedAutomationLoadKw` is 4; two are 8; a worn-out (0 condition) asset is excluded.
- **Backup comparison is live.** During an outage `powerAvailable` requires `generatorKw >= load`. With the 20 kW generator and 4 kW controller it passes while fuel and switch condition last; without a generator or with 0 fuel it fails and the rule records `power_unavailable`.
- **Grid outage with insufficient backup -> `power_unavailable`.** Verified in both the rule branch (`automation.ts`, lines 768-783) and the asset loop (lines 820-835), each with a `POWER_UNAVAILABLE` notice. In the status/observation layer the same state shows `pausedAutomationAssetIds` and `loadWithinBackup: false`.
- **Generator fuel/capacity is a real loop.** `advancePowerNight` burns fuel each carried outage Night, restores the grid when the outage ends, and emits `OUTAGE_FUEL_EXHAUSTED` naming `refuel_generator`. A generator asset wears on carried outages because its notice counts as work in that case.
- **F-VC-01 (High).** The tool description advertises `extend=true`, and the handler reads `days`, `extend` and `cause`, but the exported provider schema keeps only `action`/`dry_run` (`days` is pruned because the description says "nights") and the closed dispatch schema has no `extend`/`cause` at all. `{ days: 5, extend: true }` is therefore rejected before the handler runs (provider schema for `days`, dispatch schema for `extend`). After an outage is active, `report_grid_outage` without `extend` returns `ALREADY_OUT` -> `PRECONDITION_FAILED`, so the outage duration cannot be extended through the public surface at all.
- **No electricity cost.** The 4 kW draw is only a backup-sizing/load-shedding number. Nothing meters grid electricity for automation (`POWER_BUY_CENTS_PER_KWH` is only read by `catalogPowerPrices`, whose consumer is the export quote). Power is therefore a reliability constraint, not an operating cost.
- **Fuel burn ignores load and capacity.** `advancePowerNight` burns fuel whenever `!gridUp && generatorUsable`, even if the generator is too small for the installed load (so automation did not run) or no automation exists. Minor realism drift; grouped with F-VC-14 notes.
- **Backup readout (F-VC-14).** `get_automation_status.backupCapacityKw` is raw `power.generatorKw`; it ignores `generatorInfrastructureFactor` and the transfer-switch asset condition, so a failed generator still reads as 20 kW even though `powerAvailable` is false.

## Findings

- F-VC-01 (High): `days` pruned from the provider schema and `extend`/`cause` unreachable at dispatch.
- F-VC-14 (Low): status backup capacity is not the effective capacity; no last-execution log.
- F-VC-13 (Low): servicing the generator does not refresh the opt-in availability bucket until the next Night.

Back to the [pack index](README.md).
