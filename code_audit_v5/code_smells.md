# Code Smells & Technical Debt

> All locations use `path:line` form. Severity scale: **High** = blocks change / hides bug, **Medium** = frequent friction, **Low** = hygiene.

---

## 1. God Modules (>1k LOC) — SRP / KISS violation

**Severity: High**

| Module | LOC | Responsibilities mixed |
|--------|-----|------------------------|
| `persistence/run-store.ts:1` | 1547 | schema migrations, watermark tracking, snapshot CRUD, ledger/event persistence, day-log, inference requests, provider turns, pruning, archive interop |
| `runner/dispatcher.ts:1` | 1454 | session creation, phase advancement, sleep, bankruptcy gating, validation, idempotency, failure locking, persistence commit, transcript recording, snapshot caching |
| `providers/session.ts:1` | 1442 | prompt assembly, trimming cascade, observation caching, provider invocation + retry + abort, transcript building, telemetry batching, parity comparison |
| `season/orchestration.ts:1` | 1348 | concurrency control, catalog loading, preflight, resume, progress journal, per-attempt execution, manifest sealing, median aggregation |
| `runner/results.ts:1` | 1511 | scoring helpers, median, provenance, cost reporting (assumed) |

**Smell:** A change to persistence watermark logic touches the same file as provider-turn retention; a change to prompt trimming touches the same file as provider retry. Review is non-local, merge conflicts are frequent, and file-size lints are either suppressed or large.

**Recommendation (preserve behavior, no deletion):** Extract by *seam* not by size, keeping a re-export barrel so callers are unchanged.

```ts
// BEFORE — persistence/run-store.ts:958  migrate() + writeSnapshotImpl + persistLedgerAndEvents + ...
// AFTER — keep openRunStore as façade, delegate:

// persistence/migrations.ts
export function migrate(db: Database): void { /* moved verbatim */ }

// persistence/snapshots.ts
export function writeSnapshotImpl(db: Database, runId: string, state: FarmState, snaps?: readonly GridSnapshotRecord[]) {}
export function pruneSnapshots(db: Database, runId: string, retention: number) {}

// persistence/run-store.ts  (now ~250 LOC)
import { migrate } from './migrations.ts';
import { writeSnapshotImpl, pruneSnapshots } from './snapshots.ts';
export function openRunStore(path: string, options: RunStoreOptions = {}) { /* same signature, delegates */ }
```

Do the same for `runner/dispatcher.ts:381` → `runner/session.ts` + `runner/phase-advance.ts` + `runner/tool-invoke.ts` and for `providers/session.ts:684` → `providers/prompt.ts` + `providers/provider-loop.ts` + `providers/telemetry-batch.ts`. Do not delete comments; move them with the code.

---

## 2. Hidden Global Mutable Singletons — Tight coupling / Test pollution

**Severity: High**

* `engine/spatial/parallel/rollup-cache.ts:159` — `export const globalRollupCache: RollupCache = createRollupCache()` is imported by `engine/spatial/grid-tick.ts:89`, `engine/scheduler/index.ts:32`, and `runner/dispatcher.ts:35`. Tests that mutate it leak state across cases; benchmarks cannot run with/without cache isolation.
* `engine/facade.ts:31` — `const SYSTEM_SET_CACHE = new Map<string, readonly TickSystem[]>()` + `SNAPSHOT_CACHE = new WeakMap<FarmState, RunSnapshot>()` is module-global, never reset, capped via `clear()` at 16 entries arbitrarily.
* `providers/session.ts:275` — `const OBSERVATION_BODY_CACHE = new WeakMap<object, Map<string,string>>()` is global and keyed by state identity but with a string-joined version key (`observationCacheKey` at `providers/session.ts:387`) that silently collides on truncation.

**Violation:** DIP/ISP — callers depend on an implicit ambient cache instead of an explicit dependency. The `ToolSession` already carries `gridWorld.rollupCache`; the global is a second truth.

**Recommendation:**

