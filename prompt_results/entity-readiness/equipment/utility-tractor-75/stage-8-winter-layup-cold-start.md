# Stage 8 — Winter lay-up and cold start — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: lay-up cost 8,500¢ | `engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:1496` |
| source-verified: `applyMachineLayUp` runs at Night in all rulesets | `engine/machinery-system.ts:520-529` |
| source-verified: cold-start risk 0.25 with summer diesel in freeze | `engine/machinery.ts#coldStartFailureRisk:1307` |
| source-verified: cold exposure up to 8%/night, ≤6 exposures | `engine/machinery.ts#machineColdExposureLossPct:1331` |

## Full implementation trace

**Public tool/action.** `lay_up_machine`, `refuel` (winter grade), `get_machinery_status`.

**Registration/availability.** Lay-up is phase-gated and posts the published cost once per request; winter diesel can be requested even with a full tank by swapping the load.

**Handler → engine mutation.** `lay_up_machine` sets `layUpRequested`; the Night machinery pass calls `applyMachineLayUp` (with `applyMachineOdometer` and `applyMachineColdExposure`) unconditionally, charging `MACHINE_LAY_UP_COST_CENTS`. `coldStartFailureRisk` returns 0.25 for summer diesel in a freeze, and `machineColdExposureLossPct` caps loss at 8% per night for at most 6 exposures a year. These consume persisted diesel grade, freeze and exposure state, not a notice string.

**Scheduler/Night.** Night pass at `machinery-system.ts:520-529` is live in `standard` (the prior doc drift is fixed; see F-EQ-02 in `findings-and-fixes.md`).

**Persisted state/invariants.** Lay-up stamp, diesel grade, exposure count and condition persist.

**Observation/alert.** Status exposes cold-start risk; notices name `refuel` / `lay_up_machine`.

**Ledger/NAV/settlement.** Lay-up cash posts once; exposure loss changes condition/resale from state.

## Conclusion

Lay-up and cold-start mechanics are wired and state-derived. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
