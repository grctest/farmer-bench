# Stage 9 — Winter lay-up and cold start

**Question:** Does lay-up charge 8,500¢ and gate hitching, do exposure caps and cold-start risk apply, and are un-lay-up/retry real non-destructive transitions?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass — Night auto lay-up posts the 8,500¢ cost | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Lay-up tool charges 8,500¢ | `lay_up_machine` `machinery-logistics.ts:1394`; `MACHINE_LAY_UP_COST_CENTS` `machinery-system.ts:2318` | source-verified | Pass |
| Laid-up machine cannot be hitched | `machineLaidUpForYear` `machinery.ts:716`; `MACHINE_LAID_UP` activation refusal | source-verified | Pass |
| Exposure cap 8%/night, diminishing | `machineColdExposureLossPct` `machinery.ts:1525`; Night `machinery-system.ts:2540` | source-verified | Pass |
| Cold start 0.25 summer fuel in freeze | `coldStartFailureRisk` `machinery.ts:1494` | source-verified | Pass |
| Un-lay-up is a priced reversal | `unlay_machine` `machinery-logistics.ts` (~`:1620`) | source-verified | Pass |

## Trace

Freezing season → Night lay-up (`applyMachineLayUp`, `machinery-system.ts:2404`) posts 8,500¢ per machine (`:2457-2474`) and stamps protection → activation gated → cold exposure for unprotected machines → `unlay_machine` (`machinery-logistics.ts:1629`) clears the stamp for a fee.

## Specifics and gaps

- Corrected in the enhancement pass: the earlier claim that Night auto lay-up is free was wrong — `applyMachineLayUp` posts the same `MACHINE_LAY_UP_COST_CENTS` ledger line as the tool (`machinery-system.ts:2457-2474`, source-verified). The 8,500¢ is therefore charged by both paths, not only by `lay_up_machine`.
