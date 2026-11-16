# Executive Summary — Farmer-Bench `src` Audit v5

**Scope:** Entire `src/farmbench` tree (453 TS files, ~162k LOC), engine + runner + providers + season + persistence + validity + tools + catalog. Markdown plans/docs were intentionally *not* read to avoid anchoring on prior analyses; conclusions below derive purely from code inspection and local execution.

**Overall health:** The codebase is unusually disciplined for a benchmark harness of this size — strict TS (`exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`), deterministic RNG, canonical hashing, append-only persistence with hash chaining, and strong comparability invariants (`tick.ts:95`, `systems.ts:104`, `facade.ts:248`). The core simulation contract is sound.

**Where it hurts:** The cost of that discipline is concentrated in a handful of god-modules and hidden global state that will dominate maintenance cost, skew benchmark measurements, and make performance work non-composable. The *same* five themes recur across all detailed files.

---

## Cross-Cutting Findings (Severity = portfolio impact)

| # | Theme | Severity | Files | One-line |
|---|-------|----------|-------|----------|
| 1 | **God modules >1k LOC** | **High** | `persistence/run-store.ts:1` (1547), `runner/dispatcher.ts:1` (1454), `providers/session.ts:1` (1442), `season/orchestration.ts:1` (1348), `runner/results.ts:1` (1511) | Single-responsibility is structurally violated; change radius = whole file |
| 2 | **Hidden global mutable singletons** | **High** | `engine/spatial/parallel/rollup-cache.ts:159` (`globalRollupCache`), `engine/facade.ts:31` (`SYSTEM_SET_CACHE`), `engine/state` `WeakMap` caches | Breaks test isolation, pollutes benchmark timing, invisible to callers |
| 3 | **Benchmark measurement contamination** | **High** | `validity/performance.ts:78`, `providers/session.ts:250`, `engine/spatial/io.ts:183`, `season/orchestration.ts:440` | Budgets, CPU/heap sampling, and wall-clock not isolated from JIT/GC/persistence |
| 4 | **Ad-hoc concurrency primitive** | **High** | `season/orchestration.ts:445` manual `providerWaiters` map | Re-implements semaphore incorrectly (lost wakeups under abort); should be a tested primitive |
| 5 | **Unbounded/invisible resource growth** | **Medium** | `runner/dispatcher.ts:203` transcript/maps, `engine/spatial/parallel/rollup-cache.ts:42` entries `Map`, `engine/rng.ts:108` prefix cache | No back-pressure on per-session collections; 5000 provider-turn cap is only guard |
| 6 | **Pervasive stringly-typed seams** | **Medium** | `tools/registry.ts:68` `orderedTools`, `engine/state/types.ts`, `runner/dispatcher.ts:147` `sessionPhase` | Phase/domain/tool names are `string` in many seams; typo = runtime `RangeError` not type error |
| 7 | **Error taxonomy split + silent best-effort swallowing** | **Medium** | `core/errors.ts:1`, `providers/session.ts:732`, `season/orchestration.ts:1207` | `TypeError`/`RangeError` vs `FarmBenchError`/`HarnessError` vs `ProviderError` interoperate ad-hoc; telemetry swallows are counted but not surfaced |
| 8 | **Boilerplate interface explosion** | **Low** | ~200 files | Every file adds `Structured X exchanged between Y callers`; noise drowns real contract |

**Detached / under-wired functionality (do not delete — wire it):**

* `engine/spatial/parallel/pool.ts:59` `nightCloseShardedInline` is a real inline-sharded path but only exercised via `workers=1`; no caller benchmarks sharded vs sync parity under load. Wire into `validity/performance.ts:272` as a sampled comparison.
* `engine/spatial/io.ts:178` `benchNightClose` performs real arithmetic but is not invoked by any production nightly path — it lives only as a manual bench helper. Wire into `validity/performance.ts:277` / `scripts/bench/tick-bench.ts` behind a sampling flag.
* `engine/spatial/parallel/rollup-cache.ts:166` `notifyZoneCommits` is only called from `scheduler/index.ts:374`; `engine/spatial/grid-tick.ts:519` reads `globalRollupCache` but never bumps it on grid-tick writes. Wire grid-tick dirty-chunk writes to the same notification.
* `runner/detection-sweep.ts` and `validity/calibration*` expose sweep/coverage helpers that `season/orchestration.ts` never aggregates into `AttemptManifest.warnings` beyond `FallbackWarning`. Wire sweep evidence into `orchestration.ts:888` `withFallbackWarnings` funnel.
* `providers/scripted.ts` / `providers/mock.ts` are used only in tests/bench; the CLI `play.ts:291` pathway could expose them as `--provider scripted --script path` for local validity smoke without adding new code.

