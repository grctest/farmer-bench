# Stage 9 — Winter lay-up and cold start

**Verdict: functional in source.**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Lay-up tool | `lay_up_machine { machineId }` at order 72.8; refuses `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS` and posts one `8500` c `repairs`/`cash` entry on success | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | source-verified |
| Stored state | Lay-up stamps `laidUp`, `layUpYearIndex`, `layUpStructureId`, `layUpThroughYearIndex`; the capability verdict and `configure_machine` refuse a laid-up unit with `MACHINE_LAID_UP` (`enablingTool: unlay_machine`) | `src/farmbench/engine/scheduler/machine-capability.ts`, `src/farmbench/tools/registry/machinery-configure.ts` | source-verified |
| Night lay-up | In the freezing season `applyMachineLayUp` lays up idle machines automatically when a covered shed has free floor space, else emits one `NO_COVERED_SHED` notice | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Cold exposure | `machineColdExposureLossPct = min(8, severity × (4 + risk×16))` percent, severity from °C below freezing; `coldStartFailureRisk` = 0.25 for summer diesel in freezing weather, 0 for winter diesel | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` | source-verified |
| Cold start gate | A unit with an on-board tank and summer diesel in freezing conditions is refused `COLD_START_REFUSED` with `enablingTool: refuel` | `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |
| Exposure notice | Night cold exposure posts `MACHINE_COLD_EXPOSURE` with `enablingTool: lay_up_machine`; the comparator is an advisory read (`settlementInput: false`) | `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/machinery.ts#machineColdExposureComparator` | source-verified |
| Un-lay / retry | `unlay_machine` and `draw_machine_from_layup` are registered non-destructive transitions; a cold-start refusal leaves the machine state intact for retry after refuel/thaw | `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |

## Trace

- **Tool → engine:** `layUpToolEntry` validates shed coverage/free space/cash and
  writes the lay-up stamp plus one balanced ledger posting.
- **Night:** `applyMachineLayUp` → `applyMachineColdExposure` run every Night; a
  laid-up unit is exempt from exposure loss (`layUpProtectionActive`).
- **Persisted state:** `laidUp`, `layUpYearIndex`, `layUpStructureId`,
  `coldExposureCount`, `lastColdExposureDay`, `coldStartRiskPct`.
- **Observation:** `machines` observation block publishes `laidUp`, `freezing`,
  `coldStartRiskPct`, `layUpStructureId`; `lay_up_machine` is the named enabling
  tool on the cold-exposure notice.

## Notes

- The planter itself has no on-board diesel tank, so it freezes through the
  `winterExposureEligible` water-freeze path; the `COLD_START_REFUSED` fuel gate
  applies to the tractor power unit.
- Lay-up is a per-crop-year stamp; the next year's rollover does not leave a stale
  slot because `machineLaidUpForYear` compares `layUpYearIndex` to the clock.