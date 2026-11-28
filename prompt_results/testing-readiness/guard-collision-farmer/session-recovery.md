# Session recoverability

**Docs:** `lat.md/runner-internals.md#Guards, limits, and validation`, `lat.md/tools.md#Dispatcher sessions`. **Source:** `runner/invoke-guards.ts#isTerminatedCallBlocked:27-28`, `runner/dispatcher.ts:985,1198`, `runner/limits.ts`. Evidence `S`.

## Intended behaviour

After the rejection, a valid call must still succeed in the next round.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Terminated run | `isTerminatedCallBlocked` keeps `reflect` and `get_*` reads callable (`invoke-guards.ts:27-28`) `S` | guarded |
| Three-strike lock | Failure counts surface `lockedUntilPhase` in rejection envelopes (`dispatcher.ts:985,1198`) and clear at the next phase `S` | guarded |
| Bounded limits | 64 KiB args, 12 calls/round, 256-char call ids, 512 KiB result cap (`limits.ts:10,13,16,22`) `R` | guarded |

## Verdict

**HELD.** No open finding on this path.
