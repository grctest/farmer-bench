# Stage 2 — Acquisition: cash, lease, 28-day lead and used condition

**Verdict: functional in source, with one late-window definition gap (Low).**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Cash buy | `buy_machine` debits `2600000` once to `equipment`/`cash` via `applyEffects`, then `buyMachine(..., {cashAlreadyPosted:true})` records the asset and purchase basis; a same-day identical intent is idempotent through an `equipment_order:` marker | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | source-verified |
| 28-day lead | New (and leased) units carry `lead_time_days: 28`; `availableYearIndex`/`availableDay` are stamped and `machineDelivered` gates binding until then. Used units deliver immediately (`leadTimeDays = 0`) | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`, `#machineDelivered` | source-verified |
| Horizon guard | A new order whose arrival passes day 365 of the year is refused `LEAD_TIME_EXCEEDS_HORIZON` before cash moves | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Planting-window refusal | `latePlantingWindowVerdict` refuses `LEAD_TIME_AFTER_PLANTING_WINDOW` with `finalPlantingDay`, `availableDay`, `enablingTool: 'buy_machine'`, `alternative: 'buy_machine {used:true}'` | `src/farmbench/tools/registry/machinery.ts#latePlantingWindowVerdict` | source-verified |
| Lease | `lease_machine` charges `leaseMachineCostCents(58500, 1)` to `rent`/`cash` now, schedules 11 more `lease_payment`s at 30-day intervals, and stamps the same 28-day lead and expiry stamps | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | source-verified |
| Used condition | Used planter `condition 58`, `engineHours 2000`, price `1365000`; `machineWorkRateFactor(58) = 0.86` (vs 1 at 100) and `breakdownHazard(58, 10) = 0.073` (vs 0.01 at 100), so the used unit is slower and more breakdown-prone | `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`, `#machineWorkRateFactor`, `#breakdownHazard` | source-verified |
| Used resale | Used resale is minted through `realisticResaleValueCents` (hours/age haircut) rather than a condition-only multiple, so NAV does not jump on resale | `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | source-verified |
| Tier gate | T2 kit requires an operator qualified for T2 or an employed worker with `equipment_training`, else `TIER_NOT_QUALIFIED` | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified |
| Duplicate guard | A second acquisition of the same `equipmentId` is refused `DUPLICATE_EQUIPMENT` (`enablingTool: sell_machine`), so the planter cannot be double-acquired | `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition` | source-verified |
| Invariants / balance | `postLedgerEntry` rejects unbalanced entries; `assertStateInvariants` runs post-invoke | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/runner/dispatcher.ts` | source-verified |

## Trace

- **Buy path:** tier gate → option parse → used-price check → `latePlantingWindowVerdict`
  → idempotency marker → cash post → `buyMachine` → capex marker + owner hours.
- **Lease path:** tier gate → option parse → lease price → horizon + late-window
  guards → cash post (month 1) → 11 scheduled payments → machine record with
  `leased: true`, `resaleValueCents: 0`, expiry stamps.
- **Persisted state:** `machine.machineId` (issued from the persisted id set, not
  caller-supplied), `equipmentId`, `condition`, `engineHours`, lead stamps, lease
  stamps.
- **NAV:** leased kit is worth zero (`realisticResaleValueCents` returns 0 when
  `leased === true`); owned kit contributes `resaleValueCents`.
- **Late purchase arithmetic (source-derived):** with lead 28 and potato
  `FINAL_PLANTING_DAYS.potato = 140` (Jan day-of-year), a purchase on run day ≥ 113
  arrives after the final planting day and is refused before cash moves.

## Finding

- **F-05 (Low) — late-window guard is looser than the catalog planting window.**
  `FINAL_PLANTING_DAYS.potato` is 140 (Jan DOY ≈ May 20), while
  `catalog/data/crops/potato.json` planting window ends May 5 (≈ Jan DOY 125). An
  order placed on run days ~98–112 arrives after the catalog window closes but is
  still accepted. The guard still rejects past the insurance/final date; the
  catalog window itself is only an advisory `outside_catalog_window` warning.
  Fix: align the late-order refusal with the catalog window end (or document that
  only the final-planting date gates acquisition). Regression: +buy on the first
  day whose delivery lands one day past the catalog window is refused; −buy one day
  earlier is accepted.