# 09 — Winter lay-up and cold start

Stage verdict: **Fully functional (source-verified)**.
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Lay-up cost | `MACHINE_LAY_UP_COST_CENTS = 8_500` | `src/farmbench/engine/machinery-system.ts` | source-verified |
| Tool lay-up | `lay_up_machine` posts one `repairs`/`cash` debit of 8,500¢ and stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex = year + 1`, `layUpStructureId` | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | source-verified |
| Explicit failure codes | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS` — no state change | same | source-verified |
| Cannot hitch while laid up | `machineLaidUpForYear` blocks `machineCapabilityVerdict`, `resolveMachineBinding` and `configure_machine` with `MACHINE_LAID_UP`, `enablingTool: 'unlay_machine'` | `src/farmbench/engine/machinery.ts#machineLaidUpForYear`; consumers | source-verified |
| Night lay-up | freezing season lays up idle machines with a covered shed; emits `MACHINE_LAID_UP`; no shed → `NO_COVERED_SHED` notice | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| Cold exposure cap | `machineColdExposureLossPct` = min(8, severity × (4 + 0.25×16)) — hard cap 8% | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | source-verified |
| Exposure decays | `loss = baseLoss × max(0.1, 1 / (1 + exposureCount × 0.25))` | `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` | source-verified |
| Exposure cap per year | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` nights per machine-year | `src/farmbench/engine/machinery.ts` | source-verified |
| Cold-start risk | `coldStartFailureRisk(winterDiesel, freezing)` = 0.25 when summer fuel in freezing weather | `#coldStartFailureRisk`; `COLD_START_UPSET_PCT = 0.25` | source-verified |
| Cold-start gate | `machineCapabilityVerdict` refuses fuelled machine with `COLD_START_REFUSED`, `enablingTool: 'refuel'` | `src/farmbench/engine/scheduler/machine-capability.ts` | source-verified |
| Picker cold-start | picker has no onboard tank so the tractor carries the cold-start/fuel decision; picker itself is `winterExposureEligible` and can suffer cold exposure | catalog; `applyMachineColdExposure` | source-verified |
| Lay-up protection | `layUpCoverActive` requires the shed to exist and stand (condition > failure threshold); a failed/sold shed resumes cold soak | `src/farmbench/engine/machinery-system.ts#layUpCoverActive` | source-verified |
| Non-destructive un-lay | `unlay_machine` clears lay-up stamps and charges 8,500¢ (no condition/resale change); `draw_machine_from_layup` clears with zero charge when no extra storage entry is due | `unlay_machine`, `draw_machine_from_layup`; notice `MACHINE_UNLAID_UP` | source-verified |
| Cold-start retry | refusal happens at activation before work; refuel to winter diesel clears risk on the next attempt | activation preflight; `coldStartFailureRisk` | source-verified |
| Ledger/NAV | one 8,500¢ post; `withRecomputedResale` on cold-exposure condition loss; no NAV mint | `applyMachineColdExposure`; `postLedgerEntry` | source-verified |

## Trace

- **Tools**: `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`
  (all provider-visible in `machinery-logistics.ts`), plus `refuel` for winter
  diesel.
- **Engine mutation**: `applyMachineLayUp` (Night automatic) and the
  `lay_up_machine` handler write `laidUp` stamps; `applyMachineColdExposure`
  writes condition and `coldStartRiskPct`; `applyMachineFireDamage` exempts
  laid-up units.
- **Scheduler/Night**: `applyMachineLayUp` and `applyMachineColdExposure` run
  inside `createMachinerySystem` on the Night phase.
- **Persisted state**: `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`,
  `layUpStructureId`, `coldStartRiskPct`, `coldExposureCount`,
  `lastColdExposureYearIndex/Day`, `winterDiesel`, `winterExposureEligible`.
- **Observation/alert**: `MACHINE_LAID_UP` / `MACHINE_COLD_EXPOSURE` /
  `NO_COVERED_SHED` notices; machine view publishes `laidUp`, `coldStartRiskPct`
  and `freezing`; `machineColdExposureComparator` publishes the avoided-loss
  advisory with `settlementInput: false`.
- **Ledger/NAV**: 8,500¢ storage-prep debit; cold exposure reduces condition and
  recomputes resale.
- **Invariants**: machine seam invariants cover lay-up/date fields; a laid-up
  unit is excluded from available work capacity.

## Notes

- The storage shed is a real dependency: without a `machine_shed` structure with
  free floor space, both the tool and the Night pass disclose `NO_COVERED_STORAGE`
  / `NO_COVERED_SHED` instead of silently charging.
