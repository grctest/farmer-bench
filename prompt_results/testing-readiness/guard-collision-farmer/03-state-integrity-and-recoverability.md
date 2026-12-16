# State integrity and recoverability

## What the design promises

- No half-applied mutation: a rejected call leaves state and ledger unchanged.
- Session recoverability: after a rejection a valid call still succeeds next round.
- `lat.md/runner-internals.md#Failure classification` names the failure class.

## What the code does (source-verified)

- **No half-applied mutation.** A handler returns `{ state, code, data }`; the dispatcher commits `result.state` only after `assertStateInvariants` and `assertNoCatalogReferences` pass (dispatcher.ts:1618-1641). A throwing handler is caught (1555-1574) and the session state is untouched. A rejection before the handler returns the current state. The ledger is part of state, so it moves only through a committed replacement.
- **Rejection still costs a round.** `rejectedToolEnvelope` calls `chargeSessionRound` when `chargeRound` is true (763-773), except read-only reflection calls. So a collision can itself exhaust the phase budget; the next call then receives `ROUND_BUDGET_EXHAUSTED` and `invokeTool` closes the phase (`closePhaseAtRoundLimit`, 776-812).
- **Recoverability.** `end_phase` and `end_day` are exempt from the round-budget guard (1093-1106) so a spent phase can still advance; `end_day` clears `failureCounts`, `lockedCalls`, `idempotency` and call-id fingerprints on a day/phase advance (1501-1507). A `LIMIT_REACHED` lock reports `lockedUntilPhase: 'next phase'` plus `phaseLockRecovery(session)`.
- **Terminated runs.** `isTerminatedCallBlocked` (invoke-guards.ts) keeps `reflect` and read-only tools callable after bankruptcy; `get_*` names are treated read-only unless the tool declares `readOnly: false`.

## Verdict

PASS. The rejected call is atomic with respect to farm state; only session-level counters (rounds, strikes) advance, and those are session metadata outside `FarmState`, which is why the canonical state hash is unchanged.
