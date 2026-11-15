# FarmBench Source Audit — Executive Summary

Date: 2026-11-15  
Scope: `src/farmbench/**/*.ts` (source only; READMEs used for orientation, no plans, CHANGELOG, TODO files, or prior audits were read)  
Audit type: static architecture, correctness, benchmark-validity, performance, and robustness review
Path convention: source paths in the audit are relative to `src/farmbench/` unless they start with `src/` or reference a top-level script.

---

## 1. Audit method and evidence base

| Item | Result |
|---|---|
| TypeScript source files reviewed/inventoried | 450 under `src/` (161,245 lines) |
| Test files present | 312 (`79,430` lines, 714 `describe` blocks) |
| Catalog/data JSON files | 76 under `src/farmbench/catalog/data` |
| Type check (`node_modules/.bin/tsc --noEmit`) | Passed |
| Biome (`node_modules/.bin/biome check src`) | Passed |
| Runtime verification (`bun test`, golden tests) | Not executed: Bun is not installed in this environment |
| Largest source modules | `tools/registry/finance.ts` 1,496; `runner/dispatcher.ts` 1,490; `runner/results.ts` 1,403; `persistence/run-store.ts` 1,374; `providers/session.ts` 1,346; `tools/registry/observe.ts` 1,320 |

The review is therefore a static audit. All findings cite source locations; runtime-sensitive findings are marked with the test/experiment that should confirm them before a refactor is accepted.

### Severity definition

| Severity | Meaning |
|---|---|
| **High** | Can change scores/rankings, corrupt or lose run evidence, make replay/archive incomplete, or cause an OOM/hang in a normally configured benchmark run. |
| **Medium** | Degrades measurement quality or performance, affects a supported configuration (e.g. realism, long horizons), or hides operational failures. |
| **Low** | Maintainability, naming, duplication, documentation, or local efficiency issue with limited observable impact. |

---

## 2. Overall assessment

FarmBench has unusually strong foundations for a simulation benchmark:

- Deterministic, seed-addressed RNG with explicit domain streams (`core/rng.ts`).
- Canonical JSON and SHA-256 hashing used consistently for state, archives, manifests, and provenance (`core/canonical.ts`).
- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `erasableSyntaxOnly`) with an explicit no-`any` lint rule.
- Immutable-looking state transitions, an explicit tick system order, and architecture gates preventing engine imports of outer layers.
- A real error taxonomy (`FarmBenchError`, `ToolInputError`, `HarnessError`) and schema validation at catalog, tool, and persistence boundaries.
- Atomic writes, exclusive file creation, path-traversal checks, run locks, and archive checksum verification.

The main risks are not in the deterministic core. They concentrate at the benchmark boundary: how a run is scored, what evidence is retained, how long-horizon execution is bounded, how season attempts are recovered, and how much work is done per provider round.

The highest-impact issue is a scoring-integrity bug: persisted snapshots are pruned while `scoreRunAtStop` reads the *oldest remaining* snapshot as the opening state. In the season path (nightly snapshots, retention 730) this happens after roughly two simulated years; with the default per-phase snapshot cadence it can happen after about 183 days. The run then silently scores against a later opening state, directly changing NAV, profit, and rank.

The second cluster is measurement completeness. Per-run result cards omit usage/conduct/stewardship data, manifest-built leaderboards omit usage and provenance, provider turns do not retain raw response text or `finishReason`, and manifests do not carry the publication provenance that result cards do. The benchmark can therefore report a score without retaining enough evidence to explain it.

---

## 3. Priority findings

