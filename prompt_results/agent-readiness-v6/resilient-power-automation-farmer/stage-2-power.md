# Stage 2: Power — resilient-power-automation-farmer

## Stage verdict

Partially functional (outage/generator mechanics real; fuel-cost mismatch — source-verified)

## Scope

`buy_automation assetKind=generator_auto_transfer`, `report_grid_outage`, `refuel_generator`: scale/cash gates, bounded outage days, automatic-transfer prerequisites, load coverage, nightly fuel burn, ledger cost and low-reserve recovery.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `buy_automation` (`infrastructure`, M/A/E), `report_grid_outage`/`refuel_generator` (`operations`, M/A/E) | source-verified |
| Provider schema / fallback / aliases | Fallback keys cover `assetKind`, `days`, `litres`, `cause`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/schema/cash gates; outage days rejected outside 1..`MAX_OUTAGE_DAYS=30` | source-verified |
| Handler | `buyAutomationAsset` → `installGenerator`; `reportGridOutage` writes a bounded outage; `refuel_generator` adds reserve | source-verified |
| Engine mutation | `advancePowerNight` burns fuel, decrements `outageDaysRemaining`, posts `utilities`/`cash` once and restores grid at zero | source-verified |
| Scheduler / Night caller | `runNightAutomations` calls `advancePowerNight` in the scheduler Night pass | source-verified |
| Persisted state / invariants | Power state bounded by invariants; `generatorUsable` requires autoTransfer, kW>0, fuel>0 and a serviced generator asset | source-verified |
| Observation / alert | `get_power_status`, `lowGeneratorReserveAlert` (enablingTool `refuel_generator`) and observation deadline warnings | source-verified |
| Ledger / NAV / scoring | Fuel cost posts `utilities`/`cash` once; NAV prices automation capital and cash, with the reserve/cost mismatch in M-39-1 | source-verified |

## Positive path

Buying a generator installs automatic transfer; a 3-day outage with adequate fuel and capacity keeps automation powered, burns reserve and posts fuel cost each night.

## Negative / guard path

An outage >30 days or non-integer days is rejected; without `autoTransfer`/fuel/serviced asset `powerAvailable` is false and the timer records `power_unavailable`; reserve fuel and cost disagree (M-39-1).

## Exact source citations

- src/farmbench/engine/power-system.ts#reportGridOutage#powerAvailable#generatorUsable#advancePowerNight#lowGeneratorReserveAlert
- src/farmbench/engine/automation-assets.ts#buyAutomationAsset#installGenerator

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-39-1 (Medium)** — Fuel reserve burn and posted cost use different litre counts.
