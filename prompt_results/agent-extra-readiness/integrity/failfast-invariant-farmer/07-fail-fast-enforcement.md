# Stage 7 — Fail-fast enforcement

Question: does a violated invariant abort the commit and produce an observable error rather than a logged notice?

## What works

- Dispatcher: a failed hub returns a rejected `VALIDATION_ERROR` envelope with `reason: 'INVARIANT_VIOLATION'` and the message; the state is not committed.
- Facade: `createRun`, `endPhase`, `restoreRun` and `applyFieldZones` throw on failure, so the caller cannot proceed with invalid state.
- Persistence: `PersistedDataError` propagates out of snapshot reads.
- `src/farmbench/engine/effects.ts#applyEffects` applies all effects then validates once, so an intermediate imbalance is allowed but a committed one is not (documented).

## What is broken or missing

- No swallow path was found: the hub never returns a boolean or records a notice. The only nuance is the deferred cadence on mid-day ticks (F1).

## Evidence

- Source-verified: `dispatcher.ts` lines 1608–1640; `facade.ts`; `effects.ts` line 115.
