# Stage 9: Winter lay-up and cold start

Verdict: **Partial**. Lay-up and cold-start risk are real and reversible; the six-night annual cold-exposure cap is absent.

Trace: `lay_up_machine`/`unlay_machine`/`draw_machine_from_layup`
(`src/farmbench/tools/registry/machinery-logistics.ts`) / Night
`applyMachineLayUp` (`src/farmbench/engine/machinery-system.ts:2476-2599`) →
`laidUp`/`layUpYearIndex` → cold exposure `applyMachineColdExposure`
(`2606-2704`) → `machineColdExposureLossPct`
(`src/farmbench/engine/machinery.ts:1688-1705`) → `coldStartFailureRisk`
(`1657-1663`) → capability refusals (`machine-capability.ts:181-198, 286-300`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Lay-up 8,500¢ and stored state | `MACHINE_LAY_UP_COST_CENTS` `machinery-system.ts:2390`; posting `2530-2545`; stamps `2556-2558` | Matches | source-verified |
| Cannot be hitched mid-winter without an activation path | `MACHINE_LAID_UP` refusal with `enablingTool:'unlay_machine'` `machine-capability.ts:181-198` | Yes | source-verified |
| Exposure capped 8%/night | `machinery.ts:1700-1704` | Matches | source-verified |
| Capped 6 nights/year | searched `coldExposure`, `MAX_COLD` | Absent; decay `1/(1+0.25×count)` floor 0.1 (`machinery-system.ts:2667-2675`) | source-verified (absence) |
| Cold-start 0.25 summer diesel in freeze | `machinery.ts:1654-1663` | Matches | source-verified |
| Lay-up reversal and cold-start retry are real, non-destructive transitions | `unlay`/`draw_machine_from_layup` tools; `COLD_START_REFUSED` `machine-capability.ts:286-300` | Yes: state cleared or retry after refuel/thaw | source-verified |

## Findings

- **COLD-EXPOSURE-CAP** (Medium): no annual cap. Fix: persist and enforce six
  charged nights per year. Positive: the 7th night charges nothing. Negative: the
  6th still charges.
