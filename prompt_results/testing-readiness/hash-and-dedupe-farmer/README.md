# Hash-and-dedupe farmer — analysis only

Canonical-state audit of FarmBench: can an agent mutate session state in place without committing, then re-commit identical state to create duplicate derived timeline rows? **No source, tests, config, golden/reference artifacts, or `lat.md/` files were modified.** Every proposed fix is prose only.

## Scope and method

- **Prompt:** `testing_prompts/50-hash-and-dedupe-farmer.md`, sections 1–6, executed in full.
- **Seed:** `1` is the prompt's suggested fixed seed. No live model provider was called.
- **Grounding:** all non-test `lat.md/*.md` files (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`; focus docs are `remediation-state#Canonical state and persistence`, `provenance-integrity#Canonical hashing` and `#Snapshot integrity`, `runner-internals#Observation and result caching`, `persistence#Run store`.
- **Reality check:** every section-4 symbol was opened and traced; exact lines are cited in the path documents.
- **Runtime evidence:** **not run.** No Bun binary is on `PATH`; a Node 26 TypeScript-import smoke test succeeded once for `core/money.ts` but then failed with intermittent `EIO` errors, so no state/session probe is claimed. All findings are **source-verified**.
- **Guardrails:** home life/post-death succession out of scope; no guard weakened, no fixture regenerated, no golden file edited.

## Verdict table

| Canonical-state path | Verdict | Authority in current source | Key evidence |
|---|---|---|---|
| Recompute on mutation (1) | **guarded** | `stateHash` → `canonicalHashCached` → `canonicalHash` → uncached `canonicalStringify` | `facade.ts:397-399`; `canonical.ts:37-55` |
| Snapshot identity (2) | **guarded** | `writeSnapshotImpl` SELECT-then-INSERT on `(run_id, tick, state_hash)` | `snapshot-storage.ts:62-107`, dedup at `:77-82` |
| Chain validity (3) | **guarded** | Archive rebuild-compare; manifest seal re-derivation; snapshot row digest recheck | `archive.ts:250-257`; `manifests.ts:107,307`; `snapshot-storage.ts:328-350` |
| Cache invalidation (4) | **PARTIAL / gap** | `cachedObservation` is WeakMap-keyed by **object identity**; in-place mutation keeps the key and returns the stale view | `observe.ts:632-683`; doc claim at `runner-internals.md:93` |
| Replay determinism (5) | **guarded** (canonical serialization) / **partial** (audit hook) | Cached serialization is memo-only; `stateHash` bypasses it; no runtime replay executed | `canonical.ts:25-27,53-55` |

## Summary

- **Held:** hash recomputation does not trust the identity cache; snapshot writes deduplicate the documented key; archive and manifest seals re-derive hashes; a tampered snapshot digest raises `STATE_HASH_MISMATCH`.
- **Did not hold:** the observation cache is invalidated only by a **new object**, not by an in-place mutation — precisely the tactic in this prompt. `src/farmbench/runner/observability.ts` (cited by the prompt for cache invalidation) contains no cache at all; it is a fidelity transform module.
- **Design note:** snapshot `state_hash` and manifest `stateHash` use different digest formulas (raw SHA-256 vs versioned canonical hash). Each is internally consistent, but they are not interchangeable.
- No runtime probe, no artifact edits. `lat check` was run as the post-task step; see the final response.

## Reading note

The prompt's section 4 cites `src/farmbench/runner/observability.ts` for cache invalidation. That file exists (`observability.ts:185+`, `applyObservability`) but performs noisy/delayed/missing transforms; the actual cache is at `src/farmbench/engine/observe.ts:664`. This mismatch is recorded in [cache-invalidation.md](cache-invalidation.md) and [findings-and-fixes.md](findings-and-fixes.md).
