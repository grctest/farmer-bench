# Findings and fixes - realism performance parity gate

Static audit only. No tests, benchmarks, season simulations or dispatcher probes were run
(operator constraint); every finding below cites a file/symbol pair and its live-caller chain, or
a committed artifact that can be re-read. Line numbers are as observed in this checkout and are
secondary to the symbol names.

## Counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 6 |
| Medium | 11 |
| Low | 7 |
| Info | 1 |

## High

### H-1 - Realism is gated against a self-generated x1.25 baseline, not the published 50 ms tick budget

- Evidence: `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` (`:40-55`) publishes
  `tick: 50 ms`; `realism/bench/bench.json` records `fullYear.tick.p95 = 6265.164 ms` over
  1,460 ticks with the 1 m grid, zones and individual livestock enabled; `realism/baseline/2026-12-01/baseline.perf.json`
  pins the same number with `toleranceMultiplier: 1.25`; `scripts/bench/check-budgets.ts`
  (`#P95_REGRESSION_MULTIPLIER`, `:13`, comparison `:101-139`) compares only against that
  baseline.
- Chain: `package.json#scripts.check` -> `bun run check-budgets` -> `scripts/bench/check-budgets.ts#loadBaseline`
  -> `realism/baseline/2026-12-01/baseline.perf.json`; the artifact is produced by
  `package.json#scripts.bench:year` -> `scripts/bench/tick-bench.ts#benchmarkFullYear` ->
  `realism/bench/bench.json`. `scripts/release.ts#RELEASE_COMMANDS` has no `check-budgets`.
- Why it matters: a measured p95 of 6,265 ms is ~125x the published 50 ms budget and still
  passes, because the comparison was reduced to "no worse than the number we measured last
  time x1.25". `lat.md/validity.md:41` openly calls 50 ms "a provisional guardrail rather than an
  achieved time", but neither `PerformanceBudget` nor `checkBudget` carries a provisional flag,
  so a reader or gate cannot tell an achieved budget from an abandoned one.
- Fix: in `check-budgets.ts`, map each full-year figure to its absolute budget from
  `PERFORMANCE_BUDGETS` (tick, grid Night close) and fail on breach, keeping the x1.25 ratchet as
  an additional check. If 50 ms is intentionally unenforced, add `provisional: true` to the
  budget entry, print an explicit "skipped by policy" line, and remove the number from the
  published-limits sentence in `lat.md/validity.md:25`.

### H-2 - The release-path parity comparison trusts optional, self-attested parity records

- Evidence: `src/farmbench/validity/performance.ts#comparePerformanceProfile` (`:760-786`)
  iterates `sample.parities ?? (sample.parity === undefined ? [] : [sample.parity])` and fails
  only when `parity.pass !== true`; `#requiredProfileFailures` (`:738-757`) checks labels and
  baseline entries only. `NightCloseParity` (`:201-213`) carries `pass` and `bitIdentical` as
  caller-supplied fields. `scripts/validity-gates.ts#runCollection` (`:679-687`) feeds that
  verdict into `publishable`.
- Chain: `scripts/release.ts#RELEASE_COMMANDS` -> `validity:gates --collect` ->
  `scripts/validity-gates.ts#runCollection` -> `#runPerformanceProfile` ->
  `comparePerformanceProfile` -> `publishable`.
- Why it matters: a profile with a `grid_night_close` sample but no parity record passes, a
  profile with one shard count passes, and a parity record whose `pass: true` contradicts
  `syncValue`/`shardedValue` also passes. The check reads an assertion instead of recomputing it,
  so a realism-parity regression cannot reliably block release.
- Fix: require `sample.parities` for the grid label; require its shard counts to equal
  `NIGHT_CLOSE_PARITY_SHARD_COUNTS` exactly; recompute
  `bitIdentical = Object.is(syncValue, shardedValue)` and derive `pass` from that plus digest
  equality; reject `workerCounts` inconsistent with the shard count; validate
  `schemaVersion === 1` and the metadata before comparing.

### H-3 - The labelled grid case does not exercise the live Night close, and the live parity input is mis-shaped

