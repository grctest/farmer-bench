# Implementation Roadmap

This is the dependency-ordered plan for the 85 verified findings. It assumes the
working rule from the audit: unwired functionality is retained and connected,
not deleted.


## Progress snapshot

As of 2026-11-15, the roadmap is partially executed. See
[IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md) for the item-by-item
record and [verification.md](./verification.md) for the original evidence.

| Phase                                  | Status      | Notes                                                                                                                                                                                                                                                                                             |
| -------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 0 — Measurement integrity        | Mostly done | Managed runs, persistence, score cards, provenance fingerprints, observation projection, effective seeds, ranking exclusions, preflight/retries, typed statuses, closed generated schemas, and harness fail-fast are wired. Hand-written required schemas for every mutation tool remain.       |
| Phase 1 — Reproducible season evidence | Mostly done | Exclusive/seal-verified manifests, sealed v2 provenance cards, archive paths/digests, atomic result writes, season mode/horizon flags, stewardship/NAV audits, disclosure-safe reports, and failed-season reports are implemented. Streaming bundle import and full calibration sweeps remain.  |
| Phase 2 — Reliability and efficiency   | Partial     | Nightly snapshot checkpoints, metadata-only snapshot listing, caches, provider-aware concurrency, abort signals, retry backoff, telemetry error evidence, warnings, transcript retention, and benchmark-shaped p50/p95/CPU/heap profiling are done. Telemetry fsync batching and full streaming archives remain. |
| Phase 3 — Maintainability              | Partial     | Constants, imports, intent-named helpers, rankability policy, repeatable CLI flags, capability/fallback warnings, and a generated API manifest are improved. Execution-path unification, giant-function splits, facet barrels, and the remaining literal sweep remain.                         |

**Highest-value remaining work:** B-03 (hand-written required schemas for every
tool), PF-08 (true streaming archives; Bun.Archive currently materializes
bundles), B-13 (yield/quality/revenue distribution sweep), and the remaining
fault-injection coverage boxes. The CS-01/CS-02 execution core, CS-05 facet
routers, and PF-02/PF-14 revision/incremental-hash work are now implemented.
The remaining unchecked checklist items are listed in
[IMPLEMENTATION_STATUS.md](./IMPLEMENTATION_STATUS.md).

## Dependency principles

1. **Artifact truth before ranking.** B-01 (run persistence) must land before
   B-05/B-06/B-10/B-11 and INT-03/INT-04/INT-13/INT-14 can be validated
   end-to-end.
2. **One execution core before more tool behavior.** CS-02 should precede
   B-02/B-03/B-07 and most EH work so guards and observations are implemented
   once.
3. **One tool contract before model evaluation.** B-03/BP-01/BP-08 must precede
   large model seasons; otherwise scores measure argument guessing.
4. **One observation projection before moving evidence.** B-02 must precede
   B-06/INT-11/B-13 claims about robustness.
5. **One system-options factory before catalog calibration.** INT-07 must
   precede B-13 and any climate/equipment/shock calibration claims.
6. **Measure after the harness is correct.** PF-13/B-14 performance budgets are
   meaningful only after B-01..B-08 are stable.

## Phase 0 — Measurement integrity

**Goal:** every published number has a reconstructable run, an honest tool
contract, and an honest observation boundary.

| Order | Work item                | Findings                         | Primary deliverable                                                                         |
| ----- | ------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------- |
| 1     | Managed attempt runner   | B-01, INT-01, INT-02, BP-04      | One per-attempt lifecycle from run creation through score card and close                    |
| 2     | Provider/tool evidence   | B-06, INT-03, INT-04             | Persisted provider turns with args hash/usage/failure class; sealed provenance; stewardship |
| 3     | Observation boundary     | B-02, BP-08                      | One read projection for 91 `get_*` tools; safe dry-run                                      |
| 4     | Tool contract            | B-03, BP-01                      | Closed schemas for all non-placeholder tools                                                |
| 5     | Status/failure semantics | B-07, INT-05, INT-06, EH-01      | Typed result status; `classifyFailure`; harness errors fail attempts                        |
| 6     | Ranking exclusions       | B-04 (seed identity), B-10, B-11 | One exclusion predicate across manifest/card/leaderboard/gate                               |
| 7     | Provider reliability     | B-08, INT-08, PF-04, PF-10       | Cached discovery, preflight, bounded retry, real cancellation                               |

**Exit gate:** a one-day and a multi-day season can be rerun from artifacts,
every tool call has a persisted argument digest, observability cannot be
bypassed, every attempt has a typed status, and failed attempts cannot rank.

## Phase 1 — Reproducible season evidence

**Goal:** a published season can be independently audited and recomputed from
its manifest, archives, and score cards.

