# Farming Benchmark System Improvements

> Independent critique of the benchmark architecture, measurement accuracy, data collection, and execution flow. Severity reflects impact on *rankability* (whether a score means what it claims) and on reproducibility.

---

## 1. Architecture Overview (as coded)

```
createRun() → GridWorld + FarmState
     ↓
season/orchestration.ts:400  orchestrateSeason(attempts, resolveAdapter, options)
     ├─ preflightModels()  → per-model credential/context discovery
     ├─ worker pool (effectiveParallel, per-provider semaphore)
     │    └─ executeAttemptInner() → createManagedRun → createSession → runProviderDay loop
     │           └─ providers/session.ts:662  runProviderDay  (Phase morning→night, round loop)
     │                  └─ runner/dispatcher.ts:941  invokeTool / invokeBatch → engine/tick.ts:62  runTick
     │                         └─ engine/systems.ts:124  createStandardSystems  (canonical order)
     └─ scoring.ts:330  scoreFarmRun(opening, terminal, outcome) → AttemptManifest
            └─ persistence/run-store.ts:516  scoreRunAtStop  (persisted, hash-chained)
```

Key contracts as coded: `tick.ts:95` `assertSameSystemSet`, `tick.ts:112` `validateSystemOrder`, `engine/scoring.ts:289` `SCORING_POLICY_HASH`, `persistence/run-store.ts:302` WAL + hash, `runner/rankability.ts` exclusion rules.

---

## 2. Measurement Accuracy — High Severity

### 2.1 Wall-clock is contaminated (High)

**Where:** `validity/performance.ts:78` `measureBudget` / `measureProfile:247` and `providers/session.ts:983` `performance.now()` vs `engine/spatial/io.ts:183` `performance.now()` are correctly monotonic, but the *measured scope* is not isolated:

* `validity/performance.ts:148` `catalog_load` measures `loadCatalogBundle()` which does `Promise.all([...])` over file I/O plus schema validation; cold vs warm cache variance dominates the 2s budget.
* `validity/performance.ts:299` `phase_commit` samples reuse the same `store` handle without `VACUUM`, `ANALYZE`, or WAL checkpoint between samples — later samples pay write-amplification of earlier ones.
* `providers/session.ts:387` `OBSERVATION_BODY_CACHE` and `engine/facade.ts:31` `SYSTEM_SET_CACHE` are global: first sample warms the cache for later samples, so p50 is artificially low.

**Recommendation (preserve semantics, isolate):**

```ts
// BEFORE — validity/performance.ts:148
const catalogLoad = await measureBudgetAsync('catalog_load', () => loadCatalogBundle());

// AFTER — isolate cold vs warm, document both, budget the warm path
export async function measureCatalogLoad(): Promise<{ cold: BudgetCheck; warm: BudgetCheck }> {
  // Cold: fresh process would be ideal; here we at least clear the require cache
  // and measure twice, reporting both.
  const cold = await measureBudgetAsync('catalog_load', () => loadCatalogBundle(), 1);
  const warm = await measureBudgetAsync('catalog_load', () => loadCatalogBundle(), 4);
  return { cold: cold.check, warm: warm.check };
}

// For phase_commit — reset store per sample or checkpoint WAL:
for (let i = 0; i < samples; i++) {
  const store = openRunStore(tmpPath); // or reuse but do WAL checkpoint
  const started = performance.now();
  store.commitPhase(...);
  samplesMs.push(performance.now() - started);
  store.close();
  await rm(tmpPath);
}
```

Document that `tick` and `observation` budgets exclude persistence; otherwise a faster disk makes the benchmark look “smarter.”

### 2.2 Percentiles hide bimodality (Medium)

`validity/performance.ts:212` `percentiles()` uses `ceil(p95 * len)` indexing — correct for tail, but a bimodal distribution (e.g., first tick vs subsequent) is invisible with p50/p95 alone. Add a `histogram` or at least `min` + `stdev` to `PerformanceSample:187`.

