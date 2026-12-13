# Stage 8: Winter lay-up and cold start

Verdict: **Partial**. Lay-up, cold-start risk and persistent wet-bale combustion
are real; the six-night annual cold-exposure cap is absent.

Trace: `lay_up_machine` / Night `applyMachineLayUp`
(`src/farmbench/engine/machinery-system.ts:2476-2599`) →
`laidUp`/`layUpYearIndex` → cold exposure `applyMachineColdExposure`
(`2606-2704`) → `machineColdExposureLossPct`
(`src/farmbench/engine/machinery.ts:1688-1705`) → `coldStartFailureRisk`
(`1657-1663`); forage Night pass `advanceForageNight`
(`src/farmbench/engine/forage.ts:701-800`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Lay-up 8,500¢, persists | `machinery-system.ts:2390, 2556-2558, 2423-2433` | Matches | source-verified |
| Cold-start 0.25 | `machinery.ts:1654-1663` | Matches; `COLD_START_REFUSED` names `refuel` | source-verified |
| 8%/night cap | `machinery.ts:1700-1704` | Matches | source-verified |
| 6 nights/year cap | searched `coldExposure`, `MAX_COLD` | Absent; decay `1/(1+0.25×count)` floor 0.1 (`machinery-system.ts:2667-2675`) | source-verified (absence) |
| Failed cold start recoverable | `machine-capability.ts:286-300`; `FUEL_GELLING_RISK` `machinery-system.ts:2291-2341` | Refuel/thaw | source-verified |
| Wet bales carried into winter still burn/spoil | `advanceForageNight` `forage.ts:701-800` runs nightly on the shared Night pass; `combustionRiskPct` persists on the lot | Yes: seeded burn with loss posting, not frozen in time | source-verified |

## Findings

- **COLD-EXPOSURE-CAP** (Medium): no annual cap. Fix: persist and enforce six
  charged nights per year. Positive: the 7th night charges nothing. Negative:
  the 6th still charges.
