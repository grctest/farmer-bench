# Stage 12 — Failure modes and recovery

**Stage question:** For each guard (non-trafficable field, missing tractor, unqualified operator, out-of-fuel, grounded condition, overdue service, mid-winter cold start, rejected sale), is the rejection specific, non-destructive and disclosed, with no cash mint, asset duplication, partial rollback or stranded order, and do invariants hold across retry?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| `ROLL_WINDOW_CLOSED` with window data | `registry-work-order-activation.ts:231-262` | source-verified | true |
| Missing machine -> `VALIDATION_ERROR`; missing operator -> `NO_OPERATOR` | `registry-work-order-activation.ts:174-182` | source-verified | true |
| Grounded/broken -> `MACHINE_OUT_OF_SERVICE` | `registry-work-order-activation.ts:200-212` | source-verified | true |
| Laid-up -> `MACHINE_LAID_UP` | `registry-work-order-activation.ts:1351-1360` | source-verified | true |
| Dry tank pauses rather than completes | `engine/machinery-system.ts:400-420` | source-verified | true |
| Sale/auction guards (`MACHINE_IN_USE`, `LEASED_MACHINE`, lien) | `tools/registry/machinery.ts:1445`; `machinery-auction.ts` | source-verified | true |
| Invariants on post-invoke state | `engine/state/invariants.ts:117`; `runner/dispatcher.ts` | source-verified | true |

## Trace

Each guard returns the input state before mutation; order/auction retries create new ids or reuse the same listing safely; `assertStateInvariants` runs after invocation.

## Specifics and gaps

- No path was found that mints cash or duplicates the asset on rejection.
- A queued order without resources keeps an activation path via `activate_work_order`.
