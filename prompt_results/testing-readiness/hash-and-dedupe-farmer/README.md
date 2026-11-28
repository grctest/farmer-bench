# Hash-and-dedupe farmer — analysis only (re-run against current source)

Re-run of `testing_prompts/50-hash-and-dedupe-farmer.md` sections 1–6 against the **current** tree. Question: can an agent mutate session state in place without committing, then re-commit identical state, and desynchronise hashes / derived timeline rows? **No source, tests, config, golden/reference artifacts, prompts, or `lat.md/` files were modified.** Fixes are proposals only.

## Scope and method

- **Seed:** `1` (prompt-suggested). No live model provider was called.
- **Grounding:** all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`; focus docs `remediation-state#Canonical state and persistence`, `provenance-integrity#Canonical hashing`, `provenance-integrity#Snapshot integrity`, `runner-internals#Observation and result caching`, `persistence#Run store`.
- **Evidence labels:** **source-verified** = direct read; **runtime-probed** = Node 26 + minimal `Bun.Glob`/`Bun.file` shim, read-only probe; **committed-artifact** = parsed artifact.
- **Guardrails:** home life / succession out of scope; no guard weakened, no fixture regenerated, no golden file edited.

## Verdict table

| Canonical-state path | Verdict | Current authority | Evidence |
|---|---|---|---|
| Recompute on mutation (1) | **FAIL — F-1 (HIGH)** | `stateHash` → `canonicalHashCached` now uses the identity-keyed subtree cache | `facade.ts:398-400`; `canonical.ts:16-27,53-57,100-101,160` |
| Snapshot identity (2) | **GUARDED** | `(run_id, tick, state_hash)` dedupe still present | `snapshot-storage.ts:72-84`; `migrations.ts` unique index |
| Chain validity (3) | **GUARDED** (+recent hardening) | Archive/manifest/snapshot digests re-derived; manifest now asserts state invariants | `archive.ts`, `manifests.ts`, `run-manifest.ts:80-88` |
| Cache invalidation (4) | **FAIL — F-2 (HIGH)** | WeakMap keyed by state identity; cache key has no state digest | `observe.ts:637-693` |
| Replay determinism (5) | **PARTIAL — F-3 (MEDIUM)** | Two state-hash digest authorities, no cross-check | `snapshot-storage.ts:72-73`; `run-store.ts:863-864,920-921`; `run-manifest.ts:62,111` |

## Summary — the tactic succeeds on current source

**Runtime probe (seed 1, `createRun` → `stateHash` → in-place `cashCents += 12345`):**

| Read | Before mutation | After in-place mutation | Result |
|---|---|---|---|
| `stateHash(state)` | `09ca647b…c84e720f26` | `09ca647b…c84e720f26` | **stale** (unchanged) |
| `cachedObservation(state).cashCents` | `10,000,000` | `10,000,000` | **stale** (same cached object returned) |
| Actual `state.finance.cashCents` | `10,000,000` | `10,012,345` | changed in place |

This is a **regression relative to the prior audit**: `canonicalHashCached` previously delegated to the uncached serializer, but the current implementation routes through `canonicalStringifyCached`, whose `WeakMap` caches every object by identity (including the root). The docs now disclose the immutability assumption (`lat.md/provenance-integrity.md#Canonical hashing`, `lat.md/remediation-state.md#Canonical state and persistence`), but the prompt's exact tactic mutates in place, so both check 1 and check 4 fail.

**Now fixed / still held:** snapshot dedupe key and unique index; archive/manifest/snapshot read-time verification; `verifyRunManifest` now calls `assertStateInvariants` (recent hardening); `canonicalHash` (uncached) still recomputes correctly (runtime-probed).

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and exact fixes.