| Priority | ID | Finding | Severity | Primary evidence |
|---|---|---|---|---|
| 1 | **BI-01** | Snapshot retention can delete the opening state; scoring then uses the oldest retained snapshot as opening. A second, independent score is computed for result cards, so manifest and card can disagree. | High | `persistence/run-store.ts:479-483`, `:932-963`; `season/orchestration.ts:774-776` |
| 2 | **BI-02** | Multi-day `sleep` can advance far beyond the declared horizon. Attempt loops count iterations, not simulated days, and manifests/stewardship report the declared horizon. | High | `runner/dispatcher.ts:753-837`, `:1334-1357`; `season/orchestration.ts:825-846` |
| 3 | **BI-03** | Per-run result cards omit usage, conduct, stewardship, and the manifest provenance link; manifest-built leaderboards omit usage and provenance. Per-run cards are written by a separate path that passes `undefined` for all of them. | High | `season/reports.ts:69-95`; `persistence/run-manager.ts:242-254`; `runner/results.ts:851-873` |
| 4 | **BI-04** | Provider evidence is incomplete: raw response text, `finishReason`, actual model, and full tool arguments are not persisted. Malformed/truncated behavior cannot be reconstructed from the archive. | High | `providers/session.ts:79-113`, `:1144-1165`; `persistence/run-store.ts:714-743` |
| 5 | **PF-01 / EH-02** | `invokeBatch` clones the entire grid world (including 1 m rasters) every provider round. `structuredClone` also strips the `DirtyChunks` class prototype, so restoring a failed batch leaves grid entries with no methods. | High | `runner/session-snapshot.ts:34-60`; `runner/dispatcher.ts:1435`; `engine/spatial/grid.ts:193-261` |
| 6 | **IG-01** | Grid snapshot/restore functions are production-unwired; realism runs cannot persist or restore raster truth. The existing batch clone is a partial, broken substitute. | High (realism) | `engine/spatial/grid-tick.ts:877-934`; no non-test caller |
| 7 | **BI-05** | The leaderboard mixes terminal NAV bases: completed runs use holding marks, bankrupt runs use forced-liquidation marks. Those totals are ranked together without a basis field. | High | `engine/scoring.ts:312-347`; `runner/rankability.ts:8`; `runner/results.ts:934-1000` |
| 8 | **BI-06** | A season writes its manifest only after every attempt finishes. Abort/crash leaves finished attempts on disk but no complete manifest, and unstarted attempts are silently absent from the outcome list. | High | `season/orchestration.ts:413-518`, `:519-527` |
| 9 | **BI-07** | Harness-failure manifests replace the real provider with `provider: "harness"` and score a freshly created opening state rather than the failed attempt's actual opening state. | High | `season/orchestration.ts:217-258`, `:261-323` |
| 10 | **EH-01** | Context overflow is classified as a provider failure and is not retried or adaptively trimmed beyond a single notices/alerts/transcript trim. A harness-side prompt-budget error is recorded as model failure. | High | `providers/session.ts:793-839`; `providers/session.ts:420-451` |
| 11 | **PF-02** | Every observation rebuilds NAV through a full two-basis score and scans the whole ledger/posting history; both grow with run length. | High | `engine/observe.ts:415-432`, `:466-469`; `engine/scoring.ts:325-345` |
| 12 | **PF-03** | `CONTENT_REVISIONS` is a process-global, unbounded map of canonical content strings; `hasNonRoutinePosting` is O(all postings) on every tool call. | High | `runner/dispatcher.ts:374-429` |
| 13 | **BI-09** | Season preflight is implemented three times (CLI, orchestration, public `preflightProvider`) and duplicates network calls; failures abort the entire matrix. Provider listing has no timeout/abort signal. | High | `season/cli.ts:119-135`; `season/orchestration.ts:390-402`, `:543-606`; `providers/preflight.ts:50` |
| 14 | **CS-01** | Very large modules/functions are accepted by the gate: 800-line function default, 1,500-line file cap, and explicit exceptions up to 1,150 lines. | Medium | `scripts/check-function-length.ts`; `src/farmbench/runner/dispatcher.ts`; `src/farmbench/providers/session.ts` |
| 15 | **IG-02…IG-06** | Several implemented capabilities are only exercised by tests or public barrels: season closure/replacement, terminal settlement, rollup cache reads, direct-path sleep, and preflight. | Medium | See `integration_gaps.md` |

---

## 4. Executive summary

### What to fix first (maximum ROI)

**P0 — Protect the score (do first, before adding features).**