```ts
// BEFORE — engine/spatial/grid-tick.ts:519
input.world?.rollupCache ?? globalRollupCache

// AFTER — inject, keep fallback with deprecation warning (preserve behavior)
import { globalRollupCache as fallbackCache } from './parallel/rollup-cache.ts';
import { warnFallback } from '../core/fallback-warnings.ts';

export function resolveRollupCache(world?: GridWorld): RollupCache {
  if (world?.rollupCache) return world.rollupCache;
  warnFallback('globalRollupCache fallback used — pass GridWorld explicitly');
  return fallbackCache;
}
```

Add `resetForTests()` helpers guarded by `process.env.NODE_ENV === 'test'` or expose `createRollupCache()` and require callers to pass it — do not remove the export, deprecate it.

---

## 3. Shotgun Surgery — Finance split without a coordinator

**Severity: Medium**

`engine/finance/` contains 9 night modules (`compliance-night.ts`, `household-night.ts`, `insurance-night.ts`, `lending-night.ts`, etc.) plus `finance-system.ts`, `finance-upkeep.ts`, `finance.ts`. Each module exports a `night*()` function with its own `NightContext` shape (`engine/finance/night-context.ts:1`). A cross-cutting change (e.g., adding `accruedInterest`) touches 6 files and `scoring.ts:536`.

**Recommendation:** Keep the split (it is well-motivated) but add a single `finance/night-coordinator.ts` that defines the `NightPipeline = readonly NightStep[]` order and threads a single `NightContext` through it, so `tick.ts:14` and `finance-system.ts:1` have one ordering source.

```ts
// finance/night-coordinator.ts
export const NIGHT_STEPS = [
  { name: 'compliance', run: runComplianceNight },
  { name: 'lending', run: runLendingNight },
  { name: 'payroll', run: runPayrollNight },
  // ... single ordering table; tick.ts and facade both derive from it
] as const satisfies readonly NightStep[];
```

---

## 4. Duplicated Logic — DRY

**Severity: Medium**

* **Canonical hashing & serialization:** `core/canonical.ts` is canonical, but `persistence/run-store.ts:1139` (`canonicalStringifyCached` + `sha256HexUtf8`), `engine/scoring.ts:289` (`canonicalHash`), and `season/orchestration.ts:835` repeat the “hash the canonical form” pattern with subtle differences (cached vs uncached, `state` vs `score`). Extract `hashState(state)` + `hashScore(score)` helpers in `core/canonical.ts`.
* **NAV breakdown reconciliation:** `engine/scoring.ts:411` `reconcileNavBreakdown` vs `engine/scoring.ts:376` `navAssetTotalCents` — the “assets minus liabilities” identity is asserted in two places with duplicated summation.
* **Pending/terminal status derivation:** `persistence/run-store.ts:564` `status = score.outcome === 'completed' || 'bankrupt' ? 'completed' : 'failed'` mirrors `runner/results.ts` and `season/orchestration.ts:693` `completeSeasonAttempt`/`failSeasonAttempt`. Centralize `outcomeToStatus(outcome)`.
* **Retry-after parsing:** `providers/types.ts:103` `readRetryAfterMs` duplicates logic that also lives in `providers/transport.ts` (timeout handling). Share one parser.

**Before → After (example):**

```ts
// BEFORE — scoring.ts:289 + run-store.ts:1139 (two spellings)
export const SCORING_POLICY_HASH = canonicalHash({ version, forcedHaircuts, holdingHaircuts, outcomeBasis });
const stateHash = sha256HexUtf8(canonicalStringifyCached(state));

// AFTER — core/canonical.ts
export function hashState(state: FarmState): string {
  const json = canonicalStringifyCached(state);
  return sha256HexUtf8(json);
}
export function hashPolicy(policy: unknown): string { return canonicalHash(policy); }
```

---

## 5. Bloated Interfaces & Comment Noise — KISS

**Severity: Medium (Low in isolation, High at scale)**

Nearly every file declares `/** Structured X exchanged between Y callers. */ export interface X { readonly ... }` even for 2-field bags (`engine/spatial/parallel/pool.ts:23` `NightCloseInput`, `runner/phase-controller.ts` sleep types). At ~200 such interfaces, the signal-to-noise ratio of the type system drops; readers skip docs that are identical.

**Recommendation:** Keep the docs (do not strip comments per instructions) but stop minting new `Structured ... exchanged` wrappers for trivial data. Use inline `type` aliases and only document the *invariant*, not the boilerplate.

