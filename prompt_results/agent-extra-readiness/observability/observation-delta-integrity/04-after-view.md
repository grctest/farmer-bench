# 04 — After view (delta mode)

**Question:** capture the after observation from the same day/phase so delta
mode is selected, not a full view.

**Result: PASS — delta mode selects and returns a delta payload, not a full
view. But the payload drops `rounds`/`phaseLocks`/`stateHash`/`navBasis`
(F-02).**

## Source trace

- `src/farmbench/runner/dispatcher.ts#invokeTool` (lines 1086-1090) calls
  `observationWithSessionContext(session, name, result.data, observationModeFromArgs(args))`.
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
  (line 336) keeps a per-session `WeakMap` baseline (`LAST_PROJECTED_OBSERVATION`,
  line 319), applies observability, updates the baseline, and returns
  `observationDelta(previous, projected)` when `mode === 'delta'` (line 370).
- `src/farmbench/engine/observe.ts#observationDelta` (line 6598) returns the
  full `Observation` only when `previous === null` or the day/year changed;
  otherwise it returns an `ObservationDelta` (`ObservationDelta` interface at
  line 4915).

## Probe — `probes/probe-04-after-view.seed1.ts`

Evidence class: `runtime-probed-seed1`. Seed 1, day 1, morning, tick 0.

`delta.data` top-level keys:

```
yearIndex, day, phase, date, fromTick, toTick,
workOrderCountDelta, noticeCountDelta, noticesDroppedDelta,
financeDelta, changes
```

It is a delta payload (`isDeltaPayload: true`): no `notices`, no `finance`, no
`workOrders` arrays. Changes keys: `workOrders, alerts, notices, deadlines,
postings`.

| Item | Dispatcher delta | Offline `observationDelta(before, after)` |
|---|---|---|
| `noticeCountDelta` | 1 | 1 |
| `workOrderCountDelta` | 1 | 1 |
| `financeDelta` | `{cashCents: -324}` | `{cashCents: -324}` |

Exact match (`offlineDelta.matchesDispatcher: true`).

## What works

- The loaded-mode protocol is live: after a full baseline and a real mutation,
  `get_observation {mode:'delta'}` returns only the delta contract.
- The delta is computed against the post-observability full view (the same
  object that was returned as the baseline), so it is not a comparison against
  pre-redaction state.
- The delta equal to the engine-level `observationDelta(before.data,
  after.data)` recomputation.

## What is broken or missing for an agent

- **F-02 (Medium):** `withObservationRounds` (`src/farmbench/runner/dispatcher.ts:1685`,
  implemented in `src/farmbench/tools/tool-codes.ts#withObservationRounds`)
  injects `rounds` and `phaseLocks` into the `get_observation` handler data
  **before** `observationWithSessionContext` runs. The full view carries
  `rounds`, `phaseLocks`, `stateHash` and `navBasis`; the delta object built by
  `observationDelta` carries none of `rounds`, `phaseLocks`, `stateHash`,
  `navBasis` (confirmed by the delta top-level key list above). An agent using
  delta mode loses its round budget, failure-lock telemetry and state-identity
  basis for that call.
- `fromTick`/`toTick` are both `0` here because no tick advanced during the
  phase (correct), so the delta is bounded to the current tick rather than the
  phase. This is a contract note, not a bug.
