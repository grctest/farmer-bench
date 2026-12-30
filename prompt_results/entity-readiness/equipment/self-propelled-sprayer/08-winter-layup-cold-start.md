# 8. Winter lay-up and cold start

## Scope

`lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` (8,500¢) and `applyMachineLayUp` is invoked by the machinery system at Night, including draining/protecting the spray system. Cold start with summer diesel in a freeze carries `coldStartFailureRisk` 0.25; `machineColdExposureLossPct` up to 8%/night; confirm persisted state.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Lay-up tool | `lay_up_machine` (phase `M/A/E`, `src/farmbench/tools/registry/machinery-logistics.ts`, order ~70) |
| Tool schema | `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`; closed |
| Lay-up gates | `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS` (names `borrow_operating_line`), `MACHINE_BUSY`, `PREVIEW_ONLY` (dry run) |
| Lay-up cost | `MACHINE_LAY_UP_COST_CENTS = 8_500`; tool posts `repairs` debit / `cash` credit once via `postLedgerEntry`; sets `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year + 1`, `layUpRequested: false` |
| Night caller | `createMachinerySystem` → `applyMachineLayUp` in the Night phase (automatic when `isFreezingSeason(clock.day)`, or explicit `layUpRequested`); finds a covered intact `machine_shed` with free floor space; posts 8,500¢ + `MACHINE_LAY_UP_NOTICE`; stamps `sprayerLayUp` for sprayers |
| Spray-system protection | For a sprayer with residue, `drainSprayerForLayUp` clears the residue and emits `SPRAYER_BOOM_DRAINED`; sprayers were laid up with `sprayerLayUp` evidence in the Day/Night pass |
| Cold start risk | `COLD_START_UPSET_PCT = 0.25`; `coldStartFailureRisk(winterDiesel, freezing)` = 0 when not freezing, 0 when winter diesel, else 0.25; `sprayerWaterFreezeRisk(freezing)` = 0.25 for a tankless machine |
| Start refusal | `machineCapabilityVerdict` returns `COLD_START_REFUSED` (enabling tool `refuel`) when a fuel-tank machine has summer diesel in freezing weather and a cold-start risk > 0 |
| Cold exposure | `machineColdExposureLossPct(temperatureC, risk)` = `min(8, severity × (4 + risk×16))` where `severity = clamp((2 − temp)/10, 0, 1)`; `applyMachineColdExposure` runs at Night, skips laid-up/covered machines, applies `baseLoss × max(0.1, 1/(1 + exposureCount×0.25))`, increments `coldExposureCount`, stamps `lastColdExposureYearIndex/Day`, `coldStartRiskPct` |
| Annual cap | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`: once `exposureCount ≥ 6` in a crop year, no further cold-exposure loss (resets on the next year) |
| Exposure comparator | `machineColdExposureComparator` (advisory, `settlementInput: false`) publishes laid-up vs exposed loss and names `lay_up_machine` |
| Observation | `get_machinery_status` publishes `laidUp`, `layUpYearIndex`, `layUpDay`, `sprayerLayUp`, `laidUp`, `coldStartRiskPct`, `winterDiesel`, `freezing`, `coldExposureApplicable`; alerts `MACHINE_COLD_EXPOSURE` → `lay_up_machine`, `FUEL_GELLING_RISK` → `refuel` |
| Invariants | `invariants.ts` rejects a `layUpStructureId` pointing at a missing structure |

## Gate verdicts

- **Exposed**: yes — `lay_up_machine` is provider-visible with explicit failure codes.
- **Reachable**: yes — requires an intact `machine_shed` with free floor area and cash.
- **Executed**: yes — tool path posts the ledger and stamps; Night pass runs automatically.
- **Effective**: yes — persisted `laidUp` blocks spraying for that year; `sprayerLayUp` / drained residue; cold exposure reduces condition; cold-start refusal blocks a summer-diesel start.
- **Observable/recoverable**: yes — `MACHINE_COLD_EXPOSURE`, `MACHINE_LAID_UP` (→`unlay_machine`), `FUEL_GELLING_RISK`, `COLD_START_REFUSED` (→`refuel`).
- **Settled/durable**: yes — persisted machine flags, ledger, notices.
- **Repeatable/economical**: static only.

## Stage verdict

**Fully functional (static)**.

## Findings

- **SP-03 resolved in current source** — `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is now applied in `applyMachineColdExposure` (the prior note said the annual cap remained open).

