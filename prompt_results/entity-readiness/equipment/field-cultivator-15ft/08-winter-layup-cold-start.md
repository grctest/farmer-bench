# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional**

## Claim under test

`applyMachineLayUp` charges 8,500¢ and persists an off-season state across the year boundary; `coldStartFailureRisk` gives 0.25 failure when summer diesel is used in a freeze; `machineColdExposureLossPct` caps exposure loss at 8% per night and 6 nights per year; a failed cold start has an actionable recovery and frozen ground blocks a spring pass even if the tractor starts.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Lay-up tool provider-visible | `lay_up_machine` registered with explicit non-destructive codes `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY` | `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (~L1518-1677) | source-verified |
| 8,500¢ single posting | `MACHINE_LAY_UP_COST_CENTS = 8_500`; tool posts one `repairs` debit / `cash` credit; Night `applyMachineLayUp` posts once with `layUpProtectionActive` guard | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (~L2356), `#applyMachineLayUp` (~L2442-2555); `machinery-logistics.ts` (~L1642-1658) | source-verified |
| Cross-year persistence | `layUpYearIndex = yearIndex`, `layUpThroughYearIndex = yearIndex+1`; `machineLaidUpForYear` and `layUpProtectionActive` gate work | `machinery.ts#machineLaidUpForYear` (~L733-738); `machinery-system.ts#layUpProtectionActive` (~L2389-2399) | source-verified |
| Cold-start 0.25 | `COLD_START_UPSET_PCT = 0.25`; `coldStartFailureRisk(winterDiesel, freezing) = freezing ? (winterDiesel ? 0 : 0.25) : 0` | `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `#coldStartFailureRisk` (~L1585-1595) | source-verified |
| Exposure ≤8%/night | `machineColdExposureLossPct = round(min(8, severity×(4 + risk×16)))`, severity = clamp((2−T)/10) | `machinery.ts#machineColdExposureLossPct` (~L1615-1632) | source-verified |
| 6-night annual cap | `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; `applyMachineColdExposure` increments `coldExposureCount` and returns unchanged once cap reached | `machinery.ts` (~L1608-1609); `machinery-system.ts#applyMachineColdExposure` (~L2639-2643) | source-verified |
| Laid-up machine exempt | `applyMachineColdExposure` skips machines with `layUpCoverActive`, and exposure loss is zero under a valid shed | same (~L2622-2628); `machinery-system.ts#layUpCoverActive` (~L2408-2419) | source-verified |
| Cold-start refusal + recovery | `machineCapabilityVerdict` returns `COLD_START_REFUSED` with `enablingTool:'refuel'`; `FUEL_GELLING_RISK → refuel` notice | `machine-capability.ts` (~L266-289); `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (~L4425) | source-verified |
| Frozen ground blocks spring pass | `workWindowGateForOrder`/scheduler `TRAFFICABILITY` gate applies to `till` even after the tractor starts; frost work-window gate | `registry-work-orders.ts` (~L1056-1069); `scheduler/index.ts` (~L601-606); `scheduler/carry-over.ts` (~L676-683) | source-verified |

## Full trace

- **Public tool / action.** `lay_up_machine {machineId, structureId?, daysUntilFreeze?, fuelLitres?, dry_run?}`; `unlay_machine` (enabling tool for `MACHINE_LAID_UP`); `refuel {machineId, litres}`; `calibrate_equipment {kind:'calibrator'...}` n/a — cold fuel via refuel.
- **Registration/availability.** `lay_up_machine` in `machineryLogisticsToolEntries`; spread once; phase `M/A/E`. Night `applyMachineLayUp` is a system hook in `createMachinerySystem`.
- **Handler → engine mutation.** Tool validates shed cover/skill/cash/busy, posts 8,500¢ once, stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`. Night pass lays up idle machines in an intact covered shed on a freezing night and posts once. `applyMachineColdExposure` (night) charges bounded condition loss through `withRecomputedResale`, stamps `coldStartRiskPct` and `coldExposureCount`, emits `MACHINE_COLD_EXPOSURE`.
- **Scheduler/Night.** `machineLaidUpForYear` blocks binding; `layUpCoverActive` exempts from exposure; exposure only on freezing-season nights; once-per-day stamp prevents double charge.
- **Persisted state / invariants.** Lay-up stamps and `coldExposureCount` persisted; `assertMachineLayUpStructureRefs` invariant checks a laid-up machine references a known structure (`invariants.ts` ~L791-805); dispatcher asserts post-invoke.
- **Observation.** `MACHINE_COLD_EXPOSURE → lay_up_machine`, `MACHINE_LAID_UP → unlay_machine`, `COLD_START_REFUSED → refuel`, `FUEL_GELLING_RISK → refuel` (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`).
- **Ledger/NAV.** Lay-up 8,500¢ posted once; cold exposure is a condition/resale write through the stable basis (no separate cash mint).
- **Recovery.** No covered shed → `NO_COVERED_STORAGE`; failed shed → `SHED_FAILED`; summer diesel in freeze → `refuel` with winter fuel; frozen field → wait/`end_day`.

## Note

`automatic = true` in `applyMachineLayUp` means the Night pass lays up idle machines in an intact shed on a freezing night even without the tool, charging 8,500¢ once; the explicit tool remains provider-visible and gives the agent a deliberate, non-destructive path (COMMON-08 resolved). The previously reported missing six-night cold-exposure cap is now present and live.

Back to [index](README.md).