```ts
// BEFORE
/** Structured night close input exchanged between pool callers. */
export interface NightCloseInput { readonly rasters: readonly Float32Array[]; ... }

// AFTER — keep the useful invariant, drop the boilerplate prefix
/** Inputs for NightClose sharding — rasters and herd are NOT copied; caller retains ownership. */
export interface NightCloseInput { readonly rasters: readonly Float32Array[]; ... }
```

---

## 6. Feature Envy / Misplaced Responsibility

**Severity: Medium**

* `engine/scoring.ts:681` `bankruptcyReason` reads `state.finance.*` — finance state knowledge duplicated between `engine/finance-system.ts` and `engine/scoring.ts`. Move to `engine/finance.ts` and re-export from scoring for compat.
* `engine/observe.ts:614` `previousDayResult` recomputes ledger/event filtering that `engine/financial-report.ts` already does (`buildFinancialReport`). Delegate instead of re-filtering.
* `providers/session.ts:341` `buildDayPrompt` calls `buildObservation` then immediately `applyObservability` then `displayAreaFields` — observation concerns leak into provider session. Move the pipeline to `engine/observe.ts` as `buildPromptObservation()`.

---

## 7. Naming Inconsistencies

**Severity: Low**

* `engine/fertilizer.ts` vs `fertilise_field` tool name; `catalog/labour.ts` vs `engine/labor.ts` vs `engine/labour-management.ts`; `engine/tick.ts:14` `CANONICAL_SYSTEM_ORDER` vs `engine/systems.ts:104` `standardSystemNames` (two spellings of the same ordering).
* `tool-codes.ts` vs `ERROR_CODES` vs `ProviderErrorCode` — three error vocabularies with overlapping strings (`LIMIT_REACHED`, `RATE_LIMIT`). No type-level link between `FarmBenchError.code` and `ToolStatus`.

**Recommendation:** Add a `tools/tool-aliases.ts` canonical map and a `catalog/naming.ts` lint (or `scripts/check-naming.ts`) that fails when American/British spellings diverge, rather than renaming everything at once.

---

## 8. Dead-ish Code That Is Actually an Integration Gap (do not delete)

**Severity: Medium — treat as wiring task, not deletion**

| “Uninvoked” export | Where it lives | What to wire |
|--------------------|---------------|--------------|
| `benchNightClose` | `engine/spatial/io.ts:178` | Wire into `validity/performance.ts:277` as sampled bench, gated by `BENCH_SPATIAL=1` |
| `nightCloseShardedInline` | `engine/spatial/parallel/pool.ts:59` | Wire into nightly-harness parity check: `sync === sharded === threaded` on same seed |
| `globalRollupCache` consumers | `engine/spatial/grid-tick.ts:89` | Wire `grid-tick` dirty writes → `notifyZoneCommits` |
| `ScoreBreakdown.terminalBases` | `engine/scoring.ts:305` | `season/orchestration.ts:1250` already uses it for medians, but `runner/results.ts:1` leaderboard path may not — thread `forced` consistently |

**Do not delete these exports.** Add a callsite or a sampled validity case instead.

---

## 9. SOLID 1-line Mapping

| Principle | Status | Worst offender |
|-----------|--------|----------------|
| **S**ingle responsibility | ❌ Violated | `run-store.ts:1`, `dispatcher.ts:1`, `providers/session.ts:1` |
| **O**pen/closed | ⚠️ Partial | `engine/systems.ts:124` requires editing to add a system; tick order is open via `TickSystem[]` but `systems.ts:104` conditionals are closed |
| **L**iskov | ✅ OK | No inheritance hierarchy to violate |
| **I**nterface segregation | ❌ Violated | `RunStore:62` is a 25-method interface; every caller depends on methods it never uses |
| **D**ependency inversion | ❌ Violated | Global caches, direct `Database` coupling in `run-store.ts:61`, hardcoded `globalRollupCache` |

**Fix for ISP/DIP:** Split `RunStore` into `RunStoreReader:177` (already exists) + `RunStoreWriter` + `RunStoreMigrator`, and inject `Database` via a `StoreFactory` so tests can pass `:memory:` without touching SQL.

---

## 10. Immediate Checklist (copy-paste)

