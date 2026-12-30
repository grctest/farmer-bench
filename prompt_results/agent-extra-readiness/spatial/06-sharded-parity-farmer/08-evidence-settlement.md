# 08 — Evidence and settlement

## Contract from the docs

- `lat.md/validity.md#Nightly harness`: parity "is not one of these gates".
- `lat.md/validity.md#Performance profile evidence`: the harness "publishes one float64-byte digest per count via `hashF32` and requiring `Object.is` identity at every count"; "the parity verdict is a release-gate input: `comparePerformanceProfile` fails on any shard-count mismatch and `validity-gates.ts` includes it in `publishable`".

## Source: what the harness actually computes and publishes

`runPerformanceProfile` (`src/farmbench/validity/performance.ts:485`):

1. builds `syntheticNightCloseInput()` — 1024-cell single raster, `layers: 1`, 128-head herd (`performance.ts:459`);
2. calls `nightCloseSync` once (`:518`) and for each count in `NIGHT_CLOSE_PARITY_SHARD_COUNTS = [1,2,4,8]` (`:231`) calls `nightCloseShardedInline({...input, shardCount})`;
3. per count records `syncValue`, `shardedValue`, `bitIdentical = Object.is(...)`, `syncDigest`, `shardedDigest`, `workerCounts`, `pass`, `advisory: true`;
4. collapses an aggregate `parity` = first entry (shardCount 1) with `shardCount: 0`, `bitIdentical = every(...)`, `pass = bitIdentical`;
5. attaches `parity` + `parities` to the `grid_night_close` sample.

The verdict is **recomputed, not trusted**: `parityFailuresForSample` (`performance.ts:735`) requires the parity records and the exact shard set `1,2,4,8`, then re-derives `bitIdentical` and `digestsMatch` from the published numbers and fails if the published flags disagree. `comparePerformanceProfile` (`:778`) and the strict variant (`:798`) both call it.

The gate wiring is real:

- `scripts/validity-gates.ts:283` (`--profile`) → `performanceProfileGate(profile, {strict:true})`, and the `pass` field is `labelCoverage.pass && parityView.pass && comparison.pass`;
- `scripts/validity-gates.ts:691` (`--collect`) → `publishable = report.publishable && verifiersSatisfied && performanceParity.pass && performance.pass`;
- `scripts/validity-gates.ts:383` (`--self-check`) → `harnessPass` includes `performanceParity.pass`.

## Runtime evidence

`probes/probe-03-performance-profile.seed1.ts` → `.out`:

- `grid_night_close` p50/p95 = 1 ms; `parity` = `{shardCount: 0, syncValue: 0.8499602575533354, shardedValue: 0.8499602575533354, bitIdentical: true, syncDigest: "1c06dbaa", shardedDigest: "1c06dbaa", workerCounts: {sync: 0, sharded: 1}, pass: true, advisory: true}`;
- `parities` has four entries (1/2/4/8) with matching values and digests;
- `comparePerformanceProfile`: `pass=true, failures=[]`;
- `performanceProfileGate(strict)`: `pass=true, strict=true, failures=[]`;
- labels measured: all seven `REQUIRED_PROFILE_LABELS`.

`scripts/bench/parallel-bench.ts` (seed 1, 2 ticks) prints `determinism 0/1/2/4/8 identical: true (hash 02766485, value 0.846968)` — note that bench compares `hashF32(Float32Array.from([checksumScalar(value)]))`, i.e. a **6 dp** comparison, not `Object.is`.

## Is the published comparison trustworthy?

**Yes, there is a real two-implementation comparison with a recomputed, gated verdict** — it is not a timing-only number and it is not asserted without evidence. But the evidence has three trust gaps:

1. **Synthetic-only shape.** The parity comparison runs only on `syntheticNightCloseInput` (1 layer, period-17 rationals). That input is float-association-exact, so `Object.is` passes for every count by construction (probe 01). On the 18-layer shape the live notice actually consumes, `bitIdentical` is false at 2/4/8 shards (probe 05). The gate therefore certifies a property the implementation does not have.
2. **The measured "grid_night_close" timing is the single-shard path.** `measureProfile('grid_night_close', …, () => nightCloseShardedInline(nightCloseInput))` passes no `shardCount`, so it measures `shardCount = 1` (04).
3. **The summary `parity` block misleads.** Its `syncValue`/`shardedValue`/`digests` are copied from the `shardCount: 1` entry (always equal, delta 0) while `bitIdentical` is the aggregate. `scripts/validity-gates.ts --profile`'s `parityView` reads only that block, so the published summary shows a zero delta and cannot distinguish a real multi-shard mismatch from a 1-shard tautology. Only the nested `parities` array carries the per-count evidence.
4. **`advisory: true`** says "Bench-only verdict: this parity figure is not a nightly gate" (`performance.ts:222`), yet the verdict *is* a release-gate input via `publishable` (`validity-gates.ts:691`). The label contradicts its use.

The nightly harness never computes a parity figure (`nightly-harness.ts` has no reference to the helpers), which matches the doc but means there is no per-night parity evidence at all.

## Settlement

- **What an agent sees:** nothing. No tool returns parity; `get_grid_status` has no parity field; parity is only in `scripts/validity-gates.ts` output and in the opt-in notice.
- **What the season settles:** nothing. Parity is not scored, not settled, and cannot change NAV.

## Fix

- Fix the parity evidence at the source: compare on the real `closeDayCell`-equivalent input shape (or at least an 18-layer raster with realistic magnitudes), and gate on `checksumScalar` (6 dp) instead of `Object.is`; report `bitIdentical` as diagnostics.
- Fix `measureProfile('grid_night_close')` to time the multi-shard path (e.g. `shardCount: 4`).
- Make the summary `parity` block carry the **worst-case** shard count (or the full `parities` array) and drop the meaningless `shardCount: 0` sentinel; have `validity-gates.ts parityView` read `parities` so the published artifact shows per-count deltas.
- Reconcile `advisory: true` with the gate (`publishable` uses it) — either remove the advisory label or stop gating publication on it.
