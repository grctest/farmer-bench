# Gate 5 — Persistent

## Scope

Health, SCC, contamination, spoilage, temperature history, wear, hours and
service debt must survive documented ticks, phases and crop-year rollover.

## Persisted seams and their writers

Evidence class: **source-verified**.

| State | Written by | Survives | Year boundary |
|---|---|---|---|
| `MachineState.condition` | `applyMachineWear`, `repairMachine`, `withRecomputedResale`, shop/fire | ticks, phases | **Yes** — no yearly reset; only repair/service changes it. `layUpYearIndex` is separate |
| `engineHours`, `lastServiceEngineHours` | `applyMachineWear`, `runScheduledMaintenance`, `completeRepairJob` | ticks/thresholds | **Yes** — `lastServiceEngineHours` stored in hours, compared across years |
| `odometerKm` | `applyMachineOdometer` → `accumulateMachineOdometerKm` | ticks | **Yes** — reset only when service runs |
| `calibrationDays[kind]` | `calibrate_equipment` (`dayOrdinal(year,day)` absolute) | ticks | **Yes** — absolute ordinal; `calibrationOverdue` compares absolute ordinal; `get_machinery_status` projects due day across years |
| `outOfService` / `readyTick` | `rollBreakdown`, `applyMachineFireDamage`, `openRepairJob` | phases | **Yes** — `readyTick` absolute ticks, not a day modulo |
| `laidUp` / `layUpYearIndex` / `layUpThroughYearIndex` | `applyMachineLayUp` | Night | **Bounded** — `machineLaidUpForYear` only true for `layUpYearIndex === current`, so next season can work; `layUpThroughYearIndex` keeps cover |
| `coldExposureCount` / `lastColdExposure*` | `applyMachineColdExposure` | Night | Per-year count via `lastColdExposureYearIndex`; resets count on new year; condition loss persists |
| `HerdState.healthPct`, `conditionScore` | Night `adjustedHealthPct`, incident/ration penalties | ticks | **Yes** — conditionScore is persistent; no yearly heal |
| `HerdState.scc` | Night `scc = max(80, int(scc×0.75 or 1))`, `mastitisSccUplift`, treatment | Night | **Yes** — geometric decay, no hard reset; floor 80 only |
| `HerdState.mastitis` | Night case roll, missed-milking risk, treatment | Night | **Yes** — treatment only clears |
| `HerdState.missedMilkings` | Night session deficit; collect resets to 0 | Night/collect | **Yes** — no year reset |
| `HerdState.milkingsToday` / `lastMilkDay` | collect | ticks/day | daily reset; lastMilk persists |
| `HerdState.tankTempC` | `dairyTankTick` | Night | **Yes** — no annual reset |
| `HerdState.cooler` | `service_cooler`; thermostat lapse is derived from calibration | ticks | **Yes** — capacity persists; lapse derived from absolute ordinal |
| `HerdState.tankMachineId` / `milkingParlorMachineId` | `manage_dairy bind_tank`; collect | ticks | **Yes** — and no unbind (F-04) |
| `HerdState.feedLot` (components, lastRationChange*, bunk) | feed handler | ticks | **Yes** — no yearly reset |
| `HerdState.fedTMRUntilDay/Year` | `mix_tmr`, feed | ticks | **Year-aware** — expiry compares `fedTMRUntilYear > year` or same year/day; resets naturally, but mix stamps it (F-07) |
| `InventoryLotState` milk fields (`milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`) | collect | ticks | **Yes** — frozen lot truth; sale reads lots |
| `InventoryLotState.quarantined` / `productSpill` | `createDairyProductSpill`; cleared only by `cleanDairyProductSpill` | ticks | **Yes** — survives snapshots; implies sale refusal |
| `HerdState.incident` (kind, severity, history) | `registerHerdIncident`; decremented by Night and CIP | Night | **Yes** — no yearly clear; `history` cap 8 |
| `HerdState.productSpillSourceId` | `createDairyProductSpill`; cleared by `cleanDairyProductSpill` | ticks | **Yes** |
| `HerdState.antibioticScreenPositive` | milk screen | ticks | **Yes** — blocks collect/sale until cleared |
| `HerdState.treatments[]` / withdrawal | treatment record | ticks | **Yes** — `withdrawalTicksRemaining` uses absolute ticks |
| Ledger postings (`losses`, repairs, cash) | purchases, service, CIP, dump, sale, repair | durable | **Yes** — NAV recomputed from ledger and resale |

## Replay/snapshot durability

- All machine condition writes go through `withRecomputedResale`; `computeNav`
  sums `machine.resaleValueCents` directly, so a stale resale is impossible from
  those paths.
- Milk quality is stored per lot; `settledMilkPricingFromLots` aggregates from
  persisted lot truth at sale (worst SCC, quantity-weighted components).
- `tankDumpShare`, `milkSpoilageShare` and `dumpedMilkLossCents` are pure
  functions of persisted temperature/quantity, not cached, so replay converges.
- Once-keys: `spill-contain:…`, `spill-cleanup:…`, `dairy-cip:…`,
  `dairy-mastitis-treatment:…`, `machine-fire-loss:…`, `machine-fire-cleanup:…`,
  equipment order/repair keys.

## Year-boundary verdict

No silent reset of condition, engine hours, service debt, herd health, SCC,
contamination, spoilage, tank temperature, feed hazard, withdrawal or damaged
output was found. Lay-up is year-scoped via `machineLaidUpForYear` and
`layUpThroughYearIndex`. One caveat: `MachineState` service auto-run
(`runScheduledMaintenance`) will pay and clear overdue service at the first
Night after rollover if cash allows, which is a cost but not a free reset.

## Status

- Evidence class: **source-verified**; no runtime probe.
- Outcome: **Functional** for persistence; no year-boundary reset found.
