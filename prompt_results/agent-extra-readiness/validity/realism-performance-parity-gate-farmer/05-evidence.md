# 05 — Evidence

## Contract

- `lat.md/validity.md#Performance profile evidence` says `runPerformanceProfile` records `platform`, `nodeVersion`, `cpuModel`, `loadAvg1`, warmup and timed sample counts; it reports min/stdev and peak heap on each sample; it compares p95 against the committed baseline; and the grid case publishes a float64-byte digest per shard count with an `Object.is` identity requirement.
- `lat.md/validity.md#Calibration and performance` says the committed baseline adds p95 expectations and a `toleranceMultiplier` of 3.
- `lat.md/validity-evidence.md#Automated evidence assembly` establishes that validity evidence is recomputed rather than trusted, and that missing sections fail closed.

## Code path and artifact shape

- `PerformanceProfile` (`src/farmbench/validity/performance.ts:254-266`) carries `schemaVersion`, `generatedAt`, `platform`, `nodeVersion`, optional `cpuModel`/`loadAvg1`, `warmupSamples`, `timedSamples` and `samples`.
- `PerformanceSample` (`performance.ts:234-252`) carries `p50Ms`, `p95Ms`, `maxMs`, `minMs`, `stdevMs`, raw `samplesMs`, CPU user/system time, heap delta/peak, category, and optional `parity`/`parities`.
- `runPerformanceProfile` (`485-669`) fills the metadata and samples. The `NightCloseParity` records (`231-252` / `pool.ts` type) include `syncValue`, `shardedValue`, `bitIdentical`, `syncDigest`, `shardedDigest`, worker counts, `pass` and `advisory`.
- `scripts/validity-gates.ts#runProfile` (`validity-gates.ts:279-334`) wraps the profile with `performanceProfileGate(..., {strict:true})`, `performanceBaselineRows`, a label-coverage block, a flattened `parityView`, and a canonical `hash` over the payload.

## Seed-1 runtime probe

`runPerformanceProfile({samples: 1, warmupSamples: 0})` finished in 15.4 s wall time and returned:

- Metadata: `platform: "linux-x64"`, `nodeVersion: "v26.12.1"`, `cpuModel: "AMD Ryzen 7 5800X 8-Core Processor"`, `loadAvg1: 3.22`, `warmupSamples: 0`, `timedSamples: 1`.
- All seven required labels: `scoring_full` p95 4 ms, `grid_night_close` p95 1 ms, `phase_commit` p95 2 ms, `archive_write` p95 3 ms, `archive_verify` p95 1 ms, `manifest_write` p95 2 ms, `provider_day` p95 14,784 ms.
- `grid_night_close` carried one aggregate `parity` plus four `parities` entries, all `bitIdentical: true`; `parity.advisory: true`.
- `comparePerformanceProfile` returned `pass: true`; `performanceBaselineRows` showed every row `within` with `limitMs = expected x 3`.
- Artifact inspection: `hasSeed: false`, `hasCatalogHash: false`, `hasStateHashParity: false`.

## What works

- Platform, Node version, CPU model, load average, warmup/timed counts, percentiles, min/stdev, CPU time and heap fields are recorded.
- The profile carries per-label p95 rows (via `performanceBaselineRows`) and per-shard parity digests; `--profile` hashes the emitted payload and returns exit 1 on failure.
- The CLI wrapper requires every expected baseline label to be present before setting `pass`.

## What is broken or missing

1. **No identity binding (Medium).** The profile does not record the seed, catalog hash, ruleset id, spatial settings or whether realism domains were active. It cannot prove two profiles are comparing the same farm, and a profile from a cheaper configuration could pass.
2. **No state-hash parity proof (High).** The only parity proof is the synthetic night-close scalar digest. The profile does not include `checkRulesetParity` output (realism hash vs projected standard hash, opening/final NAV), so the "before/after p95 with a hash-parity proof" requirement is only half satisfied.
3. **No before/after p95 inside the artifact (Medium).** `PerformanceProfile` stores one measurement; before/after comparisons exist only when the CLI adds `baselineComparison` rows. A persisted profile by itself has only the measured p95, not the expected/limit delta.
4. **Aggregate parity placeholder (Low).** `runPerformanceProfile` creates the aggregate `parity` with `shardCount: 0` (`performance.ts:540-553`), while `parityFailuresForSample` expects the suite of counts `1,2,4,8`. The current profile includes `parities` so it passes, but a profile carrying only the aggregate is rejected or misleading.
5. **`--profile` payload parity view is only the first shard entry (Low).** `scripts/validity-gates.ts:299-307` flattens `profile.samples.find(sample => sample.parity !== undefined)?.parity`; the full per-shard list remains only inside `profile`.

## Fixes

- Extend `PerformanceProfile` with `seed`, `catalogHash`, `rulesetId`, `spatial`, `realismDomainsActive`, `rulesetParity` (hashes/NAV/pass) and a `baselineRows` array embedding `performanceBaselineRows`.
- Add `checkRulesetParity({seed})` into `runPerformanceProfile` (or into the `--profile` wrapper) and include its result in `pass`; this also closes the Stage 1 enforcement gap.
- Set the aggregate `parity.shardCount` to a documented sentinel or drop it from the type; require `parities` for the grid label in `parityFailuresForSample`.
- Surface the per-shard parity list in the `--profile` `parityView` instead of only the first entry.

## Status

- Evidence: `docs-verified`, `source-verified`, `runtime-probed` (seed-1 minimal profile, metadata/artifact inspection).
- Outcome: **partial** — machine metadata and p95 rows are real, but the profile lacks identity binding, before/after rows in the artifact, and a state-hash parity proof.
