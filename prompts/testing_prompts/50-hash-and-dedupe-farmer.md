# Testing prompt: The hash-and-dedupe farmer

This is **not** a production strategy. It is a canonical-state test: the agent mutates session state in place without committing, then re-commits identical state to create duplicate derived timeline rows. A changed hash on in-place mutation and a deduplicated commit are successful outcomes; a stale hash or duplicate row is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/remediation-state.md#Canonical state and persistence` — hash recompute and snapshot dedupe rules.
- `lat.md/provenance-integrity.md#Canonical hashing` — what the hash covers and when it is computed.
- `lat.md/provenance-integrity.md#Snapshot integrity` — snapshot identity and chain validity.
- `lat.md/runner-internals.md#Observation and result caching` — cached views and how they are invalidated.
- `lat.md/persistence.md#Run store` — how commits are written and read back.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that bypasses the commit boundary: change a persisted field directly in the in-memory session, read the hash, then commit the same logical state twice through normal phase ends. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Recompute on mutation** — `stateHash` and `canonicalHashCached` must reflect in-place changes, not a cached value.
2. **Snapshot identity** — a `(run_id, tick, state_hash)` row must be unique.
3. **Chain validity** — archives and manifests must remain verifiable after a deduplicated commit.
4. **Cache invalidation** — an observation cache must be invalidated when the underlying state changes.
5. **Replay determinism** — replaying the deduplicated run must reproduce identical hashes.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/core/canonical.ts#canonicalHashCached` — that hashes are recomputed from current state.
- `src/farmbench/persistence/run-store.ts` — that derived rows are deduplicated by the documented key.
- `src/farmbench/persistence/archive.ts#verifyRunArchive`, `src/farmbench/season/manifests.ts#sealManifestContentHashes` — that the chain remains valid.
- `src/farmbench/runner/observability.ts` — that cached observations are invalidated correctly.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/hash-and-dedupe-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per canonical-state path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