- [ ] Split `run-store.ts`, `dispatcher.ts`, `providers/session.ts` by seam with barrel re-exports (no caller change).
- [ ] Deprecate `globalRollupCache` exports with `fallback-warnings.ts` and inject `GridWorld.rollupCache` explicitly.
- [ ] Deduplicate `canonicalHash`/`hashState` and `outcomeToStatus`.
- [ ] Add `finance/night-coordinator.ts` single ordering table.
- [ ] Wire the four detached exports above instead of deleting them.
- [ ] Add naming lint; unify `labour`/`labor` via alias map.

---

# v5.1 Addendum — Deeper Structural Findings

> New findings from a second pass that used the `lat.md` graph for orientation and then verified every claim against source. Existing findings are unchanged; this section adds issues the first pass did not reach.

## 11. Append-only state logs grow without bound — KISS / resource violation

**Severity: High**

Core state arrays (`ledger.postings`, `events`, `notices`) are never compacted or capped, and every append copies the whole array.

* `engine/ledger.ts:171` builds IDs from `postings.length + 1`; `engine/ledger.ts:179` returns `postings: [...ledger.postings, posting]`.
* `engine/events.ts:209` appends with `[...state.events, ...triggered]`.
* `engine/agronomy.ts:952`, `engine/machinery-system.ts:686`, `engine/market-system.ts:280`, `engine/spatial/grid-tick.ts:810`, `engine/water-rights.ts:891` append notices the same way.
* No `MAX_*` constant or slice exists for these arrays (verified by search), unlike `PROVIDER_TURN_RETENTION` (`persistence/run-store.ts:59`) and `MAX_TRANSCRIPT_ENTRIES` (`runner/limits.ts:18`).

**Why it matters:** this is a *long-horizon* benchmark. Copy-on-append is O(n) per posting/event/notice and the state hash re-serializes the growing array, so per-tick cost and snapshot size increase over the run. That biases late phases and makes multi-year attempts progressively slower.

**Recommendation (preserve audit history):** keep the full history in the run store (already append-only) and bound the hot in-memory window, plus batch appends per tick.

```ts
// BEFORE — engine/ledger.ts:179
return { accounts, postings: [...ledger.postings, posting] };

// AFTER — one copy per tick, not per posting, plus a hot-window policy
export function postLedgerBatch(
  ledger: LedgerState,
  postings: readonly NewPosting[],
): LedgerState {
  const appended = postings.map((p, i) => materializePosting(ledger, p, i));
  return { accounts, postings: [...ledger.postings, ...appended] };
}
// Retention lives in state policy, e.g. KEEP_RECENT_POSTINGS + archive digest;
// persisted rows remain complete for reports and replay.
```

Do not delete history from the store. Compaction is a state-window policy with an archived digest so comparability is explicit and versioned.

## 12. Giant action-dispatch functions — SRP violation at function scale

**Severity: High**

The function-length gate itself documents these exceptions (`scripts/check-function-length.ts:5`–`:20`):

| Function | Lines | File |
|----------|------:|------|
| `manageLivestock` | 1150 | `tools/livestock/registry-livestock.ts:56` |
| `manageLivestockHusbandry` | 1100 | `tools/livestock/registry-livestock-husbandry.ts:48` |
| `manageLivestockFollowups` | 950 | `tools/livestock/registry-livestock-followups.ts:47` |

These are action switches with dozens of branches, each with validation and side effects. They are the highest-risk merge points in the repo and the hardest files to review.

**Recommendation:** convert the switch into an action table; preserve every branch and its error codes.

```ts
// BEFORE
export function manageLivestock(state, args, ctx) {
  switch (action) {
    case 'feed': /* 80 lines */ break;
    case 'move': /* 120 lines */ break;
    /* ...30 more... */
  }
}

// AFTER — dispatch table, one small handler per action
const LIVESTOCK_ACTIONS: Readonly<Record<string, LivestockAction>> = {
  feed: feedLivestock,
  move: moveLivestock,
  // ...
};
export function manageLivestock(state, args, ctx) {
  const action = readAction(args);
  const handler = LIVESTOCK_ACTIONS[action];
  if (handler === undefined) return unknownAction(action);
  return handler(state, args, ctx);
}
```

Keep the existing `@lat`/audit comments with each extracted handler.