- Evidence: `src/farmbench/validity/performance.ts#syntheticNightCloseInput` (`:489-508`) builds
  one 1,024-element raster with `layers: 1`, one field and 128 integer herd weights;
  `#runPerformanceProfile` (`:581-589`) times `nightCloseShardedInline(nightCloseInput)` with no
  `shardCount` (so one shard). The live Night close is
  `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` (`:1326-1514`), which calls
  `closeDayCell` per dirty cell (`:1433`) and never calls the pooled path.
  `#shardParityNoticeForEntry` (`:1517-1560`) builds `rasters = LAYER_NAMES.map(...)` (18
  single-layer rasters) but passes `layers: LAYER_NAMES.length` (18), is emitted only when
  `shardParityCheckEnabled` is set (`:1631-1639`), and its `GRID_SHARD_PARITY` notice has no
  consumer (grep finds the code only in `grid-tick.ts`).
- Chain: `runCollection` -> `runPerformanceProfile` -> `nightCloseShardedInline`; and
  `applyGridTickToState` -> `shardParityNoticeForEntry` (only with `--shard-parity` /
  `runConfig.shardParityCheckEnabled`).
- Why it matters: the profile's realism-heavy case is a microkernel detached from the code that
  actually closes a Night in a run. A regression in `closeNightChunks` or `closeDayCell` cannot
  move the profile. The opt-in live check compares a kernel configuration that does not match
  the live close (18 rasters of `cells` elements interpreted as 18 layers), so it can pass while
  the real close diverges; and even a divergence is only a notice.
- Fix: measure the live close (export a pure `nightCloseField(entry)` from `grid-tick.ts` or
  drive `applyGridTickToState` on a fixed `--seed 1` farm) under a labelled profile case. Build
  the notice input as 18 rasters with `layers: 1`, or one interleaved raster of
  `LAYER_NAMES.length * cells` with `layers: 18`. Make a checksum divergence fail a gate instead
  of posting a notice.

### H-4 - "Bit-identical" is claimed but not guaranteed by construction, and the live path itself says exact bits are informative only

- Evidence: `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline` (`:58-96`)
  reduces each shard separately, then `#mergeGridPartials` (`:104-134`) and
  `#recombineNightClose` (`:137-155`) add the partial sums; `#mergeScalarPartials` in
  `shards.ts` does the same for the herd. Float addition is not associative, so regrouping
  changes rounding. `src/farmbench/engine/spatial/grid-tick.ts:1535-1537` states: "Partial sums
  merge with a different float association than the sequential reference, so exact bits are
  informative only; the canonical 6dp checksum is the comparison that decides parity."
  `lat.md/spatial-realism.md:33` and `lat.md/spatial-internals.md:5,31` claim bit-identical /
  identical accumulation order.
- Chain: `runPerformanceProfile` -> `Object.is(syncClose.value, shardedClose.value)` ->
  `parity.pass` -> `comparePerformanceProfile` -> `publishable`; the live notice uses
  `checksumScalar` instead (`grid-tick.ts:1539-1540`).
- Why it matters: the gate can fail spuriously on data whose grouped sum rounds differently,
  and it can pass a shared wrong kernel (both sides call the same `gridShardSum`). A stub that
  returned `referenceNightClose` for every shard count would pass every parity entry, because
  nothing checks that shards actually ran.
- Fix: pick one contract. Either compare `checksumScalar` equality (matching the live comment)
  and rename `bitIdentical`, or make the merge replay the reference accumulation exactly by
  carrying ordered per-term partials instead of pre-summed shard scalars. Add adversarial
  magnitudes and verify shard partial counts/keys, not just the final scalar. Correct the
  bit-identical claims until then.

### H-5 - Ruleset parity is not a release gate and has no genuine standard control

- Evidence: `src/farmbench/validity/performance.ts#checkRulesetParity` (`:434-486`) starts both
  sides from one realism run; the control is `standardParityProjection` of the opening state
  (`:451-454`) and keeps `runConfig`. `src/farmbench/engine/run-config.ts#resolveRunConfig`
  (`:233`) always stamps `rulesetId: 'realism_v1'`;
  `src/farmbench/engine/state/advanced-systems-state.ts:18` declares
  `RulesetId = 'realism_v1'`; `src/farmbench/engine/facade.ts#endPhase` (`:305`) hardcodes
  `realism_v1` for the system assembly. `scripts/release.ts#RELEASE_COMMANDS` (`:118-191`) does
  not include `--self-check`; the only caller of `checkRulesetParity` is
  `scripts/validity-gates.ts#runSelfCheck` (`:374`, dispatched at `:109-116`).