```ts
// BEFORE
export interface PerformanceSample { readonly p50Ms: number; readonly p95Ms: number; readonly maxMs: number; ... }

// AFTER — add shape signal without breaking schema (new optional field)
export interface PerformanceSample {
  readonly p50Ms: number; readonly p95Ms: number; readonly maxMs: number;
  readonly minMs?: number; readonly stdevMs?: number;
  readonly histogram?: readonly { readonly bucketMs: number; readonly count: number }[];
  // ...
}
```

### 2.3 Scoring basis is auditable but easy to misread (High)

`engine/scoring.ts:330` correctly carries both bases (`openingBases`, `terminalBases`) and `season/orchestration.ts:1250` `medianNavByModel` explicitly reads `forced`. However, legacy manifests without `terminalBases` fall back to `terminal.total` which *is* holding when `outcome==='completed'`. A leaderboard that naively uses `manifest.navCents` mixes bases.

**Recommendation:** Add a runtime guard in `season/orchestration.ts:1260`:

```ts
// BEFORE
navs.push(manifest.score.terminalBases?.forced.total ?? manifest.score.terminal.total);

// AFTER — fail closed rather than silently mixing bases
function forcedNav(manifest: AttemptManifest): number {
  const forced = manifest.score.terminalBases?.forced.total;
  if (forced !== undefined) return forced;
  if (manifest.navBasis === 'forced') return manifest.score.terminal.total;
  throw new HarnessError(`manifest ${manifest.runId} missing forced basis — cannot rank`);
}
```

Wire `runner/results.ts` leaderboard to the same helper; surface a warning in `validity/gates.ts` when any manifest is missing `terminalBases`.

### 2.4 Grid/parallel budgets are synthetic-only (Medium)

`engine/spatial/io.ts:178` `benchNightClose` iterates every cell linearly; `engine/spatial/parallel/pool.ts:59` `nightCloseShardedInline` shards but with `workers=1`. Neither exercises real parallelism, and `benchNightClose` hashes `qDay` trivially without validating against the sharded path.

**Recommendation — wire instead of deleting:**

```ts
// validity/performance.ts — new sampled case inside runPerformanceProfile
rows.push(await measureProfile('grid_night_close_sync', 'engine', async () => {
  const { field, dirty } = makeFieldGrid(1000); // seeded
  benchNightClose(field, dirty, sensitivities);
}, opts));
rows.push(await measureProfile('grid_night_close_sharded', 'engine', async () => {
  const { field, dirty } = makeFieldGrid(1000);
  nightCloseShardedInline(toNightCloseInput(field, dirty));
}, opts));
// Assert parity: sync === sharded hash on same seed (run once, not sampled)
assert.strictEqual(syncHash, shardedHash);
```

---

## 3. Data Collection — Medium to High

### 3.1 Provider-turn retention is lossy and unweighted (Medium)

`persistence/run-store.ts:798` keeps 5000 turns per run via `DELETE ... OFFSET ?`. For a 300-day attempt with 4 phases × 8 rounds, this retains the last ~150 days only. Early strategy matters more for audit, so tail-only truncation biases post-hoc analysis.

**Recommendation:** Keep bounded size but use *stratified* retention — first 100 + last 4900, or sample 1-in-N for the middle. Preserve behavior for existing pruning; add `PROVIDER_TURN_RETENTION_STRATIFIED` behind flag.

```ts
// BEFORE — run-store.ts:821
const prune = db.prepare(`DELETE FROM provider_turn WHERE run_id = ? AND id <= ( SELECT id FROM provider_turn WHERE run_id = ? ORDER BY id DESC LIMIT 1 OFFSET ? )`);

// AFTER — stratified: keep head + tail, not just tail (sketch)
const KEEP_HEAD = 100;
const KEEP_TAIL = PROVIDER_TURN_RETENTION - KEEP_HEAD;
const pruneMiddle = db.prepare(`DELETE FROM provider_turn WHERE run_id = ? AND id > ? AND id <= ( SELECT id FROM provider_turn WHERE run_id = ? ORDER BY id DESC LIMIT 1 OFFSET ? )`);
```

