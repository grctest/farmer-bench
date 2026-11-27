# Stage 5 — Evidence

Intent: does the profile artifact carry platform/CPU metadata and a before/after p95 with a hash-parity proof?

## Source trace (source-verified)

`src/farmbench/validity/performance.ts`:
- `PerformanceProfile:210-220` — `schemaVersion`, `generatedAt`, `platform`, `nodeVersion`, optional `cpuModel`, `loadAvg1`, warmup/timed sample counts, samples.
- `PerformanceSample:194-207` — label, p50/p95/max/min/stdev, raw `samplesMs`, `cpuUserMs`, `cpuSystemMs`, `heapDeltaBytes`, `heapPeakBytes`, category.
- `runPerformanceProfile:486-496` populates metadata from `process`, `cpus()`, `loadavg()`; `:367-372` compares sync/sharded values as a parity proof; `:383-438` prepares fresh stores outside the timing window.
- `measureProfile:255-301` records min/stdev and CPU/heap for each sample.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Metadata and distribution are modelled | source-verified | types and population above. |
| Artifact is produced by a public script | source-verified (negative) | `runPerformanceProfile` has no caller; no `--profile` flag in `scripts/validity-gates.ts#USAGE:42-68`. |
| Artifact includes a canonical hash of the parity proof | source-verified (negative) | `PerformanceProfile` has no `hash`/`runHash` field; parity is a boolean throw check only. |

## Verdict
The *schema* satisfies the metadata requirement; the *artifact lifecycle* does not. No JSON profile is written, no before/after p95 pair is emitted, and the parity proof is not hashed into an immutable record.

## Fix
Add `bun run validity:gates -- --profile [--out <path>]` writing a canonical-hashed JSON artifact with `before`/`after` p95 rows and a `parity: {syncValue, shardedValue, delta, canonicalHash}` proof.

**Regression scenarios.** Positive: profile artifact contains all 7 labels with metadata and parity delta 0. Negative: omit `grid_night_close` label → release fails closed rather than skipping silently.