- Chain: `validity:gates --self-check` -> `runSelfCheck` -> `checkRulesetParity`; release runs
  `--collect`, which never calls it.
- Why it matters: the central validity claim of this lens - enabling realism does not change
  standard hashes or NAV - is checked for one day (default 4 ticks) in an optional command,
  against a control that still runs the realism system set and still declares the realism
  ruleset. `src/farmbench/runner/results.ts:238-240` still admits the label `standard` in public
  provenance even though no engine path can produce it, and
  `src/farmbench/engine/authorized-probe.ts#mixedRulesetRejection` is documented as a no-op
  guard.
- Fix: if `standard` remains a comparability claim, build a real standard run-config fixture
  (ruleset plus spatial off), pin a committed opening/final hash, and put the check on the
  release path. Otherwise delete the standard claim, rename the function
  `realismOverlayParity`, and stop accepting `standard` in result provenance.

### H-6 - The full-year realism final state hash is recorded but never compared

- Evidence: `scripts/bench/tick-bench.ts#benchmarkFullYear` (`:251-298`) returns
  `finalStateHash` (`:292`); `realism/bench/bench.json` stores it;
  `scripts/bench/check-budgets.ts` (`:101-139`) reads only `tick` and `gridNightClose` p95 and
  never looks at the hash; no other consumer compares it.
- Chain: `package.json#scripts.bench:year` -> `tick-bench --year` -> `bench.json`;
  `package.json#scripts.check` -> `check-budgets` -> baseline.
- Why it matters: this is the only committed hash of a full 1 m realism year, and it is inert.
  Enabling a realism domain could change canonical state and the bench gate would still pass.
  Stage 1's "standard run hash unchanged" has no committed reference at all.
- Fix: pin `expectedOpeningStateHash` and `expectedFinalStateHash` in
  `realism/baseline/<date>/baseline.perf.json` and fail in `check-budgets` on mismatch; at
  minimum record the opening hash beside the final one.

## Medium

### M-1 - The budget and baseline authorities are disjoint and hand-duplicated

- Evidence: `performance.ts#PERFORMANCE_BUDGETS` (`:40-55`) has `tick`, `observation`,
  `dispatch_round`, `provider_day`, `catalog_load`, `scoring`;
  `#PERFORMANCE_BASELINE.expectedP95Ms` (`:707-720`) has `scoring_full`, `phase_commit`,
  `archive_write`, `archive_verify`, `manifest_write`, `grid_night_close`, `provider_day`.
  Only `provider_day` overlaps. `#REQUIRED_PROFILE_LABELS` (`:722-730`) re-types the baseline
  keys by hand. `checkBudget('grid_night_close')` throws `unknown performance budget`
  (`:66-70`).
- Chain: `runPerformanceSuite` -> `measureBudget` -> `checkBudget`; `runCollection` ->
  `comparePerformanceProfile` -> `PERFORMANCE_BASELINE`.
- Why it matters: the realism-heavy case can never be budget-checked, and the budgeted cases
  are never profile-checked; a new label can be added to one authority and silently ignored by
  the other.
- Fix: one table `PerformanceCase { label, maxMs, expectedP95Ms?, required?, category }`, with
  `PERFORMANCE_BUDGETS`, `REQUIRED_PROFILE_LABELS` and `PERFORMANCE_BASELINE` derived from it
  and an assertion that every case has both or an explicit reason it does not.

### M-2 - Profile metadata is optional and unverified, and the profile does not identify the build

- Evidence: `PerformanceProfile` (`:238-248`) declares `cpuModel?` and `loadAvg1?` optional;
  `#runPerformanceProfile` (`:693-703`) fills `platform`, `nodeVersion`, `cpuModel`,
  `loadAvg1`; `#comparePerformanceProfile` (`:760-786`) checks none of them and does not check
  `schemaVersion`. It records no `engineBuildHash`, `catalogHash`, `scoringHash`, `seed`,
  `rulesetId` or revision. `README.md:27` pins Bun 1.3.14, while `nodeVersion: process.version`
  records the Node compatibility string rather than the Bun version.
- Chain: `runCollection` -> `runPerformanceProfile` -> `comparePerformanceProfile`;
  `runProfile` writes the artifact.
- Why it matters: a profile cannot be attributed to a code or data version, and a hand-made
  artifact without CPU metadata passes. Stale or foreign evidence is indistinguishable from
  fresh evidence.