Do not remove the 5000 cap; refine it.

### 3.2 Telemetry is collected but not aggregated (Medium)

`providers/session.ts:732` `telemetryErrors` and `observerErrors` are `string[]` per day, then `season/orchestration.ts:1127` `progressErrors` aggregates only manifest write failures. `runner/dispatcher.ts:35` `rollupCacheStats` is emitted per session but never stored in `AttemptManifest` beyond `operatorTelemetry`.

**Recommendation:** Thread `telemetryErrors`/`observerErrors` through `ProviderDayResult:144` → `AttemptManifest` (new optional arrays) and display in `season/reports.ts`. Keep existing `progressErrors`; add `attemptErrors`.

```ts
// season/orchestration.ts — inside executeAttemptInner after providerDays loop
const attemptErrors = [...telemetryErrors, ...observerErrors];
const core = {
  // ... existing fields
  ...(attemptErrors.length === 0 ? {} : { attemptWarnings: attemptErrors }),
};
```

### 3.3 Manifest integrity is hash-chained but not end-to-end (High)

`season/manifests.ts` (`attemptContentHash`) and `persistence/archive.ts` (`writeRunArchiveManifest`) both hash, but `season/orchestration.ts:1136` `contentHash` is computed over `core` *without* `archiveDigest`; sealing recomputes over `sealedCore` with digest. A manifest re-written without re-hashing the archive passes `contentHash` but fails archive verification — the two chains are not cross-linked.

**Recommendation:** Link them explicitly:

```ts
// manifests.ts — include archive digest in content hash input when present
export function attemptContentHash(core: AttemptManifestCore & { archiveDigest?: string }): string {
  return canonicalHash({ ...core, archiveDigest: core.archiveDigest ?? null });
}
// And verify both in validity/gates.ts: require manifest.contentHash === recomputed
// and archive rootHash === manifest.archiveDigest when both present.
```

---

## 4. Execution Flow — High Severity

### 4.1 Custom semaphore with abort race (High)

`season/orchestration.ts:445` implements provider concurrency with:

```ts
const providerActive = new Map<string, number>();
const providerWaiters = new Map<string, (() => void)[]>();
const acquireProvider = async (provider: string): Promise<(() => void) | null> => {
  while ((providerActive.get(provider) ?? 0) >= perProviderLimit) {
    await new Promise<void>((resolve) => {
      const waiters = providerWaiters.get(provider) ?? [];
      waiters.push(resolve);
      providerWaiters.set(provider, waiters);
    });
  }
  providerActive.set(provider, (providerActive.get(provider) ?? 0) + 1);
  // ...
};
```

Issues: `wakeProviderWaiters` on abort resolves all waiters but does not reject or return `null` to the waiting `acquireProvider` loop check until the *next* iteration; a waiter that acquires after abort still increments `providerActive`. `release` only wakes one waiter, but `wakeProviderWaiters` drains all — double wake on abort+release.

**Recommendation:** Replace with a tested primitive; preserve abort semantics:

```ts
// runner/semaphore.ts — new file, no global state
export class ProviderSemaphore {
  constructor(private readonly limit = 1, private readonly signal?: AbortSignal) {}
  private active = 0;
  private queue: Array<{ resolve: (v: () => void) => void; reject: (e: Error) => void }> = [];
  async acquire(): Promise<(() => void) | null> {
    if (this.signal?.aborted) return null;
    if (this.active < this.limit) { this.active++; return this.release.bind(this); }
    return new Promise<(() => void) | null>((resolve, reject) => {
      const onAbort = () => { this.queue = this.queue.filter(q => q.resolve !== resolve); resolve(null); };
      this.signal?.addEventListener('abort', onAbort, { once: true });
      this.queue.push({ resolve: (v) => { this.signal?.removeEventListener('abort', onAbort); resolve(v); }, reject });
    });
  }
  private release(): void { this.active--; const next = this.queue.shift(); if (next) { this.active++; next.resolve(this.release.bind(this)); } }
}

// orchestration.ts — then
const semaphoreByProvider = new Map<string, ProviderSemaphore>();
for (const key of providerKeys) semaphoreByProvider.set(key, new ProviderSemaphore(perProviderLimit, options.signal));
```

Keep the abort→wake contract, fix the race, and make it unit-testable.

### 4.2 Horizon enforcement is correct but asymmetric (Medium)

`runner/dispatcher.ts:926` `clampSleepToHorizon` correctly caps `sleep` but `providers/session.ts:1014` provider-day loop advances via `phaseCompleted` counting while `season/orchestration.ts:1018` `while (absoluteRunDay(...) < targetAbsoluteDay)` re-checks the horizon. If `runProviderDay` returns early on `bankrupt`, orchestration still scores and seals — correct. But a `harness_error` during `runProviderDay` is caught at `season/orchestration.ts:604` as `AttemptHarnessFailure` and re-scored via `recordHarnessFailure` with `opening` only, discarding any partial progress (and any partial persistence).

**Recommendation:** On harness failure, attempt to `readLatestSnapshot(runId)` from the store before falling back to opening. Already done for `opened.store.writeSnapshot` at `season/orchestration.ts:1212`; extend to the harness path:

```ts
// recordHarnessFailure — try persisted latest first (preserve behavior, add fallback)
const opening = openingState ?? await readLatestOrOpening(attempt.runId, catalog);
function readLatestOrOpening(runId: string, catalog: LoadedCatalogBundle): Promise<FarmState> {
  const latest = opened?.store.readLatestSnapshot(runId) ?? null;
  if (latest) return latest;
  return createRun({ seed: attempt.seed, catalog }).then(r => r.state);
}
```

### 4.3 Reflection & scratchpad lifecycle is subtle (Medium)

`runner/dispatcher.ts:346` `shouldIncludeYesterday` and `runner/reflection.ts` control whether `yesterday` is exposed. The reflection window is entered via `dispatcher.ts:650` `entersReflection` and suppressed during `advanceSleepDays:753`. A bug here would silently change the observation without changing the hash. Add a nightly-harness parity case: same seed, `sleep=0` vs `sleep=3` must produce identical hashes after wake, with only `transcript` differing — already covered by `calibration-bands-late.ts` partially, but not by the harness assertion.

**Recommendation:** Add a dedicated `validity/retention.ts` or extend `validity/nightly-harness.ts` with a sleep-parity run pair — do not change dispatcher logic without a pinned golden.

---

## 5. Catalog / Config / Reproducibility

* `season/orchestration.ts:813` `ResultProvenance` builds from `canonicalHash(runConfig ?? {})`, `catalog.hash`, `SCORING_POLICY_HASH`, `ENGINE_VERSION`. This is sound.
* Gap: `catalog/loader.ts:144` parallel `Promise.all` load order is not sorted before hashing; if any catalog file listing is directory-order dependent, `catalog.hash` non-determinism would break across OSes. Verify by sorting the `Promise.all` input keys before canonicalization (currently appears sorted, but not asserted).
* Gap: `engine/systems.ts:67` `catalogSystemOptions` is the single chokepoint for realism wiring — good. But `season/orchestration.ts:933` re-derives `runConfig` for provenance; any drift between `applyRunConfigToState` and `buildAttemptProvenance` is a comparability break. Add a `provenanceMatchesRunConfig` check in `validity/gates.ts`.

---

## 6. Concrete Wiring Plan (do not delete — wire)

