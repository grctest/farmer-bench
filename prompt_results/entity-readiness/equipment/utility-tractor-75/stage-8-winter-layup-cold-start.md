# Stage 8 — Winter lay-up and cold start — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: `lay_up_machine` posts 8,500¢ | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:1496`; `machinery-logistics.ts:1117` |
| source-verified: `applyMachineLayUp` invoked at Night | `machinery-system.ts:1619-1624` |
| source-verified: `coldStartFailureRisk = 0.25` with summer diesel in freeze | `machinery.ts#coldStartFailureRisk:1307` |
| source-verified: `machineColdExposureLossPct` up to 8%/night, ≤6 exposures/yr | `machinery.ts#machineColdExposureLossPct:1331` |
| source-verified: `applyMachineOdometer` unconditional night pass (F-EQ-02 resolved) | `machinery-system.ts:525,1501`; `lat.md/machinery-labor.md:61` |

## Full implementation trace

**Public tool/action.** `lay_up_machine` (`machinery-logistics.ts:1117`), `unlay_machine`.

**Registration/availability.** Lay-up tool provider-visible; sets `layUpRequested` for the standard-night pass.

**Handler → engine mutation.** Night pass posts 8,500¢ and stamps lay-up; cold exposure consumes persisted condition via `withRecomputedResale` (`entity-readiness-implementation.md:43`).

**Scheduler/Night.** `createMachinerySystem` night pass applies lay-up and odometer in every ruleset (`machinery-system.ts:525`).

**Persisted state/invariants.** Lay-up stamp, condition, exposure count persist.

**Observation/alert.** Status and cold-start alerts disclose risk.

**Ledger/NAV/settlement.** One balanced 8,500¢ posting; condition loss reaches NAV basis once.

## Conclusion

Lay-up and cold exposure consume persisted state; F-EQ-02 is resolved. Evidence class: **source-verified**; no dispatcher probe.
