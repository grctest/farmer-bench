# Gate 4 — Propagating

Evidence class: **source-verified** (no runtime probe).

## Propagating chains with live callers

| Origin | Spread path | Consumer symbol |
|---|---|---|
| Failed `grain_bin` / `silo` asset | Night grain shrink uses `failedStorageSpoilageFactor(state, structureId)` → lot quantity loss → grade aging | `market-system.ts:652`, `crop-quality.ts:1401`, `observe-views-slices.ts:375` |
| Failed `grain_bin` / `silo` | `store_grain` refuses new lots with `STRUCTURE_FAILED` | `tools/registry/storage.ts:2686` |
| Failed `barn` structure / barn asset | housing capacity gate subtracts `FAILED_BARN_CAPACITY_LOSS_HEAD` → `HOUSING_FULL` | `tools/registry/housing.ts:471` |
| Failed `machine_shed` structure | `coveredShedForNightLayUp` refuses winter lay-up; `layUpCoverActive` drops cover → `applyMachineColdExposure` damages exposed machines (cold-start / sprayer freeze) and `applyMachineStormDamage` no longer shelters them | `machinery-system.ts:2565-2600`, `1820-1880` |
| Failed `water_system` structure or failed `pump`/`well` asset | `waterSystemStatus` sets `supplyL=0` → herd water gate; `workforce.ts:626` and `animal-care.ts:424` read the structure | `water-operations.ts:274`, `livestock-tick.ts:406` |
| Failed protected structure | `protectedStructureConditionFactor` → 0, so `protectedYieldFactor`=1, `frostBufferC`=0, season extension=0, climate loop stops, `PROTECTED_STRUCTURE_FAILED` notice | `protected-cultivation.ts:101-200`, `greenhouse-climate.ts:470-600` |
| Greenhouse climate fault / high humidity | `greenhouseSettlementDiseaseFactor` feeds disease loss at harvest | `agronomy.ts:1780`, `greenhouse-climate.ts:274` |
| Grid outage | `powerAvailable` false → automation rules skipped, security cameras, milking (`livestock.ts:424`), milking parlour power, herd work (`herd-work.ts:822`), irrigation automation, digester build/settle, energy-site gates | `power-system.ts:268`, `automation.ts:595,656,725,798,854` |
| Fuel contamination (once a writer exists) | `fuelLotExitGate`/`fuelLotOutletGate` refuse sale, collateral, insurance and burn; `stampMachineFuelQuality` (dead) would carry lot contamination to machine uplift — **F-02** | `fuel-pricing.ts:103,166`, `machinery.ts:2334` |
| Tank leak | `applyYardTankLeak` posts containment/cleanup; the lot quantity is restored, no contamination stamp is applied | `machinery-system.ts:2314` |
| Energy site / digester | `settleEnergyContracts` and `buildDigester` gate on `powerAvailable`; `settlePowerExport` refuses `GRID_DOWN` | `diversified-enterprises.ts:1348,1495`, `power-system.ts:741` |
| Structure fire | `applyMachineFireDamage` + `applyFireFieldAndCrewLoss` propagate to bound crop stand, operator fatigue and machine condition | `events.ts:1046`, `events.ts#applyFireFieldAndCrewLoss` |

## Propagation gaps

- **F-01:** `perimeter_fence` condition is not an input to `predationRisk` (`predation.ts:376`) or
  to livestock escape/rotation gates (`isFenceDown` reads `paddock.fenceOk`, a separate paddock seam).
  So a failed fence structure produces no `predationRisk` consequence, no escape, and no compliance
  event; it only wears and writes down NAV.
- **F-02:** a contaminated diesel lot can never be created, so spread to machines/workers and the
  refusal cascade never launches from live play.
- **F-03:** `water_system` partial condition is not propagated; only total failure propagates.

## Evidence

`source-verified`: callers listed in the table; `observe-views.ts:3673,7631`; `observe-alerts.ts`.