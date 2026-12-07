# Stage 9 — Winter lay-up and cold start

**Question:** Does lay-up charge 8,500¢ and gate hitching, and do exposure caps and cold-start risk apply with real retry transitions?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial — Night auto lay-up is free | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Lay-up tool charges 8,500¢ | `lay_up_machine` `machinery-logistics.ts:1394`; `MACHINE_LAY_UP_COST_CENTS` `machinery-system.ts:2318` | source-verified | Pass |
| Laid-up cannot be hitched | `machineLaidUpForYear` `machinery.ts:716`; `MACHINE_LAID_UP` | source-verified | Pass |
| Exposure cap 8%/night | `machineColdExposureLossPct` `:1525`; `machinery-system.ts:2540` | source-verified | Pass |
| Cold start 0.25 in freeze | `coldStartFailureRisk` `:1494` | source-verified | Pass |
| Un-lay-up priced reversal | `unlay_machine` `machinery-logistics.ts` (~`:1620`) | source-verified | Pass |

## Trace

Freezing season → Night lay-up protection (no ledger) → activation gated → exposure loss for exposed machines → `unlay_machine` clears.

## Specifics and gaps

- Same 8,500¢ Night-vs-tool discrepancy as other implements.
