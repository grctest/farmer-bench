# Verification log - multi-year continuity farmer

## What was verified at runtime

Probe scripts (scratch, outside the repo): `/tmp/opencode/fb-probes/probe-multiyear.ts`, `/tmp/opencode/fb-probes/probe-multiyear-2.ts`.

```
bun /tmp/opencode/fb-probes/probe-multiyear.ts
bun /tmp/opencode/fb-probes/probe-multiyear-2.ts
```

Both ran against the real engine via `createRun`, `endPhase` and `snapshot` from `src/farmbench/engine/facade.ts` on seed `1`:

1. `absoluteRunDay` / `clockAtTick` table across ticks 1456-1464 (boundary at 1460).
2. Clock positioned at y0 d365 evening (tick 1458); the real evening and Night ticks ran. Night close ran with full validation and completed y0 d365 night -> y1 d1 morning.
3. A deferred upkeep item (`deferredFromDay: 300`, 10 points) injected; weighted points measured at days 300/360/5.
4. A repeated identical probe produced the identical post-rollover `stateHash` (`8aad65bb...`).
5. Second probe: 8 ticks from y0 d364 morning to y1 d1 morning, then 4 more ticks to the day-1 Night close, then 4 more to day 2. Property tax stamp and cash were read after each close (year index 1 stamped once; second close added no liability).

## What was verified by reading source only

- `advancePhase` rollover branch, `runTick` `completedClock` semantics.
- `advanceStoredCropQuality` ordinal arithmetic (runtime not re-probed - no opening lot carries storage quality and none was minted).
- Work-order `pausedDays`/`overdueDays`/`autoResumeDecision` year-index arithmetic.
- Perennial horizon pinning and `recordBlockYield` bounds.
- Lease renewal stamping and `missedNoticeRecurrenceDay`.
- Certification ordinal comparisons and FSA crop-year keys.
- Stewardship pure projection.
- Run-store/archive/retention chain (no SQLite round-trip was executed).

## What was not run

- No full 2-year or 3-year scored run (`runScriptedFarmYears(seed, 2/3)`): the brief forbids full multi-year scored runs unless the prompt cannot be answered otherwise, and the tree documents the 1 m realism grid year as impractically slow (one targeted two-tick boundary + one full day-1 Night close already took minutes).
- No `bun test`, coverage, golden, `check` chain, or benchmark script.
- No live model provider.