| Detached path | Current status | Wire into |
|---------------|----------------|-----------|
| `benchNightClose` | Manual bench only | `validity/performance.ts:277` sampled + `scripts/bench/tick-bench.ts` |
| `nightCloseShardedInline` parity | `workers=1` only | `validity/nightly-harness.ts` sync vs sharded `hash` assertion |
| `globalRollupCache` grid-tick bump | Scheduler only | `engine/spatial/grid-tick.ts:519` dirty-chunk write path |
| Detection sweep / calibration coverage | Validity-only | `season/orchestration.ts:888` `warnings` + `AttemptManifest.conduct` funnel |
| `ScriptedProvider` CLI smoke | Tests only | `src/farmbench/cli/commands/smoke.ts` already uses it; expose `--script` |

---

## 7. Priority Order for Benchmark ROI

1. **Fix semaphore** (`season/orchestration.ts:445`) — eliminates flake under `signal` abort.
2. **Decontaminate measurement** (`validity/performance.ts:78` + store lifecycle) — makes p95 trustworthy.
3. **Cross-link manifest↔archive hashes** (`season/manifests.ts` + `persistence/archive.ts`) — makes tamper-evidence end-to-end.
4. **Stratify provider-turn retention** (`persistence/run-store.ts:798`) — preserves audit value without unbounded growth.
5. **Wire grid sharded parity** (`pool.ts:59` vs `io.ts:178`) — gives a real parallelism signal.
6. **Harness-failure snapshot recovery** (`season/orchestration.ts:604`) — prevents phantom zero-progress scores.

---

# v5.1 Addendum — Validity, Honesty, and Long-Horizon Fidelity

## 8. Long-horizon runs get slower and more expensive by design — High

The benchmark's selling point is long horizons, but hot state grows monotonically (`ledger.postings`, `events`, `notices`; see `code_smells.md:11`). Consequences:

* Per-tick state hashing (`engine/facade.ts#stateHash`) re-serializes the growing arrays; `canonicalStringifyCached` reuses per-object strings but the new array itself is O(n).
* Nightly invariant checks walk all postings (`engine/ledger.ts#assertLedgerBalanced` via `state/invariants.ts`).
* Snapshot JSON and archive sizes grow, so `phase_commit` and archive verification cost rises over the run.

This is not just a performance issue: if late phases are systematically slower, wall-clock budgets and per-attempt timeouts measure *run position*, not model behavior. A 3-year attempt is penalized relative to a 1-year attempt for reasons unrelated to strategy.

**Recommendation:** adopt a versioned state-retention policy and make the benchmark's cost model explicit.

```ts
// Proposed: hot window + archived digest, both hashed
interface LedgerState {
  readonly accounts: readonly LedgerAccount[];
  readonly recentPostings: readonly LedgerPosting[]; // bounded, e.g. 512
  readonly archivedPostingsDigest: string;          // chained digest of pruned history
  readonly archivedPostingCount: number;
}
```

Migration is a comparability break, so gate it behind a new ruleset version and publish the policy hash in provenance. Reports should show tick-index vs per-tick latency to expose growth even before compaction lands.

## 9. Validity evidence is self-attested, not independently proven — High

`validity/gates.ts#evaluateValidityGates` is well-structured, but every gate consumes evidence supplied by the caller. Fairness (`:228`) compares each model to `models[0]` and requires only a non-empty committed seed hash; it cannot detect a harness that supplies matching-but-wrong hashes. Archives gate checks flags (`checksumValid`, `requiredRecordsPresent`, `reportMatchesSavedScore`) rather than recomputing them here.

**Recommendation:** bind evidence to independently recomputable roots and verify inside the gate.

* Require `committedSeedSetHash` to equal a hash over the published seed manifest, not merely be non-empty.
* For archives, recompute `archive.rootHash` and the saved score hash in the gate (or accept a verifier function) instead of trusting booleans.
* Record the verifier build hash in evidence so a different verifier cannot silently pass.

