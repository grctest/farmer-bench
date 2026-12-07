# Stage 6: Multi-day sleep

Does an advance that spans several days still trigger each intervening phase commit?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `end_phase` `wake_in_days` 1–30 |
| Reachable | Yes | Parsed by `parseSleepRequest` |
| Executed | Yes | `advanceSleepDays` loop |
| Effective | Yes | Every simulated phase commits |
| Observable | Yes | `sleep` block with simulated days and wake reason |
| Settled | Yes | Per-phase persistence in the loop |
| Repeatable | Yes | Bounded guard |

## Trace

- Tool/schema: `wake_in_days`/`wakeInDays`, `interrupt` validated in
  `src/farmbench/tools/registry/clock.ts:36-64`.
- Parser: `parseSleepRequest` (`src/farmbench/runner/phase-controller.ts:53-70`) returns null
  for ≤1 or out-of-range, so single-phase advances are unchanged.
- Handler: dispatcher `advanceSleepDays` (`src/farmbench/runner/phase-advance.ts:294-382`).
- Engine mutation: each loop iteration calls `advanceInteractivePhase`
  (`phase-advance.ts:327-333`), which commits per phase via `advanceSessionPhase`. The evening
  crossing again runs two ticks inside one iteration.
- Scheduler/Night caller: the loop naturally passes through Night; reflection windows are
  suppressed and counted (`phase-advance.ts:356-366`).
- Bound: `guard > wakeInDays * MAX_END_DAY_TRANSITIONS` throws only on a stuck clock
  (`phase-advance.ts:335-337`).
- Horizon clamp: `clampSleepToHorizon` (`dispatcher.ts:827-839`).
- Source symbol: `advanceSleepDays` (`phase-advance.ts:294`).
- Evidence class: source-verified.

## Verdict

Functional. Sleep advances phase by phase through the same cascade as normal play, so every
intervening phase commits a snapshot and transcript. No finding.
