# Stage 8 — Winter lay-up and cold start

**Stage verdict: Partially functional.** The 8,500¢ lay-up charge and year-scoped persistence are live, as are the 0.25 cold-start risk and the 8%/night, 6-night exposure caps — but those cold mechanics apply only to machines in the fuel regime, which the tractor-drawn planter is not.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| `applyMachineLayUp` charges 8,500¢, persists off-season | `MACHINE_LAY_UP_COST_CENTS` `engine/machinery-system.ts:968`; `applyMachineLayUp` `:990-1057` (layUpYearIndex) | source-verified | PASS |
| Standard requires explicit `layUpRequested` | `:991-1001`; tool `lay_up_machine` `tools/registry/machinery-logistics.ts:708-772` | source-verified | PASS |
| Cold-start 0.25 with summer diesel in freeze | `coldStartFailureRisk` `engine/machinery.ts:998-1004`; use `:184,1097` | source-verified | PARTIAL (fuel-regime only) |
| Exposure cap 8%/night, 6 nights/year | `machineColdExposureLossPct` `engine/machinery.ts:1011-1028`; `applyMachineColdExposure` `engine/machinery-system.ts:1064-1136` (`exposureCount >= 6 ? 0`, line 1103) | source-verified | PARTIAL (F7) |
| Planter affected by cold exposure | `applyMachineColdExposure` skips `machine.fuelTankL === undefined` `:1087`; `fuel_capacity_l: null` `equipment.json:137` | source-verified | FAIL (F7) |
| Failed cold start actionable recovery | No cold-start retry/action code found; cold risk only folds into breakdown probability `engine/machinery-system.ts:215` | source-verified | PARTIAL |
| Spring calibration cannot be skipped when laid-up/frozen | `calibrate_equipment` has no lay-up/freeze gate `tools/registry/machinery-logistics.ts:143-176` | source-verified | PARTIAL |

## Full trace

- **Public tool / action + exact schema:** `lay_up_machine` (`tools/registry/machinery-logistics.ts:708-772`, schema keys `machineId`, `daysUntilFreeze`, `fuelLitres`), `refuel` (`:182-199`, keys `litres`, `source`, `winterGrade`).
- **Registration / availability predicate:** `machineryToolEntries` (`tools/registry.ts:169`); Night-only effects `engine/machinery-system.ts:305-309`.
- **Handler:** `lay_up_machine` sets `layUpRequested` `:772`; `applyMachineLayUp` posts and stamps `laidUp`/`layUpYearIndex`/`layUpDay` `:1012-1054`.
- **Engine mutation:** cold exposure decrements condition and resale directly `:1107-1118` via `fullConditionValueCents`; no `withRecomputedResale` call at that site (value basis remains consistent because full-condition basis is used).
- **Scheduler / Night caller:** `createMachinerySystem` Night block `engine/machinery-system.ts:301-314` calls `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` in order.
- **Persisted state + invariants:** `laidUp`, `layUpYearIndex`, `coldExposureCount`, `lastColdExposureDay` persisted on machine; bounded non-negative checks `engine/state/invariants.ts:896-904`.
- **Observation / alert:** `MACHINE_LAID_UP` notice `engine/machinery-system.ts:1042-1054`; `MACHINE_COLD_EXPOSURE` notice `:1124-1134`; `get_machinery_status` reports `laidUp`, `layUpYearIndex`, `coldStartRiskPct`, `setupHint` `tools/registry/machinery.ts:260-285`.
- **Ledger / NAV settlement:** lay-up posts `repairs` debit / `cash` credit once `:1012-1029`; exposure changes condition → resale → NAV `engine/scoring.ts:461-462`.
- **Exact source symbols:** `engine/machinery.ts#coldStartFailureRisk:998`, `#machineColdExposureLossPct:1011`; `engine/machinery-system.ts#applyMachineLayUp:990`, `#applyMachineColdExposure:1064`, `#MACHINE_LAY_UP_COST_CENTS:968`, `#MACHINE_LAY_UP_NOTICE:971`.
- **Evidence class:** source-verified; no runtime probe.