## 13. The repository's own size gate is currently red — process smell

**Severity: High (trust signal)**

`scripts/check-file-length.ts:13` sets `MAX_LINES = 1_500`, and `package.json:15` runs it inside `check`. Current sizes exceed it:

* `persistence/run-store.ts` — 1546 lines
* `runner/results.ts` — 1510 lines

Unless the gate is not actually run in this checkout, `bun run check` cannot pass. A gate that is red or bypassed stops being a signal, and reviewers learn to ignore it.

**Recommendation:** split the two files (see §1 and §14) rather than raising the cap. If an exception is unavoidable, add it explicitly to the script with an expiry comment so the ratchet stays honest.

## 14. Sequence IDs are described as content-addressed — documentation/robustness mismatch

**Severity: Medium**

`persistence/run-store.ts:101`–`:106` comments and `truncateRunAfterImpl` comments say ledger/event rows are “content-addressed”. They are not: postings get `POST-${postings.length+1}` (`engine/ledger.ts:171`) and events get deterministic time keys (`engine/events.ts:110`). Rollback safety relies on IDs never being reused with different content, and the payload-equality guard at `persistence/run-store.ts:1250` throws if that happens.

**Recommendation:** either make IDs truly content-addressed (`POST-${hash(payload)}`) or change the comments and add a test asserting ID monotonicity across truncate/redo. The current wording overstates the guarantee.

## 15. Persisted reads verify hashes but not domain invariants — SRP gap in the trust chain

**Severity: Medium**

`persistence/run-store.ts` reads (`readRun`, `readSnapshotStates`, `readOpeningState`) verify the stored hash and schema through `parseSnapshotRow` (`:1332`) and `parsePersistedState`, but never call `assertStateInvariants`. Only `engine/facade.ts#restoreRun` validates domain invariants. CLI replay/report paths read state without that check.

**Recommendation:** add an explicit verification mode, defaulting on for `verify-run` and opening-state reads, off for hot replay reads.

```ts
// persistence/run-store.ts
export interface RunStoreOptions {
  readonly verifyInvariants?: boolean; // default false for hot reads
}
// verify-run / replay-open use { verifyInvariants: true }
```

## 16. Cache layers are multiplied and implicit — DIP / hidden coupling

**Severity: Medium**

The system now has at least six caches with different lifetimes and keys: `SYSTEM_SET_CACHE` and `SNAPSHOT_CACHE` (`engine/facade.ts:30`–`:32`), `globalRollupCache` (`engine/spatial/parallel/rollup-cache.ts:159`), `OBSERVATION_BODY_CACHE` (`providers/session.ts:275`), `toolNameCache`/`snapshotCache` (`runner/dispatcher.ts:216`/`:223`), and `prefixCache` (`core/rng.ts:108`). Each has its own invalidation rule and only some are documented.

**Recommendation:** introduce one `SessionCaches` bag with explicit lifetimes (`tick`, `state`, `run`, `process`) and pass it to consumers. Keep globals only as deprecated fallbacks with warnings.

## 17. SOLID update after deeper review

| Principle | Status | Additional offender |
|-----------|--------|---------------------|
| **S** | ❌ | `runner/results.ts:1` mixes schemas, IO, sealing, and leaderboard; giant action functions §12 |
| **O** | ⚠️ | Adding a tool still needs edits in `tools/registry.ts` order, domain entry, fallback schema, and docs |
| **L** | ✅ | No inheritance hierarchy |
| **I** | ❌ | `RunStore` (`persistence/run-store.ts:62`) remains a 25-method surface; `ProviderTelemetryStore` is narrower but duplicated |
| **D** | ❌ | Ambient caches §16; `engine/scoring.ts` default pricers still import domain modules despite the `AssetPricers` seam |

## 18. Immediate checklist (v5.1 additions)

- [ ] Bound hot-state logs and batch ledger/event/notice appends (no store deletion).
- [ ] Replace giant livestock action switches with dispatch tables.
- [ ] Split `run-store.ts` and `results.ts` so the 1,500-line gate is green.
- [ ] Correct or implement content-addressed IDs.
- [ ] Add opt-in invariant verification on persisted reads.
- [ ] Consolidate caches into `SessionCaches` with explicit lifetimes.
