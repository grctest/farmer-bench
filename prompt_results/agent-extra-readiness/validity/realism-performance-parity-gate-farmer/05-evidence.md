# Stage 5 - Evidence

## Does the profile artifact carry platform/CPU metadata and a before/after p95 with a hash-parity proof?

**Metadata: yes. p95: yes. Hash-parity proof: value parity with digests, not a
full-state hash (source-verified).**

`runPerformanceProfile` returns (performance.ts:693-704):

- `schemaVersion: 1`, `generatedAt` (wall clock),
- `platform: <platform>-<arch>`, `nodeVersion`, `cpuModel`, `loadAvg1`,
- `warmupSamples`, `timedSamples`,
- `samples`: each with `label`, `p50Ms`, `p95Ms`, `maxMs`, `minMs`, `stdevMs`,
  raw `samplesMs`, `cpuUserMs`, `cpuSystemMs`, `heapDeltaBytes`.

The `grid_night_close` sample additionally carries `parity` (aggregate) and
`parities` (per shard count) with `syncValue`, `shardedValue`, `bitIdentical`,
`syncDigest`, `shardedDigest`, `workerCounts`, `pass`.

`runProfile` wraps it with the committed baseline identity, the comparison
result, per-label rows (`deltaMs`, `state`), the parity view and `labelCoverage`,
then hashes the payload with `canonicalHash` (validity-gates.ts:310-331).

## Missing or invented labels

No label is invented: rows come from measured samples only. A label absent from
the baseline is surfaced as `no-baseline` in `performanceBaselineRows`
(performance.ts:807-838) and as `missing` in `labelCoverage` - in `--profile`.
The artifact is not deterministic because of `generatedAt` (and the timings).