1. **Make the opening state immutable and unprunable.** Persist it once with the run (or pass it explicitly into scoring) and add a migration that fails closed when a legacy store no longer has its opening snapshot. Never score from `ORDER BY id ASC` after retention has run. Reconcile the manifest score and the result-card score against one persisted score object.
2. **Bound the horizon by simulated calendar time, not loop iterations.** Convert all attempt loops to absolute-day targets; clamp/sleep to the remaining horizon; record `simulatedDays`, `phasesCompleted`, and `endDayCalls`.
3. **Fix grid rollback and wire grid persistence.** Use `snapshotFieldGrid`/`restoreFieldGrid` (or a dedicated clone that reconstructs `DirtyChunks`) instead of raw `structuredClone`; persist/restore grid snapshots with phase snapshots.
4. **Stop mixing NAV bases in rankings.** Either rank completed and bankrupt runs on the same forced basis or publish separate holding/forced boards with an explicit basis field.

**P1 — Protect the evidence.**

5. Persist bounded, redacted response text, `finishReason`, actual model, prompt/response sizes, and full tool-call arguments (or canonical digests) in provider turns.
6. Propagate `usage`, `conduct`, `stewardship`, and provenance into per-run result cards and leaderboards; add a manifest provenance field.
7. Write season progress incrementally (atomic per-attempt records) and record aborted/unstarted attempts as interrupted evidence; wire the existing same-seed replacement and closure helpers.
8. Fix harness-failure evidence to retain the real provider/model and actual opening state.

**P2 — Make the benchmark efficient and explainable.**

9. Add a single preflight service with timeout/abort support and per-model caching; do not abort the whole matrix on one model preflight failure unless `--fail-fast` is requested.
10. Add provider-wide rate limiting, retry jitter, and shared backoff; do not rely on per-attempt retries with zero delay.
11. Cache observations/NAV per immutable state; replace unbounded revision maps with bounded/per-session trackers; stream archive hashing instead of reading every file into memory.
12. Split the largest modules along stable seams and de-duplicate provider parsing/type helpers. This is maintainability work, but it enables the correctness fixes above.

### What is already good

- The deterministic core is defensible: canonical hashing, explicit RNG domains, no wall-clock dependence in engine math, and exact system-set assertions.
- Validation is layered (catalog → tool boundary → dispatch result → persistence read → publication seal). The error taxonomy is better than most codebases of this size.
- Atomic-write and bundle-verification code is careful about partial files, path traversal, symlinks, and root hashes.
- The test suite is large and clearly values determinism, golden hashes, and contract tests.

### Recommended validation before accepting fixes

- Add a 3-year (or 1,095-day) score test with `snapshotRetention: 730`; assert the opening NAV equals the original opening state and that manifest/card scores are identical.
- Add a sleep test (`wakeInDays: 30`, requested horizon 365) that asserts exactly 365 simulated days and that `horizonDays` equals actual days.
- Add a realism batch-failure test: after a failed batch, perform a grid tick and assert no `TypeError` and identical pre/post hashes for an unchanged retry.
- Add a simulated crash/abort season test: abort after N attempts, restart, and assert every finished attempt is represented and unfinished attempts are marked interrupted rather than omitted.
- Add a provider transcript test asserting raw response preview, `finishReason`, and usage survive archive/import.

---

## 5. Document map

| File | Contents |
|---|---|
| [code_smells.md](./code_smells.md) | Anti-patterns, god modules, duplication, naming, SOLID/DRY/KISS analysis |
| [benchmark_improvements.md](./benchmark_improvements.md) | Scoring integrity, measurement accuracy, data collection, execution flow, resilience, statistics |
| [performance_concurrency.md](./performance_concurrency.md) | Hot paths, allocations, caches, persistence, grid/worker concurrency, resource efficiency |
| [error_handling.md](./error_handling.md) | Silent failures, abort/rollback behavior, context overflow, validation gaps, edge cases |
| [best_practices.md](./best_practices.md) | Language idioms, modularization, layering, testing, documentation, recommended standards |
| [integration_gaps.md](./integration_gaps.md) | Implemented-but-unwired capabilities and concrete wiring plans (no deletion) |
| [implementation_notes.md](./implementation_notes.md) | First implemented fix batch, verification status, and remaining work |

> No source code was changed. Recommendations preserve all existing functionality; where a function is currently uninvoked, this audit recommends wiring or consolidating it, not deleting it. Comments are treated as part of the codebase and are not proposed for removal.
