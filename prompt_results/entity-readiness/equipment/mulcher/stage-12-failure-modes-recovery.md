# Stage 12 — Failure modes and recovery

**Question:** Are the guards (non-trafficable ground, missing tractor, unqualified operator, dry tank, grounded, overdue service, cold start, immature cover, rejected quote/sale) specific, non-destructive, and do invariants hold?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Failure | Code / location | Non-destructive? |
|---------|-----------------|------------------|
| Non-trafficable | paused `paused_weather` `scheduler/index.ts:613` | Yes |
| Missing tractor / no capability | `NO_CAPABLE_EQUIPMENT`/`IMPLEMENT_INCOMPATIBLE` activation | Yes |
| Unqualified operator | `NO_OPERATOR`/certification gates activation | Yes |
| Dry tank | `fuelBurnAgainstReserve` pause `machinery.ts:1399` | Yes |
| Grounded | `MACHINE_OUT_OF_SERVICE` `registry-work-order-activation.ts:1340` | Yes |
| Laid up | `MACHINE_LAID_UP` `:1354` | Yes |
| Cold start | `coldStartRiskPct` | Yes |
| Immature cover | `terminateIntercrop` `PRECONDITION_FAILED` `intercropping.ts:450`; `createTerminateWorkOrder` `NOT_A_COVER` | Yes |
| Rejected quote/sale | early returns | Yes |

## Trace

Each refusal returns state unchanged for the guarded resource; dispatcher runs `assertStateInvariants` on the returned state.

## Specifics and gaps

- No path observed that mints cash, duplicates the machine, or half-applies a termination. Not runtime-probed.
