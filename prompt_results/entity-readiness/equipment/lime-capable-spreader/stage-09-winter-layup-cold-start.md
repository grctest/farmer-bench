# Stage 9: Winter lay-up and cold start

Verdict: **Partial**, with finding **COLD-EXPOSURE-CAP** (the six-night annual cap is absent).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `lay_up_machine` (`machinery-logistics.ts:1566-1740`), `unlay_machine` (`:1805-1900`). |
| Schema | `machineId`, `structureId`, `daysUntilFreeze`, `fuelLitres`, `dry_run`; `unlay_machine` takes `machineId`, `dry_run`. |
| Codes | `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY`. |
| Cost | `MACHINE_LAY_UP_COST_CENTS` 8,500 (`machinery-system.ts:2390`), one `repairs`/`cash` line. |
| State | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `layUpStructureId`. |
| Binding gate | `MACHINE_LAID_UP` with `enablingTool: unlay_machine` (`machine-capability.ts:171-186`). |
| Night lay-up | `applyMachineLayUp` (`machinery-system.ts:2476-2603`). |
| Cold exposure | `applyMachineColdExposure` (`:2606-2704`), once per machine-day, skipped when covered. |
| Per-night cap | `#machineColdExposureLossPct` (`machinery.ts:1688-1705`): `min(8, …)`. |
| Annual cap | **None**; `coldExposureCount` damps by `max(0.1, 1/(1+count×0.25))` (`machinery-system.ts:2667-2686`) but nights are unbounded. |
| Cold start | `#coldStartFailureRisk` (`machinery.ts:1657-1663`): 0.25 for summer diesel below freezing; `COLD_START_REFUSED` at activation (`machine-capability.ts:276-288`); winter diesel clears it. |
| Persisted state | `coldStartRiskPct`, `coldExposureCount`, `lastColdExposureYearIndex/Day`, `winterDiesel`. |
| Observation / alert | `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, cold-start alert; `get_machinery_status` cold fields. |
| Ledger / NAV | 8,500¢ prep; cold loss writes condition/resale. |
| Evidence class | source-verified. |

## Assessment

Lay-up is a priced, reversible state change: a laid-up spreader is refused binding until `unlay_machine`, and un-lay-up is a real transition. Cold exposure is capped per night at 8% but not per year, so a long uncovered freeze keeps charging. The 0.25 summer-diesel start penalty is applied and cleared by winter diesel or by the end of the freeze.

## Gaps

- **COLD-EXPOSURE-CAP** (Medium).
- Low: `applyMachineLayUp` has `const automatic = true` (`:2477`), making the explicit-request branch dead code.
