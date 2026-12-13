# Stage 8: Winter lay-up and cold start

Verdict: **Partial**. Lay-up, the 0.25 cold-start risk and the 8%/night exposure
cap are real; the prompt's "6 nights per year" cap is not implemented.

Trace: `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts`)
or the automatic Night pass `applyMachineLayUp`
(`src/farmbench/engine/machinery-system.ts:2476-2599`) → `laidUp`/
`layUpYearIndex`/`layUpThroughYearIndex` → shed cover gate
`layUpCoverActive` (`machinery-system.ts:2442-2453`) → cold exposure
`applyMachineColdExposure` (`machinery-system.ts:2606-2704`) →
`machineColdExposureLossPct` (`src/farmbench/engine/machinery.ts:1688-1705`) →
capability cold refusal (`machine-capability.ts:273-300`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Lay-up charges 8,500¢ | `MACHINE_LAY_UP_COST_CENTS` `machinery-system.ts:2390`; posting `2530-2545` | One repairs/cash entry | source-verified |
| Persists across the year boundary | `layUpYearIndex`, `layUpThroughYearIndex = year+1` `machinery-system.ts:2556-2558`; `layUpProtectionActive` `2423-2433` | Protection survives into the next year and is refused for binding (`MACHINE_LAID_UP`) | source-verified |
| Cold-start failure 0.25 with summer diesel in a freeze | `COLD_START_UPSET_PCT` `machinery.ts:1654`; `coldStartFailureRisk` `1657-1663` | 0.25 only when freezing and not winter diesel | source-verified |
| Exposure loss capped 8%/night | `machineColdExposureLossPct` `machinery.ts:1700-1704` (`Math.min(8, …)`) | Matches | source-verified |
| Capped 6 nights/year | searched `coldExposure`, `MAX_COLD`, machinery-system | Not implemented; instead loss decays `1/(1+0.25×count)` floored at 0.1 (`machinery-system.ts:2667-2675`) with no annual count cap | source-verified (absence) |
| Failed cold start is recoverable | `COLD_START_REFUSED` with `enablingTool:'refuel'` `machine-capability.ts:286-300`; `coldStartRiskPct` alert and `FUEL_GELLING_RISK` notice `machinery-system.ts:2291-2341` | Winter fuel or thaw clears it | source-verified |
| Spring calibration cannot be silently skipped | `calibrate_equipment` gates `MACHINE_LAID_UP` (`machinery-logistics.ts:169-182`) and `FROZEN_GROUND` (`195-206`) | Explicit refusal with recovery hint (`unlay_machine`, thaw) | source-verified |

## Findings

- **COLD-EXPOSURE-CAP** (Medium): the documented six-night annual cap is absent.
  A machine left out accumulates loss every freezing night (decayed but never
  zero until the 0.1 floor), so exposure is bounded per night but not per year.
  Fix: add a persisted annual cap (e.g. 6 charged nights via
  `coldExposureCount`) in `applyMachineColdExposure`, or document the decay as
  the intended bound. Positive regression: 7 freezing nights charge 6. Negative:
  the seventh night charges nothing while the machine is still unprotected.
