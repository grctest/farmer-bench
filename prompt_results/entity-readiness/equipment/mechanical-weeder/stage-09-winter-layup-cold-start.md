# Stage 9: Winter lay-up and cold start

Verdict: **Partial**, with finding **COLD-EXPOSURE-CAP** (the six-night annual cap is absent).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Public tool/action | `lay_up_machine` (`machinery-logistics.ts:1566-1740`), `unlay_machine` (`:1805-1900`). |
| Codes | `ALREADY_LAID_UP`, `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `MACHINE_BUSY`, `PREVIEW_ONLY`. |
| Cost | `MACHINE_LAY_UP_COST_CENTS` 8,500 (`machinery-system.ts:2390`). |
| State | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay`, `layUpStructureId`. |
| Binding gate | `MACHINE_LAID_UP` + `enablingTool: unlay_machine` (`machine-capability.ts:171-186`). |
| Night lay-up | `applyMachineLayUp` (`machinery-system.ts:2476-2603`). |
| Cold exposure | `applyMachineColdExposure` (`:2606-2704`); per-night cap `min(8, …)` (`machinery.ts:1688-1705`); no annual cap, only `coldExposureCount` damping (`machinery-system.ts:2667-2686`). |
| Cold start | `#coldStartFailureRisk` (`machinery.ts:1657-1663`): 0.25 summer diesel in freeze; `COLD_START_REFUSED` (`machine-capability.ts:276-288`). |
| Persisted state | `coldStartRiskPct`, `coldExposureCount`, day/year stamps, `winterDiesel`. |
| Observation | `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`, cold-start alert. |
| Ledger / NAV | 8,500¢ prep; cold loss writes condition/resale. |
| Evidence class | source-verified. |

## Assessment

Lay-up is priced and reversible; a laid-up weeder is refused binding until
`unlay_machine`. Per-night cold loss is capped at 8%, but nothing stops a seventh
night from charging. The 0.25 start penalty applies and clears with winter
diesel or the end of the freeze.

## Gaps

- **COLD-EXPOSURE-CAP** (Medium).
- Low: `applyMachineLayUp` `const automatic = true` (`:2477`) makes the explicit-request branch dead.
