# 8. Winter lay-up and cold start

## Scope

`lay_up_machine` at 8,500¢, the Night `applyMachineLayUp`; cold-start risk 0.25 with summer diesel in a freeze; `machineColdExposureLossPct` up to 8%/night and its annual exposure cap; all persisted state (not just a notice).

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| `lay_up_machine` posts 8,500¢ once | `tools/registry/machinery-logistics.ts#layUpToolEntry` (line 1529) → `MACHINE_LAY_UP_COST_CENTS` (machinery-system.ts:2513 = 8,500); ledger `repairs`/`cash` | source-verified | Pass |
| Lay-up needs a covered, intact shed | `coveredShedForLayUp` + `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`; `SHED_SQ_FT_PER_IMPLEMENT=200`, opening `machine_shed` capacity 3,000 sq_ft (15 slots) | source-verified | Pass |
| Night pass claims `applyMachineLayUp` | `machinery-system.ts#createMachinerySystem` line 728: `if phase === night → applyMachineLayUp(next, clock)`; auto in freezing season for idle machines without existing protection | source-verified | Pass |
| Cold-start risk = 0.25 with summer diesel in a freeze | `machinery.ts#COLD_START_UPSET_PCT=0.25`, `#coldStartFailureRisk` (1664); `machineCapabilityVerdict` returns `COLD_START_REFUSED` with `enablingTool: 'refuel'`; `get_machinery_status` shows `coldStartRiskPct` | source-verified | Pass |
| Cold exposure ≤ 8%/night, decaying, annual cap | `machinery.ts#machineColdExposureLossPct` (1690), `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP=6`; `applyMachineColdExposure` (2721) applies `loss = baseLoss × max(0.1, 1/(1+count×0.25))` and stops after 6 charged nights per machine-year | source-verified | Pass (current source has the cap; the prompt's "no annual cap" note is stale) |
| Lay-up protects the machine | `layUpCoverActive` / `layUpProtectionActive` (shed standing) skip cold exposure; `laidUp` gates `machineCapabilityVerdict` (`MACHINE_LAID_UP`) and `capacityResourcesForState` | source-verified | Pass |
| Persisted, not notice-only | `applyMachineColdExposure` writes condition via `withRecomputedResale` and stamps `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount`; `applyMachineLayUp` write `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay`; both post ledger entries | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `lay_up_machine` (order 72.8, M/A/E), hand-written schema: `machineId`/`machine_id`, `structureId`/`structure_id`, `dry_run` (plus two unread properties — F-UT75-03). `unlay_machine`/`draw_machine_from_layup` follow. |
| Registration / availability | `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts` spreads `layUpToolEntry` etc.); phase-admitted M/A/E. |
| Handler | `lay_up_machine` resolves machine/shed, returns `UNKNOWN_MACHINE`, `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`; on `dry_run` returns `PREVIEW_ONLY` with cost and days to freeze; otherwise posts 8,500¢ and stamps the lay-up seam (draining a sprayer boom if needed). |
| Engine mutation | `machine.laidUp`, `layUpRequested`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, optional `sprayerLayUp`; Night auto path does the same, plus `MACHINE_LAID_UP` notice; `applyMachineColdExposure` lowers `condition` and recomputes resale. |
| Scheduler / Night caller | `createMachinerySystem` Night pass (line 728) calls `applyMachineLayUp`, then `applyMachineColdExposure` (2721); `repossessExpiredLeases`, `settleMachineSpills`, `applyYardTankLeak` follow in the same Night block. |
| Persisted state & invariants | Lay-up flags and year stamps; `coldStartRiskPct`, `coldExposureCount`, `lastColdExposureYearIndex/Day`; condition 0..100; `assertStructureReferences` rejects a dangling `layUpStructureId`; dispatch checks invariants on post-invoke state. |
| Observation / alert | `get_machinery_status` `laidUp`, `layUpYearIndex`, `coldStartRiskPct`, `freezing`, `coldExposureApplicable`, `winterDiesel`; notices `MACHINE_LAID_UP`/`MACHINE_COLD_EXPOSURE` (maps to `lay_up_machine`), cold-start alert maps to `refuel`. |
| Ledger / NAV settlement | 8,500¢ `repairs` debit / `cash` credit once (tool or Night auto), no double post (`layUpRequested: false`, `layUpYearIndex` current year); cold-soak loss lowers NAV via `withRecomputedResale`. |
| Exact source symbol(s) | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS`, `#applyMachineLayUp`, `#applyMachineColdExposure`; `engine/machinery.ts#COLD_START_UPSET_PCT`, `#coldStartFailureRisk`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#isFreezingSeason`; `tools/registry/machinery-logistics.ts#layUpToolEntry`; `tools/registry/machinery-repair.ts` etc. |

## Notes

- `machineColdExposureLossPct` returns `min(8, severity × (4 + risk×16))` where severity = clamp((2 − temp)/10, 0, 1). At 0 °C with summer fuel (risk 0.25) it is 8%; the Night pass then decays it by `1/(1 + exposureCount×0.25)` and stops after 6 charged nights per machine-year — so the worst-case annual condition loss is bounded (~32%), not unbounded.
- The prompt's "UT-03 no annual cold-exposure cap" is no longer true in current source: `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is applied at line ~2792. Treat as resolved; do not re-report.
- A laid-up machine is also excluded from `capacityResourcesForState` and from binding (`MACHINE_LAID_UP`), and remains protected through the following spring via `layUpThroughYearIndex`.

## Stage status

**Fully functional** (source-verified): lay-up and cold exposure are live, state-derived, posted once and bounded. No runtime probe.
