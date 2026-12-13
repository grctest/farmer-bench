# Stage 8: Winter lay-up and cold start

Verdict: **Partial**. Lay-up, boom drain and the 0.25 cold-start risk are real;
the six-night annual cold-exposure cap is not implemented, and the sprayer
lay-up branch keys on an equipment-id substring.

Trace: `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts`) /
Night `applyMachineLayUp` (`src/farmbench/engine/machinery-system.ts:2476-2599`)
→ `sprayerLayUp` stamp + `drainSprayerForLayUp`
(`src/farmbench/engine/sprayer-hygiene.ts:654-696`) → cold exposure
`applyMachineColdExposure` (`machinery-system.ts:2606-2704`) →
`machineColdExposureLossPct` (`src/farmbench/engine/machinery.ts:1688-1705`) →
`coldStartFailureRisk` (`machinery.ts:1657-1663`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Lay-up 8,500¢, persists across year | `MACHINE_LAY_UP_COST_CENTS` `machinery-system.ts:2390`; `layUpYearIndex`/`layUpThroughYearIndex` `2556-2558`; protection `2423-2433` | Matches | source-verified |
| Cold-start 0.25 on summer diesel in a freeze | `COLD_START_UPSET_PCT` `machinery.ts:1654`; `coldStartFailureRisk` `1657-1663` | Matches | source-verified |
| Exposure capped 8%/night | `machinery.ts:1700-1704` | Matches | source-verified |
| Capped 6 nights/year | searched `coldExposure`, `MAX_COLD` | Absent; decay `1/(1+0.25×count)` floor 0.1 (`machinery-system.ts:2667-2675`) | source-verified (absence) |
| Residual chemical/water handled at lay-up | `drainSprayerForLayUp` `sprayer-hygiene.ts:654-696`; stamp `machinery-system.ts:2559-2567` | Registered sprayer residue is drained, segregation stamped, `SPRAYER_BOOM_DRAINED` notice; carrier water is not tracked |
| Failed cold start recoverable | `COLD_START_REFUSED` `enablingTool:'refuel'` `machine-capability.ts:286-300`; `FUEL_GELLING_RISK` `machinery-system.ts:2291-2341` | Winter fuel/thaw clears | source-verified |
| Sprayer lay-up is catalog-derived | `machine.equipmentId?.includes('sprayer')` `machinery-system.ts:2523, 2559` | String-substring, not catalog kind | source-verified |

## Findings

- **COLD-EXPOSURE-CAP** (Medium): no six-night annual cap; only per-night and
  decay bounds. Fix: enforce a persisted yearly count. Positive: the 7th
  freezing night charges nothing. Negative: the 6th still charges.
- **DRAIN-ID** (Low): the sprayer lay-up/drain branch is keyed to an id
  substring (`includes('sprayer')`) instead of `catalog.kind === 'sprayer'`, so a
  renamed equipment id would silently skip the drain. Fix: resolve the catalog
  kind through the registered equipment view. Positive: a sprayer row drains
  regardless of id. Negative: a non-sprayer whose id contains "sprayer" does not
  get sprayer treatment.
