# Stage 5 — Breach probe

**Question.** Inflate one p95 past the tolerance; does `comparePerformanceProfile` report a failure — and does anything block publication?

## Probe (real execution, fixed seed setup)

Using the profile measured on `--seed 1` engine/catalog state (`runPerformanceProfile({samples:4, warmupSamples:1})`), I cloned the profile and inflated one sample:

```
target label:        scoring_full
baseline expected:   250 ms
toleranceMultiplier: 3  -> limit 750 ms
inflated p95:        751 ms  (limit + 1)
comparePerformanceProfile(inflated)
  -> {"pass":false,"failures":["scoring_full: p95 751ms > 750ms"]}
```

So the **detector works**: a specific budget/baseline breach appears as a named failure string. The same probe showed the negative control: `checkBudget('tick',5000)` → `pass:false`, `summarizeBudgetChecks` → `failures:["tick: 5000ms > 50ms"]`.

## Does it block publication?

No. Immediately after producing the failure, the same probe evaluated the real release path:

```
validityReleaseReport(collectAutomatedValidityEvidence()):
  gates: V1:false, V2:false, V3:false, V4:false, V5:false, V6:true, V7:true, V8:false, V9:true
  publishable: false            <- already false for MISSING evidence, not for performance
  evidence keys: ["v6","v7","v9"]  <- no performance section exists
  gate id matching /perf/: none
  comparePerformanceProfile(breach).pass = false, release.publishable unchanged
```

The release report never receives the profile, the breach, or any performance datum. Publication would be blocked (here) or allowed (with complete evidence) for reasons entirely independent of the p95 breach. This is exactly the "advisory profile" failure mode the audit was asked to detect: **the breach is annotated, not gated**.

There is no dispatcher tool or CLI flag that consumes `comparePerformanceProfile.failures`; the only place a failure string is printed is the raw function result. `bun run validity:gates -- --self-check` reports `performance.pass` from `runPerformanceSuite` only, which never sees the inflated profile.

## Broken / missing for an agent

1. No blocked release, no error to the agent — a 751 ms p95 is indistinguishable from a 1 ms p95 in every release-facing surface.
2. The breach path has no test: `tests/unit/zz-todo-v3-contracts.test.ts:257-279` only asserts the passing synthetic case.

## Fix

- Wire the compare result into the release decision as in stages 3–4: `validityReleaseReport` must fail when `comparePerformanceProfile(...).failures.length > 0`.
- Add a regression test that inflates a p95 past `ceil(expectedP95Ms * toleranceMultiplier)` and asserts both `failures` content **and** that a release gate flips from publishable to blocked.
- Surface the failure to the agent through a tool/observation field (stage 1 fix) so the farmer sees the blocked release rather than only an operator seeing a profile.