- Fix: make platform/runtime/CPU/load required, add engine, catalog, scoring, ruleset, seed and
  git revision fields, record `Bun.version` (or `process.versions.bun`) when present, and reject
  missing/mismatched identity in `comparePerformanceProfile`.

### M-3 - The profile artifact hash is written but never verified or consumed

- Evidence: `scripts/validity-gates.ts#runProfile` (`:326-332`) builds
  `artifact = { ...payload, hash: canonicalHash(payload) }` and writes it with `--out`. The usage
  block (`:54-66`, `:86-88`) has no `--check`/`--compare` for profiles, and no code reads
  `profile.hash`; `comparePerformanceProfile` accepts an arbitrary in-memory object.
- Chain: `bun run validity:gates -- --profile --out <file>` -> writer only.
- Why it matters: the claimed tamper-evident artifact is write-only evidence. An operator can
  edit a saved profile without detection, and no gate re-verifies the recorded hash.
- Fix: add `--check <profile.json>` that (1) parses, (2) recomputes the canonical hash, (3)
  validates schema and metadata, (4) runs the comparison; or remove the hash from the payload
  and stop describing the profile as hashed evidence.

### M-4 - Worker-count semantics in parity evidence are wrong

- Evidence: `pool.ts#nightCloseShardedInline` defaults `shardCount` to 1 (`:61`) and returns
  `workers: shardCount` (`:93`) even though `shards.ts#shardCount` (`:25-34`) clamps the real
  shard total to `min(workers, total)`. `scripts/bench/parallel-workers.ts#nightCloseParallel`
  (`:42`) calls `nightCloseShardedInline(input)` for `workers === 1` with no `shardCount`, so
  the "workers: 1 sorted-merge path" is a single-shard run with no cross-shard merge.
- Chain: `nightCloseParallel(input, 1)` -> `nightCloseShardedInline` -> one grid shard per
  raster plus one herd shard -> `recombineNightClose`.
- Why it matters: the stage-2 question asks whether `workers: 0` and the `workers: 1`
  sorted-merge path agree. At workers 1 there is nothing to merge, so the answer is trivially
  yes and proves nothing about sharded recombination. Parity records can also claim 8 workers
  when fewer shards existed.
- Fix: pass `shardCount` explicitly from the caller, return both requested and effective shard
  counts, and make the workers=1 evidence case use a real multi-shard plan (or rename it).

### M-5 - The threaded pool slices rasters before sharding, losing start alignment and boundary terms

- Evidence: `scripts/bench/parallel-workers.ts#nightCloseParallel` (`:50-58`) and
  `PersistentNightClosePool#run` (`:249-259`) send `raster.slice(startCell, endCell)` with
  `start: 0`. `kernels.ts#gridShardSum` (`:27-45`) snaps `start` up to the layer stride (`:35`)
  only when it sees the true offset; on a slice it sees 0. The module comment (`:155-165`)
  claims workers on/off hashes are identical.
- Chain: `scripts/bench/year-proof.ts#runYearWithFreshPool` -> `PersistentNightClosePool#run`
  -> worker -> `gridShardSum`.
- Why it matters: when a shard boundary is not layer-aligned (e.g., a 486,000-element raster
  split 7 ways), the sliced worker visits a different cell set than the reference, and the last
  cell can read past the slice as zero. Determinism across worker counts is then not
  guaranteed even though it is documented as bit-identical.
- Fix: send the full raster with absolute `start`/`end` (as the inline path does), or snap
  slices to layer boundaries and include the boundary cells needed by the three-layer read.

### M-6 - Bench determinism compares a float32 hash of a 6-decimal checksum, not exact bits

- Evidence: `scripts/bench/parallel-bench.ts` (`:248-261`) computes
  `hashF32(Float32Array.from([checksumScalar(value)]))` and sets `identical` by hash equality;
  `kernels.ts#checksumScalar` (`:98-100`) rounds to six decimals. `lat.md/spatial-realism.md:33`
  claims bit-identical results.
- Chain: `parallel-bench` -> `perWorker[...].hash` -> `identical` -> `check-budgets`
  (`raw.determinism?.identical`).
- Why it matters: differences below 5e-7 pass, and the float32 cast loses further precision.
  The published determinism claim is therefore weaker than "bit-identical" and cannot detect a
  small drift.
