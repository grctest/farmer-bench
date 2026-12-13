# Stage 8: Winter lay-up and cold start

Verdict: **Partial**. Lay-up and cold-start risk are real; the six-night annual
cold-exposure cap is not implemented.

Trace: `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts`) /
Night `applyMachineLayUp` (`src/farmbench/engine/machinery-system.ts:2476-2599`)
→ `laidUp`/`layUpYearIndex` → cold exposure
`applyMachineColdExposure` (`2606-2704`) → `machineColdExposureLossPct`
(`src/farmbench/engine/machinery.ts:1688-1705`) → `coldStartFailureRisk`
(`1657-1663`) → frozen ground pause (`machinery-system.ts:300-310`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Lay-up 8,500¢, persists across year | `MACHINE_LAY_UP_COST_CENTS` `machinery-system.ts:2390`; stamps `2556-2558`; protection `2423-2433` | Matches | source-verified |
| Cold-start 0.25 in a freeze with summer diesel | `machinery.ts:1654-1663` | Matches; `COLD_START_REFUSED` names `refuel` | source-verified |
| 8%/night cap | `machinery.ts:1700-1704` | Matches | source-verified |
| 6 nights/year cap | searched `coldExposure`, `MAX_COLD` | Absent; decay `1/(1+0.25×count)` floor 0.1 (`machinery-system.ts:2667-2675`) | source-verified (absence) |
| Failed cold start recoverable | `machine-capability.ts:286-300`; `FUEL_GELLING_RISK` `machinery-system.ts:2291-2341` | Refuel/thaw | source-verified |
| Frozen ground blocks spring till even if the tractor starts | frozen pause `machinery-system.ts:300-310, 539-548` | Yes, independent of the fuel gate | source-verified |

## Findings

- **COLD-EXPOSURE-CAP** (Medium): no annual cap. Fix: persist and enforce six
  charged nights per year. Positive: the 7th freezing night charges nothing.
  Negative: the 6th still charges.
