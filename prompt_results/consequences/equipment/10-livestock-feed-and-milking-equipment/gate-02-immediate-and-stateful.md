# Gate 2 — Immediate and stateful

## Scope

The first material effect must change persisted machine condition/fuel,
out-of-service, herd health/SCC, ration, tank temperature, milk grade/quantity,
inventory or liability.

## First persisted mutation per trigger

Evidence class: **source-verified**.

| Trigger | First persisted mutation | Exact writer | Persisted field / invariant |
|---|---|---|---|
| Buy new/used machine | `machinery.machines[]` gains generated `machineId`, `condition`, `resaleValueCents`; lead/availability stamped | `registry/machinery.ts` `buy_machine` → `nextMachineId`, `withRecomputedResale` | `MachineState.condition`, `availableYearIndex/Day`, `fullConditionValueCents` |
| Wrong / incomplete TMR fed | `HerdState.feedLot.components` overwritten; `healthPct` reduced by `assessFeedHazard.healthPenalty`; `productUnits` zeroed on mycotoxin; `feedReserveKg` credited | `registry-livestock.ts` feed handler (~line 950) | `feedLot`, `healthPct`, `feedReserveKg`, `productUnits`; `assertStateInvariants` checks feedLot/health bounds |
| Abrupt TMR switch | `feedLot.lastRationChangeYearIndex/Day` stamped; Night adds 0.6 health/day for 7 days | `assessFeedHazard` + `herdDiscipline` `rationSwitchPenalty` | `feedLot.lastRationChange*`, `healthPct` |
| Mixer calibration overdue at mix | `tmrMix.calibrationDebitPct = 0.1` stamped on the new lot | `inputs.ts` `tmrCalibrationDebitPct(mixerOverdue)` | `InventoryLotState.tmrMix.calibrationDebitPct`; read by feed (`rationOutputDebitPct`) and Night `herdDiscipline` (yield ×0.9) |
| Mixer wear | `condition` drops ≤5 points (`applyMachineWear` cap); `engineHours += mixingHours`; `resaleValueCents` recomputed; repairs/cash posted | `inputs.ts` `mix_tmr` → `applyMachineWear` | `MachineState.condition`, `engineHours`, `resaleValueCents`, `fuelTankL` |
| Mixer dry fuel | `mix_tmr` refuses with `FUEL_RESERVE_LOW`; no mutation | `inputs.ts` `fuelBurnAgainstReserve` | `fuelTankL` unchanged |
| Missed milking (0 of 2 sessions) | Night `missedMilkings = min(3, milkings - sessionsDone)`; SCC + mastitis uplift applied | `livestock-tick.ts` (~1046–1080) | `HerdState.missedMilkings`, `scc`, `mastitis` |
| Parlor breakdown during collect | `outOfService=true`, `readyTick=now+2 days`; machine condition already worn | `registry-livestock.ts` collect → `rollBreakdown` | `MachineState.outOfService`, `readyTick` |
| Collect above SCC 400 or warm tank >4 °C | bucket drained (`decrementProductUnits`), no lot minted; `SCC_DUMPED` / `COOLER_FAILURE` | `registry-livestock.ts` collect `milkAndBlock` | `HerdState.productUnits`; milk inventory unchanged |
| Tank warming | Night `dairyTankTick` writes `tankTempC`; `tankDumpShare` >0 reduces Night productUnits (`(1-dumpShare)`); full dump posts `dumpedMilkLossCents` and **clears bucket** | `livestock-tick.ts` (~1547–1580, 608–660); `dairy-operations.ts` | `HerdState.tankTempC`, `productUnits`, ledger `losses` |
| Product spill quarantine | `createDairyProductSpill` stamps `quarantined:true` + `productSpill` on every milk lot; `HerdState.productSpillSourceId`; `registerHerdIncident('spill')`; notice | `dairy-operations.ts#createDairyProductSpill` via `machinery-system.ts#settleMachineSpills` | lot `quarantined`, `productSpill`; `HerdState.incident`; **no cash at stamp** |
| Herd fire/spill from incident/event | `registerHerdIncident` writes `herd.incident` (severity 12–40, history); Night `advanceHerdIncidentsNight` subtracts health/condition/feed | `species-husbandry.ts#seedHerdIncidentsFromEvents`, `advanceHerdIncidentsNight` | `HerdState.incident`, `healthPct`, `conditionScore`, `feedReserveKg` |
| CIP clean | `herd.incident.severityPoints` reduced to 75% of prior; `history` appended; repairs/cash debited | `manage_dairy clean_spill/repair_fire` → `consumeDairyIncidentTick` | `incident.severityPoints`, `incident.history`, ledger |
| Paid cooler service | `HerdState.cooler.capacityCPerTick` and `lastService*` stamped; cash −4,500c | `animal-care.ts` `manage_dairy service_cooler` | `cooler` seam; not an event clear |
| Emergency cool-down | `HerdState.tankTempC = 3`; cash −900c | `animal-care.ts` `manage_dairy cool_tank` | `tankTempC` |
| Mastitis treatment | `mastitis=0`, `scc≤80`, treatment record + withdrawal ticks; cash −VET_VISIT_FEE_CENTS | `animal-care.ts` `manage_dairy treat_mastitis` | `HerdState.mastitis`, `scc`, `treatments[]` |
| Repair / shop job | `condition` gain (bounded), `outOfService`/`readyTick`; cash/repairs debit | `machinery-repair.ts` / `shop.ts` | `MachineState.condition`, `outOfService`, `readyTick` |
| Fire damage (if reachable) | condition loss (12/25/40 by severity), `outOfService=true`, `readyTick=now+2`, `lastFireEventId`; loss cash once | `machinery.ts#applyMachineFireDamage`, `machinery-system.ts#settleMachineFireLoss` | `MachineState`, ledger |

## Invariants observed

- `assertStateInvariants` checks `tankTempC` ∈ [-50, 100], `scc ≥ 0`,
  `missedMilkings` safe non-negative integer, `tankMachineId`/`milkingParlorMachineId`
  non-empty strings, `fedTMRUntil` date validity (`invariants-livestock.ts`).
- `mix_tmr`/`collect` condition writes go through `withRecomputedResale` so NAV
  cannot lag condition.
- `tankDumpNotice` is emitted before the dump ledger posting in the same Night
  evaluation.

## Gaps

- `bulk_tank` has no immediate mechanical mutation source (`condition` never
  moves except fire/shop/fire-damage, which are unreachable for it). Only
  temperature state moves. See F-01.
- `tmr_mixer` has no breakdown roll at mix, so an immediate `outOfService` can
  only come from manual `manage_shop open` (which is a voluntary repair, not a
  failure).

## Status

- Evidence class: **source-verified**; no runtime probe.
- Outcome: **Partially functional** — most first effects are live, stateful and
  NAV-coupled; the mechanical-failure first effect is missing for mixer and tank.
