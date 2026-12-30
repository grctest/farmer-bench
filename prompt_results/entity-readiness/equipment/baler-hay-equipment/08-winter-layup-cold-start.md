# 8. Winter lay-up and cold start

## Scope

`applyMachineLayUp` 8,500¢ and persisted off-season state across the year boundary; `coldStartFailureRisk` 0.25 with summer diesel in a freeze; `machineColdExposureLossPct` ≤8%/night decaying with exposure count; actionable failed cold start; wet bales carried into winter still combust/spoil.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Lay-up charges 8,500¢ and persists | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (2513), `#applyMachineLayUp` (2599); `lay_up_machine` (machinery-logistics.ts 1527) | source-verified | Pass (single 8,500¢ `repairs`/`cash` line; `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`) |
| Explicit `lay_up_machine` codes | `lay_up_machine` returns `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`MACHINE_BUSY`/`ALREADY_LAID_UP` | source-verified | Pass |
| Laid-up gate blocks work/lay-up across year | `machine.ts#machineLaidUpForYear` (778); `resolveFleetBinding`/dispatch | source-verified | Pass (`MACHINE_LAID_UP` → `unlay_machine`) |
| Cold-start risk 0.25 with summer diesel | `machinery.ts#coldStartFailureRisk` (1664), `COLD_START_UPSET_PCT` (0.25) | source-verified | Pass |
| Cold-soak ≤8%/night, decaying, 6-night cap | `machinery.ts#machineColdExposureLossPct` (1690), `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` (6); `machinery-system.ts#applyMachineColdExposure` (2721) | source-verified | Pass (`loss × max(0.1, 1/(1+count×0.25))`) |
| Cold exposure notice with enabling tool | `MACHINE_COLD_EXPOSURE` notice; `get_machinery_status` `coldStartRiskPct`/`coldExposureApplicable`; alerts map `lay_up_machine` | source-verified | Pass |
| Recovery path | `unlay_machine` (72.85), `draw_machine_from_layup` (72.86), `repair_machine` | source-verified | Pass |
| Wet bales survive winter and still combust/spoil | `advanceForageNight` (799) runs every Night (no season gate) via `labor-system.ts` (568) | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `lay_up_machine` (`machineId`, `structureId`, `dry_run` — schema also advertises unread `daysUntilFreeze`/`fuelLitres`, F-BAL-09); `unlay_machine`; `draw_machine_from_layup`. |
| Registration / availability | `machineryLogisticsToolEntries` (72.8/72.85/72.86), M/A/E. |
| Handler | `lay_up_machine` finds a covered shed, checks free sq-ft and cash, posts 8,500¢, stamps `laidUp` + year. Night `applyMachineLayUp` auto-lays-up in freezing season (once, with `NO_COVERED_SHED` notice if no shed). |
| Engine mutation | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `coldStartRiskPct`; `applyMachineColdExposure` reduces condition via `withRecomputedResale`. |
| Scheduler / Night caller | `createMachinerySystem` Night: `applyMachineLayUp` → `applyMachineColdExposure` → `repossessExpiredLeases` (2721–2740). |
| Persisted state & invariants | `machine.laidUp`, `layUp*`, `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount`; `assertStateInvariants` rejects a lay-up ref to a missing shed. |
| Observation / alert | `MACHINE_LAY_UP_NOTICE`, `MACHINE_COLD_EXPOSURE`, `NO_COVERED_SHED`, `MACHINE_UNLAID_UP`; status `coldStartRiskPct`. |
| Ledger / NAV settlement | One 8,500¢ `repairs`/`cash` posting; condition loss recomputes NAV; no double-post. |
| Exact source symbol(s) | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`; `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#machineLaidUpForYear`; `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`. |

## Detail

- **Lay-up** — a baler laid up for year 0 stays protected into spring (`layUpThroughYearIndex: 1`); the tool and the Night pass cannot both charge (the tool clears `layUpRequested`).
- **Cold soak** — an unstored baler loses up to 8%/night at severe cold, decaying with each exposure night and capped at 6 nights/year; winter bales are storaged lots, not equipment.
- **Winter bales** — `advanceForageNight` has no season gate, so a wet lot continues its combustion draw and spoilage through winter.

## Finding

- **F-BAL-09 (Low)** — `lay_up_machine` advertises two unread args.

## Stage status

**Fully functional (source-verified).** No runtime probe.
