# Stage 8 — Evidence and settlement

## Question

Does the harness publish a comparison of two real implementations with a trustworthy verdict, or is parity asserted without evidence?

## Observed artifact

`runPerformanceProfile({samples:4, warmupSamples:1})` produced a `PerformanceProfile` with 7 samples: `scoring_full, grid_night_close, phase_commit, archive_write, archive_verify, manifest_write, provider_day`. The `grid_night_close` sample was:

```
{ label: 'grid_night_close', p50Ms: 1, p95Ms: 1, maxMs: 1, minMs: 1,
  stdevMs: 1, samplesMs: [...], cpuUserMs: 1, cpuSystemMs: 1,
  heapDeltaBytes: 0, heapPeakBytes: 0, category: 'engine' }
```

Its keys are purely timing/CPU/heap metadata — probe `hasParityField: false`. `comparePerformanceProfile(profile)` returned `{pass:true, failures:[]}`; it checks only `p95Ms` against `PERFORMANCE_BASELINE.expectedP95Ms.grid_night_close: 100` (`performance.ts:500-533`). No field records that two implementations were computed, their values, their digests, or whether they agreed.

The actual parity logic is at `performance.ts:367-382`: it computes `syncClose` and `shardedClose`, throws if `Math.abs(syncClose.value - shardedClose.value) > 1e-9`, then records only a timing sample of `nightCloseShardedInline`. A disagreement therefore produces an **exception**, not a published "parity failed" verdict. And the whole function has no production caller (`scripts/unused-exports-baseline.json:251`; caller trace stage 5), so even the throw is never reached in a normal run.

## What works

- The two implementations are real and distinct, and on the synthetic input they are bit-identical (probe). The throw guard would fire on a large (>`1e-9`) divergence.
- The profile's other samples (commit/archive/manifest) are genuine measured work with per-sample fresh stores (`performance.ts:383-432`).

## What is broken or missing for an AI agent

- **Central finding:** the published `grid_night_close` result is a **timing number**, not a two-implementation comparison. `lat.md/validity.md#Performance profile evidence:39` claims "The grid case checks `nightCloseSync` against `nightCloseShardedInline` for parity" — true only as an internal throw; nothing about that check reaches the published artifact.
- **No nightly publication:** `nightly-harness.ts#buildNightlyArtifact:357-367` publishes a randomized-example `BlockingReport`, not this parity; `scripts/validity-gates.ts:173` calls only `runPerformanceSuite`.
- **No decision impact:** no publication gate, score, tool, or CLI consumes a parity verdict (stage 5, stage 7), so "trustworthy result" cannot be established through the public surface.
- **No multi-worker evidence:** 2/4/8 worker agreement exists only in bench stdout (stage 4), with a 6dp fingerprint, not in the validity artifact.

## Fix

1. Extend `PerformanceSample` with an optional `parity` object: `{syncValue, shardedValue, bitIdentical, syncDigest, shardedDigest, workerCounts:[0,1,2,4,8], pass}`. Populate it in `runPerformanceProfile` at lines 367-382 using strict `Object.is` and `hashF32` digests, iterating worker counts via `nightCloseParallel`.
2. Replace the throw-on-divergence with a recorded failing verdict so a regression is observable; `comparePerformanceProfile` should fail the parity field, not only the p95 band.
3. Call `runPerformanceProfile` from `scripts/validity-gates.ts#runSelfCheck`/`#runCollection`, attach the profile + compare result to `ValidityEvidence`, and make `validityReleaseReport` depend on `parity.pass`. Remove the three dead symbols from `scripts/unused-exports-baseline.json:251-252`.
4. Surface the verdict through a read-only `get_night_close_parity` tool and/or a `farmbench perf:parity` CLI command so an agent can actually observe it.

## Evidence citations

Probe fields `profile.labels`, `profile.sampleCount`, `profile.grid_night_close`, `profile.grid_night_close.keys`, `profile.hasParityField`, `profile.compare`; `src/farmbench/validity/performance.ts:367-382,500-533`; `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact:348-367`; `scripts/validity-gates.ts:173`; `scripts/unused-exports-baseline.json:251-252`; `lat.md/validity.md#Performance profile evidence:35-39`, `#Nightly harness:13-17`; `lat.md/design-decisions.md#Evidence over claims:37-41`.