- Fix: compare exact float64 bit patterns (`DataView#getBigUint64`) across worker counts and
  store both raw values, not only a hash of the rounded value.

### M-7 - p95 equals the maximum at the default sample counts, so one noisy sample decides

- Evidence: `performance.ts#percentiles` (`:251-270`) indexes
  `ceil(0.95 * n) - 1`; for `n = 8` (profile default, `:518`) that is index 7 = max, for
  `n = 10` (`measureProfile` default, `:291`) also max, and for `n = 4`
  (`measureBudget` default, `:94`) also max. The comment at `:250` says it avoids letting one
  noisy sample decide.
- Chain: `runPerformanceProfile` -> `measureProfile` -> `percentiles` -> `p95Ms` ->
  `comparePerformanceProfile`.
- Why it matters: a single OS hiccup can fail the p95 gate, and the reported p95 is not a
  distribution estimate.
- Fix: raise timed samples to at least 20 (or 100 for cheap kernels), or use a trimmed
  estimator; publish max separately as is already done.

### M-8 - Ruleset parity cannot detect an inert realism implementation

- Evidence: `checkRulesetParity` (`:466-484`) sets `realismDomainsActive` from data presence
  only and never requires `realismHash !== standardHash` or `realismHash !== controlHash`; it
  compares only the final hash, not a per-tick chain, and does not compare the opening hash.
- Chain: `runSelfCheck` -> `checkRulesetParity`.
- Why it matters: if grid/zone data is present but does nothing, projection is a no-op and the
  parity check passes, reporting realism as validated.
- Fix: assert the projected realism hash differs from the control when domains are active, add
  a positive control where a known realism-owned mutation must change the projected hash, and
  compare a hash chain across ticks (including the opening).

### M-9 - The grid Night-close baseline is uncalibrated to the realism workload and times one shard only

- Evidence: `PERFORMANCE_BASELINE.expectedP95Ms.grid_night_close = 100` for the 1,024-cell,
  one-layer synthetic input; `runPerformanceProfile` (`:581-589`) times only the default
  one-shard call. The committed full-year realism close is 53.639 ms p95 over 161,800 cells
  (`realism/bench/bench.json`). With the x3 tolerance the profile limit is 300 ms, i.e. about
  0.293 ms/cell versus the measured ~0.00033 ms/cell - roughly 880x slack.
- Chain: `runCollection` -> `runPerformanceProfile` -> `grid_night_close` sample ->
  `comparePerformanceProfile`.
- Why it matters: a large regression in the realism close can pass the labelled case, and the
  multi-shard cost (the thing parity is about) is never timed.
- Fix: derive the baseline from the live full-year case, time every shard count separately
  (parity untimed), and stop treating a 1,024-cell sliding-window sum as "grid Night close".

### M-10 - The budget suite is off the release path and its provider/dispatch cases are shallow

- Evidence: `runPerformanceSuite` (`:160-198`) is called only from
  `scripts/validity-gates.ts#runSelfCheck` (`:371`), and `RELEASE_COMMANDS` has no
  `--self-check`. Inside it, `provider_day` uses `new ScriptedProvider([])` (`:189-194`) and
  `dispatch_round` times `createSession` plus `invokeTool` (`:183-187`).
- Chain: `bun run validity:gates -- --self-check` -> `runSelfCheck` -> `runPerformanceSuite`.
- Why it matters: a budget breach cannot block a release, and the two expensive cases do not
  measure a real provider day or a pure dispatcher round.
- Fix: run the suite in release (or fold the budgets into the profile command), use a scripted
  day with several tool calls, and create the session outside the timed function.

### M-11 - The parity projection leaves realism-owned field state behind

- Evidence: `performance.ts#REALISM_OWNED_FIELD_KEYS` (`:381-386`) removes only `zones`,
  `zoneSoils`, `zoneHistories`, `gridRef`, plus top-level `gridQuality` (`:401-404`).
  `src/farmbench/engine/state/field-state.ts` also declares `zoneSpray` (`:169`) and
  `zoneApplicationLogs` (`:175`) as REALISM-owned and always materialized, and work orders can
  carry `zoneId`/`zones` (`scheduler/work-orders.ts:447,553`).
- Chain: `checkRulesetParity` -> `standardParityProjection`.
- Why it matters: the claimed "standard farm truth" is not standard; leftover realism state is
  present in both arms, so the comparison can pass while a true standard farm would differ, and
  it can throw on internally inconsistent projected state (zone-scoped orders without zones).
