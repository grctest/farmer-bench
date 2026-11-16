# Implementation Status — Audit v5 Proposals

What was implemented in this pass, what was deliberately deferred, and the verification evidence.

---

## Implemented

| Ref | Change | Files | Notes |
|-----|--------|-------|-------|
| CP-04 | Abort-safe `ProviderSemaphore`; orchestration uses one per provider | `runner/semaphore.ts`, `season/orchestration.ts`, `tests/unit/runner/semaphore.test.ts` | Queued abort resolves `null` without consuming a slot; release is idempotent. |
| CP-12 | In-session commit watermarks; no per-batch checkpoint queries | `persistence/run-store.ts`, `runner/dispatcher.ts`, `runner/session-commit.ts`, `runner/session-snapshot.ts`, dispatcher test | `commitPhase` returns created row IDs; session merges them. |
| CP-11 | Typed persistence reads + invariant verification | `persistence/run-store.ts`, `cli/commands/verify-run.ts` | Transcript/migration JSON use `decodeJsonArtifact`/`parsePersistedState`; `verify-run` checks invariants. |
| CP-16 | Context-overflow class; typed/bounded harness faults; telemetry warnings in manifests | `core/errors.ts`, `runner/dispatcher.ts`, `providers/session.ts`, `season/orchestration.ts`, tests | `context_overflow` is no longer collapsed into `harness_error`. |
| CP-03 (partial) | NAV-only snapshot path | `engine/facade.ts`, `providers/session.ts`, facade test | Prompts no longer pay a full state hash just to read NAV. |
| CP-05 | Isolated persistence samples + richer profile statistics | `validity/performance.ts` | Fresh store per `phase_commit` sample; min/stdev/peak heap; CPU/load metadata. |
| CP-03/CP-19 (partial) | Grid Night-close parity + benchmark case | `validity/performance.ts` | Sync vs sharded parity asserted once; sharded case profiled. |
| CP-09 (partial) | File-size gate restored; `check` widened | `persistence/migrations.ts`, `runner/run-usage.ts`, `persistence/run-store.ts`, `runner/results.ts`, `package.json` | `run-store.ts` and `results.ts` are under 1,500 lines. `check` now runs security, methodology, API-manifest, and release checks. |
| CP-14 (partial) | Scheduler indexes fields/machines once per pass | `engine/scheduler/index.ts` | Deterministic output preserved; tests green. |
| CP-07/CP-08 | God-file splits and livestock action tables | `providers/prompt.ts`, `season/attempt.ts`, `runner/phase-advance.ts`, `persistence/snapshot-storage.ts`, livestock registries | Dispatcher 1429→1092, provider session 1467→1088, orchestration 1346→668, run-store 1450→1160. All three livestock switches use handler tables; zero function-length exceptions. |
| CP-06 | Independent validity verifiers | `validity/gates.ts`, `validity/evidence.ts`, validity test | Optional seed-commitment and archive-root verifiers fail closed on mismatch/unavailable; archive evidence carries root hashes. |
| CP-10 | Prepared-statement cache | `persistence/statement-cache.ts`, `snapshot-storage.ts`, `run-store.ts` | Per-`Database` cache finalized on close, used by ledger/event inserts, transcript/day-log appends, snapshot rows, and watermarks. |
| CP-13 | Catalog bundle cache | `catalog/loader.ts`, loader test | Mtime/size fingerprint over sorted paths; `{ fresh: true }` and `clearCatalogCache()` escape hatches. |
| CP-15 | Observation/result caching | `engine/observe.ts`, `providers/prompt.ts`, `dispatcher-transcript.ts`, tests | Bounded per-state observation cache; conservative byte estimator avoids serializing small results. |

---

## Deferred (with reason)

| Ref | Why not implemented now | Safe next step |
|-----|--------------------------|----------------|
| CP-01/CP-02 | Bounded hot state changes state hashes and is a comparability break; needs a new ruleset version, migration, and golden review. | Land a `stateRetentionPolicyHash` + archived digest behind `realism_v2`/`state_v2`; regenerate goldens with a comparability note. |
| CP-17 | Deeper property/fuzz/mutation suites are a larger testing effort. | Add scheduler/coverage property tests, snapshot round-trip fuzz, and a published mutation-score target. |
| CP-18 | Curated tool shortlists change the model-visible surface and must be pinned in fairness evidence. | Add shortlist IDs + tool-set hashes to provenance; keep the full registry authoritative. |
| CP-20 | Runtime adapter isolation is a documentation/refactor task, not needed for correctness. | Document Bun 1.3.14 and isolate `Bun.*` calls behind adapters. |

---

## Verification evidence

Commands run via `npx bun@1.3.14` in this environment (Bun is not installed globally).

| Gate | Result |
|------|--------|
| `tsc --noEmit` | Pass |
| `biome check src tests scripts` | Pass (6 warnings: `void` in a union type; no errors) |
| `check-file-length.ts` | Pass (1,499 files under 1,500) |
| `check-function-length.ts` | Pass (0 exceptions) |
| `check-architecture.ts` | Pass (212 engine files) |
| `check-orphan-modules.ts` | Pass (212 engine files) |
| `catalog_lint.ts` | Pass |
| `realities_matrix.ts --check` | Pass (211 entries) |
| `checklist-audit.ts` | Pass (65/65) |
| `check-security.ts` | Pass (9 non-blocking dependency-range findings) |
| `methodology-check.ts` | Pass (6/6) |
| `generate-api-manifest.ts --check` | Pass (995 exports) |
| `release-check.ts` | Pass |
| Unit tests — runner/providers/persistence | 343 pass, 1 skip, 0 fail (59 files) |
| Unit tests — engine/core/tools/catalog | 1,685 pass, 0 fail (192 files) |
| Unit tests — season/validity/cli | 91 pass, 3 fail (archive-format environment) |
| Unit tests — persistence (full) | 32 pass, 3 fail (archive-format environment) |

**Known environment failures:** three archive/bundle tests fail with `Unrecognized archive format` from `Bun.Archive` under the npm-distributed Bun binary. The failures are independent of these changes (archive code was not modified) and reproducible in isolation. The CLI/season failures observed are the same archive verification path.

---

## Residual risks

1. **Remaining large modules:** `runner/results.ts` (~1,475) and `persistence/run-store.ts` (~1,160) are under the gate but still carry multiple concerns; further splits should move leaderboard/report IO and remaining snapshot facade methods.
2. **State growth** is unchanged. Long-run latency still slopes upward; CP-01/CP-02 are the highest-value remaining work.
3. **Evidence usage:** gates support independent verifiers, but publication scripts must pass them; without a verifier the existing evidence booleans remain the only check.
4. **`void` union warning** on `commitPhase` return is intentional to keep existing mocks assignable; a follow-up can migrate mocks to return explicit results and remove the union.
5. **Archive tests** cannot be validated in this environment; run them under a system Bun build before release.
