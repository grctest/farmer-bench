# Stage 7 - Fail-fast enforcement

Does a violated invariant abort the commit and produce an observable error rather than a logged notice?

## What works

- Tool commit: the dispatcher returns a `rejected` envelope with `reason: 'INVARIANT_VIOLATION'` and does not assign the candidate run to the session (`src/farmbench/runner/dispatcher.ts:1538-1554`). The agent sees the rejection; nothing is persisted.
- Tick: `runTick` throws a `TypeError` from the hub (`tick.ts:116-118`); `endPhase` lets it propagate. A thrown error fails the attempt rather than being downgraded to a notice.
- Persisted read: `parseSnapshotRow` converts a hub failure into `PersistedDataError('INVALID_PERSISTED_DATA')` (`snapshot-storage.ts:343-348`).
- Effects and scheduler commits throw before returning (`effects.ts:115`, `scheduler/index.ts:1549`).
- The error taxonomy is typed: `TypeError` = shape, `RangeError` = out-of-domain, `FarmBenchError` = domain refusal (`lat.md/error-model.md#Error taxonomy`).

## What is missing

- `F-08` - attribution. A handler that returns corrupt state is a programming fault, but the dispatcher reports `VALIDATION_ERROR` (agent-shaped), charges the round and records no harness fault; `pushHarnessError` (`:1479-1481`) is only called for thrown errors. `lat.md/error-model.md` assigns `VALIDATION_ERROR` to agent input and `HARNESS_ERROR` to programming faults that fail the attempt.
- `F-09` - the catalog-reference guard is not applied at the per-call dispatch (`dispatcher.ts:396` is session boot only), while the facade applies it at every transition (`facade.ts:307,349`). A handler returning catalog-aliased state commits until the next phase transition.
- `F-10` - `applyFieldZones` (`facade.ts:361-389`) calls `createFieldZones`, which validates zone shape (`field-zones.ts:494`) but not the full hub, and returns the mutated run without `assertStateInvariants`. Its only callers are tests (`tests/unit/land-fixes-zones-advisories.test.ts`), so it is a public mutation surface with no production caller and no hub gate.
- `F-06` - day-phase ticks can be unvalidated (see [03-night-tick-boundary.md](03-night-tick-boundary.md)).

## Verdict

Functional: violations fail fast and are observable. Attribution and two adjacent guards need tightening.
