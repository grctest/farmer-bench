# Stage 13 — Evidence

## Fixed-seed probe

`bun /tmp/fbprobes/internals.ts` created a `createRun({ seed: 'audit-internals' })` session and exercised:

- `get_observation` full and `mode:'delta'`, clock advance and state hash change;
- 5,007 direct `recordTranscriptEntry` inserts → capped at 5,000 (oldest tick 7);
- oversized result bounded to 512 KiB with digest and sanitized preview; cycle estimate `limit + 1`;
- `cachedObservation` identity hit and new-state miss; `navSnapshot` identity hit (NAV 22,151,886);
- `advanceSleepDays` two-day sleep to day 3 morning / 8 ticks;
- unknown-tool guard `UNKNOWN_TOOL`, non-finite validation rejection;
- failure classification across the documented classes and alias equality;
- `snapshotSessionMutable`/`restoreSessionMutable` rollback of state and transcript;
- all five perturbation profiles, renamed prompt/tool round-trip, double-suffix rejection, hectare conversion;
- `ProviderSemaphore` acquisition/waiting/release/abort semantics;
- `buildFullReplayTimeline` ordering, `seekCursor` clamp/throw and `formatFrameDiff`;
- seed-leak rejection, clean-artifact pass and empty-seed-set acceptance.

## Could not be run

- No live model provider was invoked.
- The `FARMBENCH_VERIFY_CACHE=1` in-place mutation path could not be exercised because `createRun` states are frozen (`TypeError: Attempted to assign to readonly property`).
- Scripted recovery throw paths were verified by source inspection only.

## Outcome

The cache, transcript, guard, failure, rollback, perturbation, concurrency, replay and seed-disclosure seams are live and observable. The only gaps are the verifier's scalar-only comparison (mitigated by frozen state) and the empty-seed-set acceptance.
