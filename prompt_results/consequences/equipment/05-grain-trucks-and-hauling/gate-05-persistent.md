# Gate 5 — Persistent

**Status: Met (source-verified).** Truck condition, repair debt, lot provenance, wet holding, receivables and buyer
standing all live on persisted `FarmState` and are not reset at day, phase or year boundaries.

## Persisted seams

| Fact | Persisted on | Survives day/phase | Survives year rollover |
|---|---|---|---|
| `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm` | `machinery.machines[]` | yes | yes (no writer clears condition) |
| `outOfService`, `readyTick`, `repairTimeDays`, `repairResumeWorkOrderIds` | `machinery.machines[]` | yes | yes |
| `calibrationDays`, `calibrationHistory` | `machinery.machines[]` | yes | yes |
| `fuelTankL`, `fuelGrade`, `winterDiesel`, `fuelContaminationPct` | `machinery.machines[]` | yes | yes |
| `spill` (release, containment, cleanup, `onsetTick`, `spreadFieldId`) | `machinery.machines[]` | yes | yes |
| `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex` | `machinery.machines[]` | yes | scoped by year — `machineLaidUpForYear` tests equality, an explicit lay-up is intentionally year-bound |
| Received lot provenance + quality (`L-<order.id>-ELEV`) | `inventory[]` | yes | yes |
| `wetHoldingHours`, `wetHoldingLimitHours` | lot | yes | yes |
| `elevator.tickets`, `elevator.settlements[]` | `elevator` | yes | yes |
| `extendedSystems.trailerBeds` | extended systems (opt-in seam) | yes (when present) | yes (when present) |
| `extendedSystems.marketSalePaths.counterpartyStanding` | extended systems | yes | yes |
| Delivery bookings + missed-window penalties | `scheduled[]`, ledger, notices | yes | closed once missed |
| Receivables | `finance` / ledger accounts (`receivables`) | yes | yes (730-day case is a horizon question, not a reset) |

## No-reset evidence

- No engine writer sets `condition` to 100 or clears `outOfService` except `repairMachine` / service completion
  (`createMachinerySystem` maintenance completion, `completeRepairJob`).
- `applyDeliveryWindowMisses` removes the *booking* after charging — it does not clear standing.
- `advanceWetHoldingClocks` only ever increments.
- `yearIndex` advance is a clock move; machine and inventory records are carried unchanged (`clock.ts`).
- `machineLaidUpForYear` deliberately expires a lay-up when the year changes so a prior-year lay-up cannot leave a
  phantom protected slot; that is scoped protection, not a wear reset.

## Known persistence gaps

- `extendedSystems.trailerBeds` is never written in a standard run, so the trailer contamination history does not
  exist to persist (F-02).
- `recordHaulSpill` writes to `waste.spills` with no caller, so haul-spill history never persists (F-01).
- `machine.spill` is persisted but not surfaced by any read tool (F-06).

## Boundary checks (source-derived, not runtime)

- **Day boundary**: wet holding advances at Night; fuel, wear and service stamps persist across phases.
- **Year boundary**: `yearIndex` increments in `clock.ts`; no machinery reset path exists; the seasonal lay-up uses an
  explicit year index.
- **Snapshot boundary**: machine array and inventory array are part of `FarmState` canonical JSON (see
  `lat.md/state-model.md`, `lat.md/persistence.md`).

Evidence class: **source-verified**.