- Fix: define one exported `REALISM_OWNED_STATE_KEYS` contract beside `FieldState`, project all
  of it (including zone-scoped work orders/notices), and assert that no `zone*`/`grid*` key
  survives projection.

## Low

### L-1 - Dead parity/performance surfaces

- Evidence: `performanceProfileGate` (`performance.ts:872-881`), `liveGridTickReport`
  (`:352-378`) and `verifyNightCloseParity` (`pool.ts:164-175`) have no caller outside their own
  file (the latter is also documented as caller-less in `lat.md/spatial-internals.md:33`).
- Fix: delete them, or wire them into the profile command so there is one comparison path.

### L-2 - `measureBudget` performs two untimed calls, not one warmup

- Evidence: `performance.ts#measureBudget` (`:91-105`) calls `fn()` at `:96` and `:97` before
  sampling; the doc (`:84-90`) says one warmup.
- Chain: `scripts/validity-gates.ts#runSelfCheck` -> `runPerformanceSuite` -> `measureBudget`.
- Fix: drop the second untimed call or document it as a baseline sample.

### L-3 - The aggregate parity entry invents `shardCount: 0` and reuses the first entry's digests

- Evidence: `runPerformanceProfile` (`:572-580`) spreads `parities[0]` and overrides
  `shardCount: 0` and the aggregate `bitIdentical`; `syncDigest`/`shardedDigest` still describe
  shard count 1.
- Chain: `scripts/validity-gates.ts#runCollection` -> `runPerformanceProfile` ->
  `comparePerformanceProfile` (reads only `parities` when present).
- Fix: drop the aggregate entry (the per-count entries already carry the verdict) or give it its
  own real digests and a documented sentinel.

### L-4 - `generatedAt` makes the profile artifact hash non-reproducible

- Evidence: `PerformanceProfile.generatedAt` (`:240`) is set from `new Date()` (`:695`) and is
  covered by the artifact hash (`scripts/validity-gates.ts:326`).
- Chain: `validity:gates --profile` -> `runProfile` -> `runPerformanceProfile` -> artifact hash.
- Fix: exclude wall-clock fields from the hashed payload or hash a canonical projection.

### L-5 - CPU/load metadata is coarse and unused

- Evidence: `runPerformanceProfile` (`:698-699`) takes `cpus()[0]?.model` and rounds
  `loadavg()[0]`; `comparePerformanceProfile` ignores both.
- Chain: `runCollection` -> `runPerformanceProfile` -> `comparePerformanceProfile`.
- Fix: record per-CPU models and core count, and either use load average to mark a noisy profile
  or drop it.

### L-6 - The parity digest is a 32-bit FNV hash and is never checked

- Evidence: `kernels.ts#hashF32` (`:84-95`) is FNV-1a 32-bit; `comparePerformanceProfile`
  reads only `parity.pass`, never `syncDigest`/`shardedDigest`.
- Chain: `runPerformanceProfile` -> `hashF32` -> `NightCloseParity` -> `comparePerformanceProfile`.
- Fix: use the full float64 bit string (or SHA-256) and compare digests as well as values.

### L-7 - Default and strict comparisons are duplicated

- Evidence: `comparePerformanceProfile` (`:760-786`) and `comparePerformanceProfileStrict`
  (`:788-814`) repeat the same loop with one branch changed.
- Chain: `scripts/validity-gates.ts#runCollection` -> `comparePerformanceProfile`;
  `validity:gates --profile` -> `runProfile` -> `comparePerformanceProfileStrict`.
- Fix: implement one function with a `strict` flag (as `performanceProfileGate` already does)
  so future changes cannot drift.

## Info

### I-1 - The documentation already discloses the weakest links, but the code does not encode them

- Evidence: `lat.md/validity.md:17` says the grid Night-close parity figure is bench-only and not
  a nightly gate; `:41` says the 50 ms tick is provisional and the live 1 m Night tick was
  measured around two seconds. Neither `PerformanceBudget` nor `NightCloseParity` records a
  provisional/advisory status.
- Why it matters: the prose is honest, but a machine reader of `PERFORMANCE_BUDGETS` or a
  release report sees a hard 50 ms number and a passing parity verdict with no signal that both
  are advisory.
- Fix: carry `provisional`/`advisory` flags in the data and print them in the profile and
  self-check output.