```ts
// BEFORE — gates.ts
const pass = evidence.committedSeedSetHash.length > 0 && models.length > 0 && mismatches.length === 0;

// AFTER — verify the commitment against the published manifest
const expected = canonicalHash(seedManifest.seeds);
const pass =
  seedManifest.verified &&
  evidence.committedSeedSetHash === expected &&
  models.length > 0 &&
  mismatches.length === 0;
```

## 10. Failure taxonomy collapses context overflow into harness error — Medium

`season/orchestration.ts#seasonFailureClass` maps both `harness_error` and `context_overflow` to `'harness_error'` (`:250`–`:251`). Context overflow is often a model/config property (prompt too large for the window), not a harness bug. Collapsing them hides a class of model failures and makes model comparison less informative.

**Recommendation:** keep `context_overflow` as its own failure class or a sub-code, exclude it from ranking, and report it separately. Preserve the same-seed replacement rule only for true harness faults.

## 11. No per-attempt wall-clock or cost ceiling in the season loop — Medium

`providers/session.ts` bounds individual calls, and `validity/performance.ts` has budgets, but `season/orchestration.ts` has no per-attempt deadline or token/cost ceiling. A slow or looping provider can occupy a slot for a very long time (bounded only by the provider timeout × rounds × phases), and `signal` is the only external stop.

**Recommendation:** add attempt-level limits (`maxAttemptWallClockMs`, `maxAttemptTokens`) recorded in the manifest, with a distinct `attempt_timeout` outcome. Default them generously; the point is attribution, not throttling.

## 12. Latency aggregation is a sum, not a distribution — Medium

`season/orchestration.ts` accumulates `latencyMs += entry.latencyMs` and reports a sum; `runner/results.ts` and `reports.ts` aggregate sums and medians of NAV. A model that makes many fast calls and one slow call is indistinguishable from one with uniformly slow calls.

**Recommendation:** record per-attempt latency percentiles (p50/p95/max) and request counts in the manifest; keep the sum for cost reporting. This is cheap to compute from existing entries.

## 13. Provider-turn retention still biases analysis — Medium

The 5000-row tail cap (`persistence/run-store.ts:59`, `:798`) preserves the *end* of long runs, which is useful for failures but discards early strategy. For a long-horizon benchmark, the early game often determines viability.

**Recommendation:** as noted in §3.1, use stratified retention (head + tail + sampled middle) and record which turns were retained so analyses do not treat a biased sample as complete.

## 14. Measurement profile metadata is incomplete — Low/Medium

`validity/performance.ts` records platform, architecture, Bun/Node version, warmups, and samples, but not CPU model, load average, GC settings, or storage type. `heapDeltaBytes` is a single latest `heapUsed` minus a before-sample, not a peak, so it can be negative or misleading.

**Recommendation:** add `cpuModel`, `loadAvg`, `gcObserved`, and `heapPeakBytes` (sample after each iteration, keep max) to `PerformanceProfile`. Keep schema additive.

## 15. Negative controls are not consistently attached to reports — Medium

Rankability excludes failures and `validity/baselines.ts` provides operator/heuristic baselines, but `buildSeasonReport` does not require a negative control (e.g., a do-nothing or scripted baseline) to be present before publishing.

**Recommendation:** add a report field plus a publication gate condition: at least one baseline must be within its expected band and strictly below the best model median. This makes "the model added value" an explicit claim.

## 16. Updated benchmark priority order

1. Bound hot state and publish the retention policy (§8).
2. Independently verify evidence roots (§9).
3. Fix semaphore and add attempt-level limits (§11; see §4.1).
4. Decontaminate performance measurement and report distributions (§12, §14).
5. Stratify retention and record sampling (§13).
6. Separate context-overflow from harness faults (§10).
7. Require a negative control in reports (§15).
