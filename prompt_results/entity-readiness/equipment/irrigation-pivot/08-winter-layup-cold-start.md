# 08 — Winter lay-up and cold start

## Scope

Winterisation deadline, `lay_up_machine`/`winterise_irrigation`, `applyMachineLayUp` at Night, missed-winterisation burst, cold-start risk with summer diesel, and cold exposure caps.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Winterisation deadline | `src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY = 280`; `winterisationStatus` returns `{winterised, overdue, dueDay}`; overdue when `day > 280` and not winterised | source-verified |
| Winterisation fee | `WINTERISATION_COST_CENTS = 6_000` posted to `utilities`/`cash` by `createWinteriseIrrigationWorkOrder`; `winterise_irrigation` (phase `M/A/E`) stamps `field.winterisedYearIndex/Day` (direct or via completion); repeat call returns `ALREADY_CONTAINED` with no second debit | source-verified |
| Burst consequence | `src/farmbench/engine/water-rights.ts#burstPipeOutcome` (deterministic: not winterised + overdue + cold snap) → `failed`, `burstUntilDay = day + BURST_REPAIR_WINDOW_DAYS (21)`, `repairCostCents = BURST_PIPE_REPAIR_COST_CENTS (65_000)` | source-verified |
| Burst Night writer | `src/farmbench/engine/agronomy-field-weather.ts` Night branch calls `winterisationStatus` + `burstPipeOutcome`, pushes `BurstRepairRecord` + `BURST_PIPE` notice; `src/farmbench/engine/agronomy.ts` stamps `applyBurstToField(...)`, `burstCostPosted: true`, and settles the charge once | source-verified |
| Burst repair | `repair_burst_pipe` (infrastructure, phase `M/A/E`): clears the stamp, does not double-charge when `burstCostPosted`; `pipeBurstIrrigationGate` refuses irrigation with `PIPE_BURST_ACTIVE` | source-verified |
| Lay-up at Night | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` runs in the Night pass (`if (clock.phase === 'night')`), lays up every idle machine during the freezing season (`isFreezingSeason(day)` = day ≤45 or ≥330) at `MACHINE_LAY_UP_COST_CENTS = 8_500` (`repairs`/`cash`), requires a covered intact `machine_shed` with free `SHED_SQ_FT_PER_IMPLEMENT = 200`; otherwise `NO_COVERED_SHED` notice | source-verified |
| Lay-up tool | `lay_up_machine` (order 72.8, phase `M/A/E`): `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` / `MACHINE_BUSY` / `INSUFFICIENT_FUNDS` / `ALREADY_LAID_UP`, one 8,500¢ debit, stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId` | source-verified |
| Unlay | `unlay_machine` clears the stamp at the storage cost; `draw_machine_from_layup` is the companion | source-verified |
| Cold-start risk | `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT = 0.25`; `coldStartFailureRisk(winterDiesel, freezing)` = 0 if not freezing, 0 if winter diesel, else 0.25; `sprayerWaterFreezeRisk` reuses 0.25 | source-verified |
| Cold exposure | `machineColdExposureLossPct(temp, risk) = min(8, clamp((2 − temp)/10) * (4 + risk*16))`; Night `applyMachineColdExposure` charges a decaying share `max(0.1, 1/(1 + count*0.25))`, capped at `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` exposures/year, skipped when `layUpCoverActive` | source-verified |
| Cold wear | `COLD_WEAR_MULTIPLIER = 4` (see stage 3); work in freezing ground wears 4× | source-verified |
| Observation | `MACHINE_LAID_UP`, `NO_COVERED_SHED`, `MACHINE_COLD_EXPOSURE`, `BURST_PIPE`, `SERVICE_DUE` notices; `get_machinery_status` publishes `coldStartRiskPct`, `laidUp`, `layUpYearIndex/Day`, `coldExposureApplicable`; field water observation names `nextRejectionCode: PIPE_BURST_ACTIVE` | source-verified |
| Persisted state | `field.winterisedYearIndex/Day`, `field.burstUntilDay`, `field.burstCostPosted`; `machine.laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `coldStartRiskPct`, `coldExposureCount`, `lastColdExposureYearIndex/Day` | source-verified |
| Invariants | `invariants-foundation.ts` validates `winterisedYearIndex/Day` and `pivotUniformityPct`; `assertMachineInstallSeam` validates install; state is structurally valid | source-verified |

## Gate results

| Gate | Result |
|---|---|
| Exposed | Pass — `winterise_irrigation`, `lay_up_machine`, `unlay_machine`, `repair_burst_pipe`, `get_machinery_status` |
| Reachable | Pass — the machine shed (3,000 sq ft = 15 slots) exists in the opening scenario; winterisation is reachable for any field with a water right/pivot |
| Executed | Pass — the Night machinery pass runs `applyMachineLayUp`; the agronomy Night pass writes the burst |
| Effective | Pass — missed winterisation bursts pipes and blocks irrigation for 21 days; lay-up suppresses cold exposure; cold start is 0.25 risk |
| Observable / recoverable | Pass — `BURST_PIPE` names `repair_burst_pipe`; `NO_COVERED_SHED` names `lay_up_machine`; `MACHINE_COLD_EXPOSURE` names `lay_up_machine` |
| Settled / durable | Pass — 6,000¢ winterisation and 65,000¢ burst repair post once; stamps persist across the year boundary (a new year re-arms winterisation) |
| Repeatable | Pass — second freeze season re-runs; `layUpThroughYearIndex` protects through spring |

## Findings in this stage

- **F-04 (Medium)** — `winterise_irrigation` is not bound to a delivered/installed pivot (winter-fee caveat). See [findings-and-fixes.md](findings-and-fixes.md).
- **F-03 (Medium)** — 500 km odometer fires at 50 h, so a pivot parked after winter lay-up hits service earlier than 100 h. See [findings-and-fixes.md](findings-and-fixes.md).
- **F-07 (Low)** — winterisation (6,000¢ utilities) and lay-up (8,500¢ repairs) are two distinct authorities; the prompt conflates them. See [findings-and-fixes.md](findings-and-fixes.md).

## Notes

- `applyMachineLayUp` lays up **every idle machine** at the first freezing-season Night, charging 8,500¢ each, limited by shed free capacity. A farm with a full shed will see `NO_COVERED_SHED` and exposed machines (correct, but a cost/space planning burden).
- `machineColdExposureLossPct` is exposed to observability via `machineColdExposureComparator` (`settlementInput: false`), which is advisory only.

## Stage outcome

**Partially functional** — the winterisation/burst/cold loop is real and consequential; the asset-binding gap and the odometer interaction remain.

**Evidence class:** source-verified. **Runtime:** not probed.
