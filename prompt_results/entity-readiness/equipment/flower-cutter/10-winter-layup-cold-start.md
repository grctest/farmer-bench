# Stage 10 — Winter lay-up and cold start

**Stage verdict: Fully functional** (lay-up is a real provider-visible, non-destructive transition with an explicit fee; cold exposure and cold-start gates are capped and disclosed).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `lay_up_machine` charges the published fee and changes stored state | source-verified, resolved | `tools/registry/machinery-logistics.ts#lay_up_machine` (1520): posts one 8,500c `repairs`/`cash` entry, stamps `layUpRequested`/lay-up fields; `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8_500` |
| Lay-up cannot be hitched without an activation path | source-verified | `machine-capability.ts#machineCapabilityVerdict` returns `MACHINE_LAID_UP` with `enablingTool: 'unlay_machine'` (173–184); `unlay_machine` (1754) and `draw_machine_from_layup` (1887) are real transitions |
| Explicit non-destructive lay-up codes | source-verified, resolved | `lay_up_machine` returns `NO_COVERED_STORAGE` (1571), `SHED_FAILED` (1578), `INSUFFICIENT_CASH` (1611) without mutating cash/asset on refusal |
| `machineColdExposureLossPct` caps exposure per night and nights per year | source-verified | `machinery.ts#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (1609); night pass caps count at 2643 and scales loss by exposure count |
| `coldStartFailureRisk` applies the published penalty | source-verified | `machinery.ts#coldStartFailureRisk` (1589) = `COLD_START_UPSET_PCT (0.25)` when freezing and not winter diesel; `engine/machinery-system.ts` uses it for exposure and `machineCapabilityVerdict` returns `COLD_START_REFUSED` with `enablingTool: refuel` |
| Un-lay and cold-start retry are non-destructive | source-verified | `unlay_machine` re-posts the 8,500c fee and clears lay-up stamps; refuel with winter diesel clears the cold-start refusal at the next activation check |

## Complete trace

- **Public tool/action and exact schema.** `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`, `refuel` (winter diesel), `repair_structure` (shed), `get_machinery_status`.
- **Registration and availability predicate.** `lay_up_machine` is provider-visible in `machineryToolEntries`/logistics group; it requires a covered, intact shed with free floor space (`coveredShedForNightLayUp`) and cash ≥ 8,500c; the night pass also lays up machines automatically in freezing season when a shed is available.
- **Handler → engine mutation.** `lay_up_machine` validates shed/cash, posts a balanced ledger line, and stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpRequested:false`; the night `applyMachineLayUp` uses the same fee and notice. Cold exposure deducts condition via `withRecomputedResale` and emits `MACHINE_COLD_EXPOSURE`.
- **Scheduler/Night caller.** Night machinery system runs `applyMachineLayUp`, `applyMachineColdExposure`, `repossessExpiredLeases` in that order (machinery-system.ts:676–682); activation/dispatch consult `machineCapabilityVerdict` for `MACHINE_LAID_UP` / `COLD_START_REFUSED`.
- **Persisted state and invariants.** `machine.laidUp/layUpYearIndex/layUpThroughYearIndex/layUpStructureId/coldExposureCount/lastColdExposureDay/winterDiesel/condition/resaleValueCents`; `assertStateInvariants` post-invoke.
- **Observation/alert.** `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `COLD_START_REFUSED`, `NO_COVERED_SHED` notices with enabling tools; `get_machinery_status` discloses exposure risk and lay-up state.
- **Ledger/NAV settlement.** One 8,500c `repairs` debit per lay-up/unlay; resale recomputed once on any condition write.
- **Exact source symbols.** `tools/registry/machinery-logistics.ts#lay_up_machine`, `#unlay_machine`, `#draw_machine_from_layup`; `engine/machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`, `#MACHINE_LAY_UP_NOTICE`, `#coveredShedForNightLayUp`; `engine/machinery.ts#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#COLD_WEAR_MULTIPLIER`; `scheduler/machine-capability.ts#machineCapabilityVerdict`.

## Resolved since prior audit

- **COMMON-08** (lay-up was a silent Night no-op) is **resolved**: `lay_up_machine` returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and posts one 8,500c line.
- The newly exported cold-start authorities `COLD_START_UPSET_PCT` and `COLD_WEAR_MULTIPLIER` are present in `engine/machinery.ts` (1585, 167).

Back to the [pack index](README.md).
