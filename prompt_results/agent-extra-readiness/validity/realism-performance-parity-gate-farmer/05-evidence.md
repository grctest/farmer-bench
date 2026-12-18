# Stage 5 - Evidence

**Question:** does the profile artifact carry platform/CPU metadata and a before/after p95
with a hash-parity proof?

**Short answer:** the producer records platform, runtime, CPU model and load average, and the
`--profile` payload carries measured p95 rows beside baseline p95 rows plus a Night-close
scalar parity block. But the gate does not require the metadata, the profile is not tied to a
build or seed, the artifact hash is never verified, and the "hash-parity proof" covers one
synthetic scalar - not farm state, not the live close, and not ruleset parity. The
`--collect` release artifact stores the raw profile without any hash at all.

Probe substitute (operator constraint): source-level evidence; no profile was generated.

## Contract read from the docs

- `lat.md/validity.md:57-63` - the profile "pins `platform`, `nodeVersion`, `cpuModel`,
  `loadAvg1`, warmup and timed sample counts alongside the measurements", judges p95 against
  the committed baseline, and fails on shard-count mismatch; `REQUIRED_PROFILE_LABELS` must be
  measured exactly once with a baseline entry.
- `lat.md/validity.md:19-25` - the baseline p95 values and tolerance.
- `lat.md/spatial-realism.md:31-37` - the sharded close must be bit-identical to the reference.

## What works

`src/farmbench/validity/performance.ts#PerformanceSample` (`:220-235`) records p50/p95/max,
min, stdev, raw samples, CPU user/system, heap delta and peak, category, and optional parity.
`#PerformanceProfile` (`:238-248`) adds schema version, timestamp, platform, Node version,
CPU model, load average, warmup and timed sample counts. `#measureProfile` (`:284-329`):

- runs warmups and then timed samples with `performance.now()`;
- accumulates `process.cpuUsage()` per sample;
- reads `process.memoryUsage().heapUsed` before, after and at peak.

`#runPerformanceProfile` (`:515-704`) isolates persistence samples by preparing a fresh store
per timed call outside the timing window (`:590-645`), and closes/removes every temporary
store in `finally` blocks (`:640-645`, `:689-692`). `scripts/validity-gates.ts#runProfile`
(`:280-333`) prints `baselineComparison` rows (measured p50/p95 beside baseline p95, limit,
delta and state), a parity view and label coverage, and hashes the payload with
`canonicalHash` before writing.

## What is broken or missing

| Id | Finding | Severity |
|---|---|---|
| M-2 | Metadata is optional and unverified; no build/seed identity; runtime version is the Node-compat string | Medium |
| M-3 | The artifact hash is written but never verified or consumed | Medium |
| M-7 | p95 is the max at the default sample counts | Medium |
| L-3 | Aggregate parity entry invents `shardCount: 0` and reuses first-entry digests | Low |
| L-4 | `generatedAt` makes the artifact hash non-reproducible | Low |
| L-5 | CPU model is one CPU; load average is recorded but unused | Low |
| L-6 | The parity digest is a 32-bit FNV hash and is never checked | Low |

### M-2 - metadata exists but is not part of the evidence contract

`cpuModel?` and `loadAvg1?` are optional fields, and `comparePerformanceProfile` never reads
them, nor `schemaVersion`, `platform` or `nodeVersion`. A JSON artifact with none of them
still type-checks as `PerformanceProfile` after a cast and passes comparison. The profile
records no `engineBuildHash`, `catalogHash`, `scoringHash`, `rulesetId`, seed or git revision,
so two profiles cannot be attributed to the same benchmark. `README.md:27` requires Bun
1.3.14, while `nodeVersion: process.version` records the Node compatibility version under
Bun, not the Bun version.

### M-3 - the hash is write-only

`scripts/validity-gates.ts#runProfile` writes `{ ...payload, hash }`, but the profile command
has no `--check`/`--compare` mode and no code reads the hash. `runCollection` (`:688-701`)
embeds the raw `performanceProfile` in its output with no hash at all. Tamper-evidence is
therefore asserted, not enforced.

### M-7 - the distribution summary degenerates to max

`percentiles` (`:251-270`) returns the maximum for n <= 20, which covers the defaults (8
profile samples, 10 `measureProfile` samples, 4 `measureBudget` samples). The recorded p95 of
an 8-sample case is one outlier, not a 95th percentile.

### L-3/L-4/L-5/L-6 - smaller evidence defects

- Aggregate parity row: `shardCount: 0` with digests copied from shard count 1 (`:572-580`).
- `generatedAt: new Date().toISOString()` (`:695`) is inside the hashed payload, so the hash
  cannot be reproduced even for identical measurements.
- `cpus()[0]?.model` ignores heterogeneous CPUs; `loadAvg1` is never used to mark noise.
- `hashF32` is 32-bit FNV-1a and `comparePerformanceProfile` never checks the digests.

## How to fix

1. Make the metadata required in the type and in the comparison; add engine, catalog,
   scoring, ruleset, seed and revision identity; record `Bun.version` / `process.versions.bun`
   (M-2).
2. Add `--check <profile.json>` that recomputes the canonical hash, validates schema and
   metadata, then compares; or drop the hash claim (M-3).
3. Raise the sample count to >= 20 and report p50/p95/p99/max explicitly (M-7).
4. Drop the aggregate parity row or give it real digests; exclude `generatedAt` from the
   hashed payload; use all CPU models and either use or remove load average; replace FNV with
   a full-width digest and compare it (L-3..L-6).
5. Record the ruleset-parity result (opening/final hashes and NAV pair) in the same artifact so
   the hash-parity proof covers farm state, not only the Night-close scalar.
