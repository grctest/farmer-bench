# Stage: sleep/advance, result codes, telemetry and phase commit

Whether multi-day sleep is clamped, result codes map consistently, telemetry is
recorded and every dispatched phase commits. Runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `parseSleepRequest`, `MAX_END_DAY_TRANSITIONS`, `toolStatusForCode` |
| Reachable | Yes | `end_phase`/`end_day` tools |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | bounds enforced in both end-day loops |
| Observable | Yes | telemetry, timeline, day log |
| Settled/durable | Yes | phase commit writes snapshot + day log |
| Repeatable | Yes | fixed bounds, deterministic status mapping |

## Trace

- **Sleep parsing:** `parseSleepRequest`
  (`runner/phase-controller.ts:53-70`) returns `null` for `wake_in_days ≤ 1`,
  non-integers, or `> 30`; it normalizes `interrupt` to `none|critical`.
- **Advance bound:** `MAX_END_DAY_TRANSITIONS = PHASES.length + 1 = 5`
  (`phase-controller.ts:26`), enforced in the dispatcher (`dispatcher.ts:1396`)
  and scaled by requested days in `runner/phase-advance.ts:335`
  (`guard > wakeInDays * MAX_END_DAY_TRANSITIONS`).
- **Result codes:** `ToolStatus = ok|queued|partial|rejected|error` and
  `toolStatusForCode` (`tools/registry-types.ts:420-441`) derive status from
  the code: `QUEUED → queued`, `PARTIAL_FILL → partial`, harness faults →
  `error`, boundary/domain/canonical refusals → `rejected`, else `error`.
  The dispatcher applies it at `dispatcher.ts:684,1590`.
- **Telemetry/transcript:** `sessionOperatorTelemetry` (`dispatcher.ts:578`)
  is surfaced into the season attempt (`season/attempt.ts:615`); timeline ids
  include year/day/phase/round/tick (`runner/timeline.ts:77,216`).
- **Phase commit:** `endPhase` (`engine/facade.ts`) calls `runTick`
  (`facade.ts:344`), which advances the clock and validates invariants; the run
  store appends a day log and snapshot in one transaction
  (`persistence/run-store.ts:1181-1202`), keeping the year boundary under
  nightly mode (`:1197-1199`).
- **Observation:** `buildObservation` (`engine/observe.ts`) rebuilds the view
  each round.
- **Ledger/NAV:** scoring runs in its canonical tick slot; phase commit does not
  skip it.
- **Evidence class:** source-verified.

## Notes

- `invokeTool` is synchronous while `invokeBatch` is async; callers in the
  provider loop await the batch path.
