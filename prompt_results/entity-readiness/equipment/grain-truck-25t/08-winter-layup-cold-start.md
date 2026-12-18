# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional**
Evidence: **source-verified** + **committed-artifact**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 8.1 | `lay_up_machine` is provider-visible with explicit non-destructive codes | `machinery-logistics.ts#lay_up_machine#1520-1750` (`NO_COVERED_STORAGE#1571`, `SHED_FAILED#1578`, `SHED_FULL#1589`, `ALREADY_LAID_UP#1558`, `MACHINE_BUSY#1627`) | Pass (COMMON-08 resolved) | source-verified |
| 8.2 | Lay-up posts 8,500c once | `machinery.ts#MACHINE_LAY_UP_COST_CENTS=8500#2356` (system), `machinery-logistics.ts#1611-1655` (tool cash/repairs ledger line); `machinery-system.ts#2495-2512` (Night pass, skipped when `layUpProtectionActive#2464`) | Pass | source-verified |
| 8.3 | `applyMachineLayUp` invoked at Night by machinery system | `machinery-system.ts#676-678` inside `createMachinerySystem`; function `#2442-2565` | Pass | source-verified |
| 8.4 | Summer diesel in a freeze carries `coldStartFailureRisk` 0.25 | `machinery.ts#COLD_START_UPSET_PCT=0.25#1585`, `#coldStartFailureRisk#1589-1595`; stamped as `coldStartRiskPct` on status `#751-759` and on Night exposure `#2655` | Pass | source-verified |
| 8.5 | Cold exposure ≤8% per night, at most 6 nights/year, persisted | `machinery.ts#machineColdExposureLossPct#1615-1632` (`min(8, …)`); `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP=6#1609`; `machinery-system.ts#2643` (`if exposureCount >= CAP return machine`), `#2653-2659` writes condition via `withRecomputedResale` and increments `coldExposureCount` | Pass (TR-COLD-CAP resolved) | source-verified |
| 8.6 | Feb–Apr axle frost restriction enforced in cold months | `calibrated-livestock.ts#springFrostMonths=[2,3,4]#671`, `axleLimitLb#710-713` = 15,000 lb; gates in `crop-haul.ts#432-448` and `registry-work-order-activation.ts#582-609` | Pass | source-verified |

## Complete trace

- **Public tool / action + schema.** `lay_up_machine` (`machinery`, `lay_up_machine`, `M/A/E`, generated closed schema `machineId` + optional `structureId`); `unlay_machine` and `draw_machine_from_layup` (`machinery`, `M/A/E`); `refuel` with `grade: winter` (`machinery`, `refuel`, `M/A/E`); `get_machinery_status` (`machinery`, `status`, `*`).
- **Registration and availability.** All single-registered; `lay_up_machine` order 75.5 (`machinery-logistics.ts#1520`); requires cash ≥8,500c (`#1611-1627`), intact covered shed with free floor space (`#1571-1589`), and no active/reserved work order (`#1627`).
- **Handler.** `lay_up_machine#1546-1740`: machine/shed/cash/busy checks, explicit NO_COVERED_STORAGE/SHED_FAILED/SHED_FULL codes, one ledger posting of 8,500c (`#1650-1655`), stamps `laidUp`, `layUpYearIndex`, `layUpStructureId`, `layUpDay`; `draw_machine_from_layup` enables next-season recovery.
- **Engine mutation.** `applyMachineLayUp#2442-2565` (automatic Night pass) charges 8,500c and stamps lay-up when a covered shed exists; `applyMachineColdExposure#2572-2677` writes `condition`, `resaleValueCents`, `coldStartRiskPct`, `lastColdExposureYearIndex/Day`, `coldExposureCount`; `refuel` with winter grade clears `coldStartRiskPct` (`machinery-logistics.ts#958, #1070`).
- **Scheduler / Night caller.** `createMachinerySystem#676-683` calls lay-up then cold exposure then lease repossession; non-freezing nights clear stale `coldStartRiskPct` (`#2594-2610`); lay-up is skipped for out-of-service/busy/failed-shed units (`#2481-2487`, `#2414-2419`).
- **Persisted state and invariants.** `machine.laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay`, `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct`, `condition`, `resaleValueCents`; `assertStateInvariants` post-invoke/post-tick; lay-up shed references validated (`invariants.ts#791-803`).
- **Observation / alert.** `get_machinery_status#729-777` publishes `winterDiesel`, `coldStartRiskPct`, `coldExposureApplicable`, `laidUp`, `layUpYearIndex/Day`, `freezing`, `freezingBasis`, `setupHint`; notices `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, `NO_COVERED_SHED`, `SPRAYER_BOOM_DRAINED` with enabling tools (`machinery-system.ts#2541-2562, #2665-2675`).
- **Ledger / NAV settlement.** One 8,500c `repairs` debit / `cash` credit per lay-up, guarded against duplicate by `layUpProtectionActive` at Night and by `ALREADY_LAID_UP` at the tool; cold loss changes condition → NAV via `withRecomputedResale` but posts no cash.
- **Exact source symbols.** `engine/machinery.ts#1585-1632, #1609, #561-574`; `engine/machinery-system.ts#2356-2359, #2388-2419, #2442-2565, #2572-2677, #676-683`; `tools/registry/machinery-logistics.ts#1520-1750, #1754-1966`; `engine/calibrated-livestock.ts#670-671, #700-713`; `engine/crop-haul.ts#432-448`; `tools/registry-work-order-activation.ts#582-609`.
- **Evidence class.** source-verified; constants also committed-artifact via catalog/calibrated tables.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ✓ · Repeatable ✓ (source-level). Both prior concerns (silent Night no-op, uncapped cold exposure) are resolved in current source.

Back to the [pack index](README.md).
