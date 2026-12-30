# Invariant 3 — Call-pattern invariance (`callId` and batch grouping)

**Verdict: PASS** (`runtime-probed` + `source-verified`).

## Intent (docs)

- `lat.md/simulation.md#Tick ordering`: one ordered choke point runs every phase tick identically for every caller; callers cannot change physics.
- `lat.md/architecture.md#Run lifecycle`: `endPhase` is the engine run-lifecycle boundary, and the same system set is cached by catalog hash plus assembly-options digest.

## Source verification

- `src/farmbench/runner/dispatcher.ts#idempotencyKey`: without `callId` the key is `native:<roundsUsed>:<digest>`; with a `callId` it is `content:<callId>:<digest>`. `callId` scopes idempotency (duplicate suppression), not state identity.
- `src/farmbench/runner/dispatcher.ts#invokeTool` delegates to `invokeToolCore`; the tool result's state replaces `session.run.state` only through the tool's own handler. `invokeTool` itself does not add `callId` to `FarmState`.
- `callIdFingerprints` is session metadata and never enters `FarmState` / `stateHash`.

## Runtime probe

Sequence executed through `createSession(run)` + `invokeTool` on `seed = '1'`:

1. `get_observation`
2. `get_financial_summary`
3. `end_phase`
4. `get_observation`
5. `end_phase`

Four call patterns were compared:

| Pattern | Behaviour |
|---|---|
| `no-callid` | every call passed `callId = undefined` |
| `callids` | unique `callId` per call |
| `batched` | the two read-only calls issued in one `Promise.all` batch |
| `reused-callid` | repeated `get_observation` with the same `callId` (cache hit) |

All four finished with:

- `stateHash = aeadc386eb9256923f05992f3d28420efca032a6a68e90b2b6edf760c98102be`
- clock `{yearIndex:0, day:1, phase:'evening', ticks:2}`
- `roundsUsed = 0` (2-round quiet-day floor), transcript length 5.

## Conclusion

`callId` values and read-only batch grouping did not change the final state identity or clock. No finding.