---

## Prioritized Refactor Roadmap (ROI order)

### Phase 0 — No-risk, high-signal (1–2 days)

1. **Extract semaphore** from `season/orchestration.ts:445` → `src/farmbench/runner/semaphore.ts` with `acquire(provider)` + `release` + abort handling + property tests. Keeps behavior, deletes 35 lines of manual waiter code.
2. **Bound global caches** — add `MAX_ENTRIES` + LRU or periodic `clear()` to `engine/spatial/parallel/rollup-cache.ts:42` and `engine/facade.ts:31`; gate behind env flag so benchmarks can run with `cache=off` for isolation.
3. **Surface telemetry/observer errors** — `providers/session.ts:732` already collects `telemetryErrors`/`observerErrors`; thread them through `ProviderDayResult` → `AttemptManifest.telemetryErrors` instead of only counting, and display in `season/reports.ts`.

### Phase 1 — De-risk measurement (1 week)

4. **Decontaminate `validity/performance.ts`:** isolate `measureProfile` from persistence side-effects (use ` :memory:` store or unlink `temp` per sample consistently), add `gc()` hint when available, record `performance.now()` vs `process.hrtime.bigint()` monotonic invariant, and add `benchNightClose` vs `nightCloseShardedInline` parity check.
5. **Split `runner/dispatcher.ts`:** extract `session.ts` (create/charge/telemetry), `phase-advance.ts` (advanceSleepDays/commitSessionPhase), `tool-invoke.ts` (invokeToolCore) — each <400 LOC, with re-export barrel so callers are unchanged.
6. **Split `persistence/run-store.ts`:** extract `migrations.ts`, `snapshots.ts` (write/read/prune), `transcript.ts`, `provider-turns.ts`. Keep `openRunStore` as façade; no caller change.

### Phase 2 — Structural (2–3 weeks)

7. **Replace global rollup cache with injected instance:** `ToolSession` already carries `gridWorld.rollupCache`; pass it explicitly to scheduler/observation instead of `globalRollupCache`. Keep global as deprecated fallback with warning (via `core/fallback-warnings.ts:1`).
8. **Narrow stringly-typed seams:** introduce `Phase`, `Domain`, `ToolName` branded types at the `tools/registry.ts:68` boundary and thread through `runner/dispatcher.ts:147` and `providers/session.ts:240`. Biome + tsc then catch typos.
9. **Introduce prepared-statement cache in `run-store.ts`:** prepare once per `Database` handle (or use `db.prepare` cache map) instead of `prepare`/`finalize` per call — measurable 10–30% win on `phase_commit` p95.

### Phase 3 — Leverage (ongoing)

10. **Formalize detached benchmarks** (sharded vs sync, benchNightClose sampling) as nightly-harness cases in `validity/nightly-harness.ts` and `validity/performance.ts:277` with deterministic seed and published tolerance.
11. **Reduce interface boilerplate** via shared `Result<T,E>` + `ToolEnvelope` helpers; keep the audit trail (do not delete comments) but stop adding per-file `Structured X exchanged between Y callers` wrappers for trivial types.

**What not to do:** Do not delete “unused” helpers — most are integration gaps, not dead code. Do not add CI workflows (per instructions). Do not strip comments.

---

## How to use this folder

* `code_smells.md` — debt inventory with SOLID/DRY/KISS mapping and before/after snippets (plus v5.1 addendum).
* `benchmark_improvements.md` — farming-benchmark critique, validity honesty, and wiring plan (plus v5.1 addendum).
* `best_practices.md` — idioms, modularization, gates, typing, portability (plus v5.1 addendum).
* `performance_concurrency.md` — hot-path, allocation, and parallelism analysis (plus v5.1 addendum).
* `error_handling.md` — taxonomy, trust boundaries, and silent-failure review (plus v5.1 addendum).
* `constructive_critique.md` — eleven critiques with principle, evidence, and path forward.
* `grading.md` — 24-topic rubric, overall grade, and the criteria for an A+.
* `change_proposals.md` — CP-01…CP-20 with effort, risk, acceptance, and before/after.
* `deep_dive_state_lifecycle.md` — growth math, retention design, hash-chain guarantees.
* `deep_dive_scheduler_tools.md` — scheduler complexity, coverage, tool dispatch, registry scale.
* `deep_dive_evidence_measurement.md` — provenance matrix, validity verification, measurement protocol.
* `implementation_status.md` — what was implemented, deferred, and verified in this pass.

