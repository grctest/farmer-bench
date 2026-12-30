# Gate 5 — Persistent

## Outcome

**Functional (source-verified).**

Loader/attachment wear, engine hours, service clock, fuel reserves, out-of-service
downtime, fire/spill stamps, asset condition/failure flags and runoff stamps are persisted
on `FarmState`/`extendedSystems` and are not reset by tick/phase transitions or the
day-365 year rollover. The year rollover in `clock.ts` only increments `yearIndex`; no
loader field is cleared.

## Persisted fields that survive ticks, phases and year rollover

| State | Persistent field | Reset condition |
|---|---|---|
| Wear | `machine.condition`, `machine.resaleValueCents`, `machine.fullConditionValueCents`, `mudWorkHours`, `weatherWearDeltaPct` | Only `repairMachine` / maintenance / sale |
| Hours/service | `machine.engineHours`, `lastServiceEngineHours`, `odometerKm`, `maintenanceScheduled` | Service resets `lastServiceEngineHours`/`odometerKm` only |
| Fuel | `machine.fuelTankL`, `fuelCapacityL`, `winterDiesel`, `coldStartRiskPct` | `refuel`, `fuelBurnAgainstReserve` |
| Breakdown | `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId` | Repair completion |
| Fire | `lastFireEventId`, `outOfService`, `readyTick` | Not cleared on rollover; persists as history |
| Spill | `machine.spill.{kind,litres,contained,cleaned,onsetTick,spreadFieldId,spreadImplementId,workerExposed}` | `cleanMachineSpill` marks cleaned; the spill record remains |
| Asset state | `asset.conditionPct`, `failed`, `failedYearIndex/Day`, `lastInspectedYearIndex/Day`, `lastStormDamageEventId`, `stormDamagePct`, `lastFloodDamageEventId`, `constructYearIndex`, `lastConstructWorkOrderId` | Repair only |
| Runoff | `extendedSystems.infrastructure.runoffStamps` (FIFO ≤ 60) | FIFO trimming only |
| Structure | `structure.condition`, `stormDamagePct`, `lastConstructWorkOrderId`, `constructYearIndex`, `constructReady` | Repair only |
| Crop damage | `field.cropStand`, soil water/compaction, `field-history` | Crop cycle |

## Year-boundary checks (source-verified)

- `advancePhase` (`src/farmbench/engine/clock.ts`) advances day/phase and at day 365
  returns `{ yearIndex: yearIndex + 1, day: 1, phase: 'morning' }` with no machinery or
  infrastructure reset.
- `machineLaidUpForYear` compares `layUpYearIndex === yearIndex`, so a prior-year lay-up
  no longer suppresses work (expected expiry); the underlying condition/wear is unchanged.
- `constructYearIndex` caps one construct condition gain per crop year per asset; the
  asset is still observable in the next crop year (condition/failed remain persisted).
- `runoffStamps` retain `yearIndex`/`day` and survive rollover until FIFO-evicted.
- Fire-loss once-keys and spill once-keys live in the ledger (`onceKey` on postings) and
  survive replay.

## Caveats / gaps

- Attachment shelf-life is engine hours, not time, so a year of shelf storage does not
  degrade a stored attachment (documented, not a bug).
- `applyInfrastructureConstruction` (via `repair_infrastructure_asset`) has a same-year
  cap (`constructYearIndex`), so a second construct job on the same asset in the same
  year is a silent no-op (F-12).
- Adjacent-field spread is not persisted because `spreadToFieldIds` is never populated
  (F-08).

## Gate verdict

- Persistence across ticks/phases/year boundary: **yes** (source-verified).
- Silent reset: **none found** for the loader/attachment/infrastructure state above.
- Evidence class: **source-verified**; runtime not re-probed.

