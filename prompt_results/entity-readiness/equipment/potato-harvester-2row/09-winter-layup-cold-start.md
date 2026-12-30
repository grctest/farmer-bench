# 9. Winter lay-up and cold start

## Scope

`lay_up_machine` at 8,500¢, its stored seam and blocking effect, cold-exposure loss (8 % cap, decaying nights), cold-start risk (0.25 summer-diesel penalty), and non-destructive recovery.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Lay-up costs 8,500¢ once | `MACHINE_LAY_UP_COST_CENTS = 8_500` (`machinery-system.ts` 2513); `lay_up_machine` (`machinery-logistics.ts` 1529) posts `repairs` debit / `cash` credit | source-verified | Pass — one balanced ledger line; sets `layUpRequested: false` so the Night pass does not double-charge |
| Laid-up state blocks hitching | `machineLaidUpForYear` (`machinery.ts` ~771); `machineCapabilityVerdict` `MACHINE_LAID_UP` (`machine-capability.ts` 201) with `enablingTool: unlay_machine` | source-verified | Pass |
| Non-destructive refusal codes | `lay_up_machine` returns `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY` (and `PREVIEW_ONLY` on dry run) — all before state writes | source-verified | Pass |
| Night auto lay-up in freezing season | `applyMachineLayUp` (`machinery-system.ts` 2599) called at Night (`createMachinerySystem` 729) | source-verified | Pass — freezes shed selection; `NO_COVERED_SHED` notice when no cover |
| Cold exposure cap and decay | `machineColdExposureLossPct` (`machinery.ts` 1690) caps per-night loss at 8 %; `applyMachineColdExposure` (`machinery-system.ts` ~2790) multiplies by `1/(1 + count × 0.25)`, keeps at least 0.1, and caps at `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` nights per year | source-verified | Pass |
| Cold-start risk 0.25 | `COLD_START_UPSET_PCT = 0.25` (`machinery.ts` 1660), `coldStartFailureRisk` (1664): 0 for winter diesel, 0.25 for summer diesel in a freeze | source-verified | Pass — test PH2-012 committed |
| Cold-start gate on dispatch | `machineCapabilityVerdict` `COLD_START_REFUSED` only when `fuelTankL !== undefined` | source-verified | Correct for this tankless implement — it is not permanently refused; the tractor carries the fuel decision |
| Cold wear ×4 | `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts` 154) applied in `createMachinerySystem` (line 471) | source-verified | Pass |
| Layer-up not reachable for a machine with no shed | `coveredShedForLayUp` (`machinery-logistics.ts` 1498) | source-verified | Pass — explicit `NO_COVERED_STORAGE` |
| Un-lay-up / draw transitions | `unlay_machine` (1760) and `draw_machine_from_layup` (1893) registered in `machineryToolEntries` (2160–2163) | source-verified | Pass — reverse the stamp at the published price |

## End-to-end trace

- **Public tool/action**: `lay_up_machine` (`action: 'lay_up_machine'`, phase `M/A/E`), `unlay_machine` (`action: 'unlay_machine'`), `draw_machine_from_layup`, `get_machinery_status`.
- **Schema**: `lay_up_machine` accepts `machineId`, optional `structureId`, `daysUntilFreeze`, `fuelLitres`, `dry_run` (no caller price).
- **Handler → engine**: `layUpToolEntry` (machinery-logistics.ts 1526) resolves the shed, posts the ledger, stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`.
- **Scheduler/Night caller**: `applyMachineLayUp` (729) + `applyMachineColdExposure` (730) at Night.
- **Persisted state**: `machine.laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `lastColdExposureYearIndex/Day`, `coldExposureCount`, `coldStartRiskPct`.
- **Observation/alert**: `MACHINE_COLD_EXPOSURE` → `lay_up_machine` (observe-alerts 5587), `MACHINE_LAID_UP` → `unlay_machine` (5588), `layUpEnablingTool` in observation (`observe-views.ts` 8024).
- **Ledger/NAV**: single 8,500¢ `repairs` debit / `cash` credit; cold exposure writes condition via `withRecomputedResale` → NAV.
- **Invariants**: `assertStateInvariants` each tick.

## Verdict

**Fully functional** for lay-up, cold-exposure loss and cold-start risk; recovery transitions exist and are non-destructive.