| Order | Work item                     | Findings             | Primary deliverable                                                             |
| ----- | ----------------------------- | -------------------- | ------------------------------------------------------------------------------- |
| 1     | Manifest sealing/immutability | B-05, EH-11          | Verified content hashes + exclusive, non-overwriting manifest write             |
| 2     | Result publication            | B-10, INT-14, EH-10  | Atomic score cards, consistent filtered leaderboard, season writer              |
| 3     | Season modes/horizon          | B-09, INT-09, INT-15 | 365-day default, explicit difficulty/ruleset/observability/perturbation options |
| 4     | Preflight/retry evidence      | B-08, INT-08         | Preflight rows and retry counts in manifests/transcripts                        |
| 5     | Disclosure/perturbation       | INT-11, INT-12       | Seed-safe public artifacts; real reordered/units/renamed profiles               |
| 6     | Validity reconciliation       | B-11, B-13           | Gate semantics aligned with manifest; calibration evidence from runs            |
| 7     | Failed-season reporting       | B-15, EH-05, EH-06   | Harness recovery and `leaderboard: null` report path                            |
| 8     | Context budgeting             | B-12, PF-06          | Token budget includes tool schemas/output reserve; trims archive/notices        |

**Exit gate:** deleting any one artifact fails verification; a fully failed
season produces a clean evidence report; a V2/V8 gate cannot contradict the
manifest; every public seed is a commitment, not the raw seed.

## Phase 2 — Reliability and efficiency

**Goal:** long runs remain bounded, cancellation is real, and performance
budgets measure the benchmark rather than a toy path.

| Order | Work item            | Findings                                        | Primary deliverable                                                    |
| ----- | -------------------- | ----------------------------------------------- | ---------------------------------------------------------------------- |
| 1     | Snapshot strategy    | PF-01, PF-05                                    | Checkpoint/delta model; metadata-only snapshot listing                 |
| 2     | Hot-path caching     | PF-02, PF-03, PF-14                             | Revision tags, cached tool views, one hash per state version           |
| 3     | Memory bounds        | PF-07, PF-15                                    | Per-phase idempotency, bounded transcripts/notices, retention policy   |
| 4     | Prompt/context cost  | PF-06, B-12                                     | Cached prompt sections, budget/trimming, no archive inlining           |
| 5     | Provider concurrency | PF-09, PF-10, PF-11                             | Per-provider limiter, shared adapter, season abort, batched telemetry  |
| 6     | Artifact memory      | PF-08                                           | Streaming/low-memory archive import/export with preflight limits       |
| 7     | Error containment    | EH-02..EH-10, EH-13, EH-14, EH-15, EH-16, EH-17 | Evidence-only telemetry, contextual errors, atomic writes, byte limits |
| 8     | Global caches        | PF-12                                           | Per-run/bounded caches or recorded cache evidence                      |
| 9     | Performance evidence | B-14, PF-13                                     | CPU/heap/p50/p95 workloads and stable baselines                        |

**Exit gate:** a 365-day run has bounded memory, deterministic cancellation
evidence, no full-state-per-phase write amplification by default, and a
performance report that reflects full scoring plus persistence.

## Phase 3 — Maintainability

**Goal:** reduce the cost of the next change without altering benchmark
semantics accidentally.

| Order | Work item                     | Findings                   | Primary deliverable                                             |
| ----- | ----------------------------- | -------------------------- | --------------------------------------------------------------- |
| 1     | Unify execution paths         | CS-02, EH-01, B-07         | One core with envelope/persistence strategies                   |
| 2     | Tool/action decomposition     | CS-01                      | Action tables and named phase helpers; function-complexity gate |
| 3     | Helper/constant consolidation | CS-03, CS-04, BP-10        | One canonical helper per concept; core calendar constants       |
| 4     | Naming/contracts              | CS-07, BP-07               | Typed status, one run-mode vocabulary, canonical error codes    |
| 5     | CLI/config consolidation      | BP-02, BP-11               | Shared repeatable-flag parser; one `RunSettings` resolution     |
| 6     | Public API surface            | CS-05, BP-05               | Facet modules + generated API manifest                          |
| 7     | Import/docs hygiene           | CS-08, CS-09, BP-09, BP-13 | Organize imports; comments state invariants only                |
| 8     | Optional state model          | CS-10                      | Capability map and per-domain invariant registration            |

**Exit gate:** the dispatcher/direct duplication is gone; no file above 1,000
lines without a documented exception; every major helper has one
implementation; the public API is generated and diff-reviewed.

## Work-package details

Detailed, checkbox-level guidance lives in:

- [01-benchmark-todo.md](./01-benchmark-todo.md)
- [02-tool-interface-todo.md](./02-tool-interface-todo.md)
- [03-persistence-provenance-todo.md](./03-persistence-provenance-todo.md)
- [04-statistics-validity-todo.md](./04-statistics-validity-todo.md)
- [05-execution-error-todo.md](./05-execution-error-todo.md)
- [06-performance-todo.md](./06-performance-todo.md)
- [07-maintainability-todo.md](./07-maintainability-todo.md)
- [08-integration-todo.md](./08-integration-todo.md)
