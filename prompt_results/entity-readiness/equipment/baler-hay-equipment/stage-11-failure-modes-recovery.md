# Stage 11 — Failure modes and recovery

**Question:** Is each guard (underpowered tractor, wet windrow, untrafficable field, missing operator, combustion bales, grounded/broken baler, cold start, rejected repair, full storage, failed auction) specific and non-destructive with a disclosed next tool and a clean retry?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial — wet windrow can consume fuel/wear before refusal | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Failure | Code / location | Non-destructive? |
|---------|-----------------|------------------|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` `machinery.ts:903` | Yes (reject before bind) |
| Wet/rained windrow | `WET_BALING_COMBUSTION_RISK` `forage.ts:922`; `FORAGE_BALE_BLOCKED` notice + requeue `scheduler/index.ts:2438` | Windrow kept; fuel/wear already spent |
| Untrafficable field | paused `paused_weather` `scheduler/index.ts:613`; override priced | Yes |
| Missing operator | `NO_OPERATOR`/`VALIDATION_ERROR` activation | Yes |
| Grounded/broken baler | `MACHINE_OUT_OF_SERVICE` `registry-work-order-activation.ts:1340` | Yes |
| Laid up | `MACHINE_LAID_UP` `:1354` | Yes |
| Cold start | `coldStartRiskPct` on machine | Yes |
| Rejected repair | `INSUFFICIENT_CASH` etc. `machinery-repair.ts` | Yes |
| Full storage | `STORAGE_FULL` + `nextStorage`/`enablingTool` `forage.ts:1010` | Yes (windrow kept) |
| Failed auction reserve | `auctionMeetsReserve` `machinery.ts:1881` | Yes (+ relist cost) |

## Trace

Each refusal returns `{state, code, data}` without mutating the guarded resource; the dispatcher then runs `assertStateInvariants` on the returned state. `FORAGE_BALE_BLOCKED` is `resumable: true` and carries `enablingTool`.

## Specifics and gaps

- Rejection codes are specific and the observations name the next enabling tool.
- **BALER-04** is the one destructive-ish path: the order progressed (fuel/wear) before the moisture refusal; the retry does not double-bale (windrow remains) but the sunk cost is real.
