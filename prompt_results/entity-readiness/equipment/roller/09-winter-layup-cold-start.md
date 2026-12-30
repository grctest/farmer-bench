# 09 — Winter lay-up and cold start

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Lay-up charges 8500¢ | `MACHINE_LAY_UP_COST_CENTS = 8_500`, `layUpToolEntry` (`machinery-logistics.ts`) | source-verified | PASS — one `repairs`/`cash` ledger line |
| 2 | Lay-up blocks binding mid-winter | `machineCapabilityVerdict` → `MACHINE_LAID_UP` (`enablingTool: 'unlay_machine'`); `resolveMachineBinding` attachment laidUp | source-verified | PASS |
| 3 | Lay-up requires covered, intact, uncrowded storage | `coveredShedForLayUp` → `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL` | source-verified | PASS — explicit non-destructive codes |
| 4 | Night lay-up pass runs | `applyMachineLayUp` (night, freezing season auto, or `layUpRequested`) | source-verified | PASS |
| 5 | Cold exposure capped at 8% per night, decaying | `machineColdExposureLossPct` (`Math.min(8, severity × (4 + risk × 16))`); `applyMachineColdExposure` multiplies by `max(0.1, 1/(1+count×0.25))` | source-verified | PASS — and `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` caps the nights per machine-year |
| 6 | Summer diesel in a freeze = 0.25 risk | `coldStartFailureRisk(winterDiesel, freezing)` → `COLD_START_UPSET_PCT = 0.25` | source-verified | PASS |
| 7 | Cold-start refusal at activation | `machineCapabilityVerdict` → `COLD_START_REFUSED` (`enablingTool: 'refuel'`) — only for a tank-bearing unit; the roller has no tank and its cold soak is the water-exposure path | source-verified | PASS |
| 8 | Lay-up reversal is a real priced transition | `unLayUpToolEntry` → `unlay_machine`, clears `laidUp`/year, posts the same storage-prep cost; refuses an unlaid machine with no charge | source-verified | PASS |
| 9 | Cold-start retry is non-destructive | `refuel` winter-grade path sets `winterDiesel` (lot-stamped grade) and the `COLD_START_REFUSED` gate clears | source-verified | PASS |
| 10 | Cold-season wear factor | `COLD_WEAR_MULTIPLIER = 4` vs 0.5 in season in `createMachinerySystem` | source-verified | PASS |

## Trace

- **Public tools / actions / schemas.** `lay_up_machine` (order 72.8, phase `M/A/E`, explicit schema
  `machineId`/`machine_id`/`structureId`/`structure_id`/`daysUntilFreeze`/`fuelLitres`/`dry_run`),
  `unlay_machine` (order 72.85), `draw_machine_from_layup` (order 72.86), `refuel` (order 73).
- **Registration and availability predicate.** `machineryToolEntries` → `TOOL_REGISTRY`; phase gate
  only.
- **Handlers.** `layUpToolEntry`, `unLayUpToolEntry` (`machinery-logistics.ts`).
- **Engine mutation.** `machinery.machines[i].laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`,
  `layUpStructureId`, `layUpDay`; ledger post; Night `applyMachineLayUp` and
  `applyMachineColdExposure` write `condition`, `coldExposureCount`, `coldStartRiskPct`.
- **Scheduler / Night caller.** `createMachinerySystem` runs `applyMachineLayUp` and
  `applyMachineColdExposure` at `clock.phase === 'night'`.
- **Persisted state and invariants.** `machine.laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`,
  `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct`, `winterDiesel`;
  `assertStateInvariants` bounds them.
- **Observation / alert.** `get_machinery_status` (`laidUp`, `layUpYearIndex`, `layUpDay`,
  `coldStartRiskPct`, `coldExposureApplicable`, `winterDiesel`, `setupHint`); `MACHINE_LAID_UP`,
  `MACHINE_COLD_EXPOSURE`, `NO_COVERED_SHED`, and the advisory
  `machineColdExposureComparator` (settlementInput: false).
- **Ledger / NAV settlement.** `repairs` debit / `cash` credit 8500¢ at lay-up and at unlay;
  cold exposure reduces `condition` → lower `resaleValueCents` (NAV).
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#coldStartFailureRisk`,
  `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`,
  `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`,
  `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`,
  `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`,
  `src/farmbench/engine/machinery-system.ts#createMachinerySystem`,
  `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`,
  `src/farmbench/tools/registry/machinery-logistics.ts#unLayUpToolEntry`.
- **Evidence class:** `source-verified`; `tests/unit/entity-readiness/equipment-roller.test.ts`
  (R-05/R-06) covers laid-up refusal and priced unlay (`committed-artifact`).

## Findings raised

None.