Each file tags every finding **High / Medium / Low** and gives at least one concrete before → after sketch that preserves behavior and comments.

---

# v5.1 Re-Audit — Post-`lat.md`

> This pass used the new `lat.md` knowledge graph to orient quickly, then re-read the source to verify every claim. It adds new findings, a constructive critique, a graded rubric, and concrete change proposals.

## What changed in this pass

The first audit concentrated on the outer benchmark loop. This pass covered the interior seams that the lat graph made discoverable: scheduler and coverage, state seams and invariants, Night finance internals, runner plumbing, tool handlers, catalog loaders, provenance, and persistence formats.

**New high-impact findings**

| # | Finding | Severity | Where |
|---|---------|----------|-------|
| 1 | Append-only state logs grow unbounded and copy on every append | **High** | `engine/ledger.ts:179`, `engine/events.ts:209`, notice appends |
| 2 | Giant action-dispatch functions (up to 1,150 lines) | **High** | `tools/livestock/registry-livestock.ts:56` and siblings |
| 3 | The repo's own 1,500-line gate is currently violated | **High** | `persistence/run-store.ts` (1546), `runner/results.ts` (1510) |
| 4 | Every mutating tool call hashes full state and recomputes NAV; batch intermediates discard it | **High** | `runner/dispatcher.ts:783`/`:804`/`:1399` |
| 5 | Validity evidence is self-attested, not independently verified | **High** | `validity/gates.ts#evaluateValidityGates` |
| 6 | Persisted reads verify hashes but not domain invariants | **Medium** | `persistence/run-store.ts:1332` |
| 7 | Sequence IDs documented as content-addressed | **Medium** | `engine/ledger.ts:171`, `persistence/run-store.ts:101` |
| 8 | Batch rollback issues three DB queries per round | **Medium** | `runner/session-snapshot.ts:95` |
| 9 | Observation cache almost never hits across rounds | **Medium** | `providers/session.ts:275` |
| 10 | Catalog bundle has no warm/memoized path | **Medium** | `catalog/loader.ts:111` |

## Revised top ROI order

1. **Bound hot state, batch appends, and publish a retention policy** — fixes long-horizon scaling and hash/snapshot growth in one change.
2. **Split the two files that break the size gate and the three giant action functions** — restores the trustworthiness of `check` and lowers review risk.
3. **Make envelopes lazy/lightweight and split state hash from NAV** — removes per-call work that dominates dispatch and skews timing.
4. **Fix the semaphore and add attempt-level limits** — removes concurrency flake and enables fair timeout attribution.
5. **Independently verify validity evidence and cross-link manifest↔archive roots** — makes publication claims defensible.
6. **Decontaminate performance measurement and report distributions over tick index** — surfaces long-run drift instead of hiding it.
7. **Unify persistence/tool error taxonomy and add opt-in invariant verification** — turns silent data issues into classified failures.
8. **Wire detached benchmarks and include security/methodology/API checks in the release gate** — no deletion, no CI, just a complete local gate.

## New documents in this folder

* `constructive_critique.md` — ten constructive critiques with evidence and the principle behind each.
* `grading.md` — a graded rubric across 20 topics, with per-topic rationale and what raises the grade.
* `change_proposals.md` — CP-01…CP-18 with scope, effort, risk, acceptance criteria, and before/after sketches.
* `deep_dive_state_lifecycle.md` — state growth math, retention design, hashing and invariants.
* `deep_dive_scheduler_tools.md` — scheduler complexity, coverage, action dispatch, tool schemas.
* `deep_dive_evidence_measurement.md` — validity chain, archive sealing, measurement statistics.

## Bottom line

The engineering core is stronger than the first audit could see: invariants, canonical hashing, provenance, and the lat documentation are genuinely good. The remaining weaknesses are concentrated and fixable. The fastest path from the current state to an "A" profile is: **bounded state + truthful measurements + independently verified evidence + restored gates**, in that order.
