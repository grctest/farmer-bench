# 7. Observation rebuild — deadlines and lock state after each call

**Question:** does `buildObservation` reflect deadline/lock state after each call?

**Verdict:** deadlines yes, locks no (they are attached only by the dispatcher's `get_observation` decoration). The observation is rebuilt on every `get_observation` call and reflects state mutations.

## Documented contract

- `lat.md/tools.md#Observations` (line 33) — `buildObservation` projects deadlines into the `Observation`; "Phase-lock rejections report `lockedUntilPhase`"; the provider loop rebuilds the view per round.
- `lat.md/tool-domains.md#Dry run` — a preview returns a `previewDigest` and `previewChanges`, not a mutated live observation.

## Source trace (live callers)

- `buildObservation` (`src/farmbench/engine/observe.ts:5509-5520`) delegates to `buildObservationContext` + `buildObservationTail` (`observe-views.ts:7459`) and publishes `deadlines: publishedDeadlines` (`observe.ts:6563`).
- Deadline rows are built in `buildObservationTail` (`observe-views.ts:7683-7715`) from `state.obligations`, `state.scheduled`, `namedDeadlines` and the RMA Dec-10 cutoff row, filtered by `NEAR_TERM_DEADLINE_DAYS = 3` (`observe-views.ts:141`) and `NAMED_DEADLINE_HORIZON_DAYS = 60` (`observe-alerts.ts:362`).
- Lock state is *not* an argument to `buildObservation`; it is attached at `invokeToolCore` (`dispatcher.ts:1685-1691`) using `sessionOperatorTelemetry` (`dispatcher.ts:624`) and `withObservationRounds` (`tool-codes.ts:113-133`) for `get_observation` only.
- Other live `buildObservation` callers that therefore cannot see locks: `src/farmbench/runner/play.ts:176`, `src/farmbench/runner/delegation.ts:123`, `src/farmbench/validity/performance.ts:188`.

## Runtime evidence (`seed: "1"`)

From `probes/probe-observation.seed1.out`:

- `buildObservation(state)` directly: `hasDeadlines: true`, `deadlineCount: 7`, `hasPhaseLocks: false`, `hasRounds: false`.
- `get_observation` via dispatcher: `hasPhaseLocks: true`, `rounds: {used:0,left:10,max:10,phase:"morning"}`, `deadlineCount: 7`.
- After a lock: `observationPhaseLocks` = `[{tool:"unlay_machine", failureCount:2, clearingPhase:"afternoon", expectedRecoveryTick:1}]`, equal to telemetry.
- After a real `hire_worker`: `crewBefore: 0`, `crewAfter: 1`, `observationRebuilt: true` — the next `get_observation` reflects the new state.
- After `end_phase`: `phaseLocks: []` — the view reflects the cleared lock.

## What works

- `get_observation` is rebuilt per round and reflects both deadline rows and (dispatcher-attached) lock state.
- Deadline rows are sorted by `daysUntil` (ties by id) and carry the enabling tool; every tool in the seed-1 rows is registered.

## What is broken or missing

- **F4:** lock state is invisible to any observation built through `buildObservation` directly (play, delegation, validity). The lock is session-scoped state, so it needs an explicit `ObservationOptions` seam rather than being farm state; today only the dispatcher Wraps it onto `get_observation`.

## Fixes

- Add `phaseLocks?: readonly PhaseLockView[]` to `ObservationOptions` and include it in `Observation` when provided; have `invokeToolCore` pass `sessionOperatorTelemetry(session).phaseLocks` when rebuilding `get_observation`, replacing the string-keyed `withObservationRounds` spread for lock data (or keep both).
- Add a regression test that `buildObservation(state, { phaseLocks: [...] })` projects the lock view.

## Evidence classes

- `docs-verified`, `source-verified`, `runtime-probed` (`probes/probe-observation.seed1.out`).
