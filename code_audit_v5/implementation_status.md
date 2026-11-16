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

---

## Deferred (with reason)

| Ref | Why not implemented now | Safe next step |
|-----|--------------------------|----------------|
| CP-01/CP-02 | Bounded hot state changes state hashes and is a comparability break; needs a new ruleset version, migration, and golden review. | Land a `stateRetentionPolicyHash` + archived digest behind `realism_v2`/`state_v2`; regenerate goldens with a comparability note. |
| CP-06 | Independently verifying evidence changes public gate inputs and archive verification call sites across reports, season, and validity tests. | Add optional verifier callbacks to `evaluateValidityGates`; make archive/seed roots recomputable inside the gate; update evidence fixtures. |
| CP-07/CP-08 | Remaining god files (`dispatcher.ts`, `providers/session.ts`, `season/orchestration.ts`) and 950–1,150-line action switches need branch-parity tests before extraction. | Extract dispatcher session/phase/invoke and provider prompt/loop/telemetry with barrel re-exports; convert livestock switches to action tables with an action-coverage test. |
| CP-10 | Prepared-statement caching touches every store method and needs a durability review. | Introduce a per-store statement cache finalized on `close()`, starting with ledger/event inserts and transcript appends. |
| CP-13 | A process catalog cache risks stale fixtures in tests and hides data changes. | Add an opt-in cache keyed by `(dataDir, mtimes)` with `{ fresh: true }`; assert hash-input ordering. |
| CP-15 | Observation/result caching changes hit-rate behavior and needs prompt-parity regression coverage. | Cache observation bodies by `(tick, stateIdentity, options)` and add a cheap size estimator for `boundToolResultData`. |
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
| `check-function-length.ts` | Pass (5 pre-existing ratcheted exceptions remain) |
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

1. **Function-length exceptions** still allow a 1,150-line livestock handler. The gate is green, but CP-08 remains the largest review risk.
2. **State growth** is unchanged. Long-run latency still slopes upward; CP-01/CP-02 are the highest-value remaining work.
3. **Evidence trust** is unchanged. Gates remain consistency checks until CP-06 lands.
4. **`void` union warning** on `commitPhase` return is intentional to keep existing mocks assignable; a follow-up can migrate mocks to return explicit results and remove the union.
5. **Archive tests** cannot be validated in this environment; run them under a system Bun build before release.
