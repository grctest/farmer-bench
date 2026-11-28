# Stage 5 — Caller trace

Both parity closes have live callers now; the stale "published helper with no caller" finding is fixed. `[SOURCE]`

## Live-caller chain

```
scripts/validity-gates.ts#runSelfCheck:278-279
  → validity/performance.ts#runPerformanceProfile:351
      → nightCloseSync(input)                         (pool.ts:42)
      → nightCloseShardedInline(input)                (pool.ts:61)
      → comparePerformanceProfile(profile)            (performance.ts:541)
  → harnessPass includes performanceParity.pass        (validity-gates.ts:308)
scripts/validity-gates.ts#runCollection:576-577
  → publishable = report.publishable && verifiersSatisfied && performanceParity.pass (`:584`)
```

Other callers: `scripts/bench/parallel-workers.ts:41-42,222-223`, `scripts/bench/year-proof.ts:136,167`, `tests/unit/parallel-pool-persistent.test.ts`, `tests/unit/parallel-determinism.test.ts`. `[SOURCE][ARTIFACT]`

## Runner trace

`src/farmbench/runner/dispatcher.ts` and `src/farmbench/engine/agronomy.ts` contain no reference to either parity close; the live Night close is `grid-tick.ts#applyGridTickToState:809 → closeNightChunks:677 → kernels.ts#closeDayCell:271`. `[SOURCE]`

## Works / broken / fix

Works: a real caller exists and its result gates publication. Broken: the caller supplies only the default shard count (F1) and a fixed synthetic input (F3). Fix: extend `runPerformanceProfile` options rather than adding a runner call — routing parity into the tick would change run hashes and break comparability.
