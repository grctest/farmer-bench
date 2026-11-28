# Findings and fixes — canonical replay

Severity: **High** = bit-identity broken on a normal path; **Medium** = reachable validation gap or agent-invisible guarantee; **Low** = latent cache/doc drift. Evidence labels: all active findings `source-verified` (current file/symbol + live-caller chain); no `runtime-probed` result (`bun` unavailable; Node 26 only).

## F1 — **RESOLVED since the prior audit** (no longer an active finding)

The prior audit reported "`verifyRunManifest` does not check domain validity." Current `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` (`:77-129`) now calls `assertStateInvariants(state)` at `:83-90` (returning `false` for `TypeError`/`PersistedDataError`) before comparing `runId`/`canonicalHash`/`catalogHash`/provenance. Introduced in commit `b22a8a34` (2026-11-28). A hash-valid, domain-invalid state is now rejected. Stage docs 5 and 7 record the fix.

## F2 (Medium) — no agent-facing canonical hash or replay frame hash

**Evidence (`source-verified`).** `buildObservation` (`observe.ts#buildObservation`) has no `stateHash`; `facade.ts#snapshot:385-393` and `replay-cursor.ts#buildFullReplayTimeline` are API/CLI only; no `get_state_integrity`/`get_replay_frame` tool is registered in `src/farmbench/tools/registry/**`. The agent cannot verify bit-identity inside a season.

**Fix.** Register a read-only tool returning `{stateHash, navBasis, frameHash}` (frame hash = `canonicalHash` over the frame's ordered events/postings) and add `stateHash` to `Observation`.

## F3 (Low) — two hash domains without a shared comparator

**Evidence (`source-verified`).** `canonicalHash` prefixes `farmbench-canonical-json-v1\0` (`core/canonical.ts:37-45`), while `writeSnapshotImpl` and `writeOpeningImpl` use bare `sha256HexUtf8(canonicalStringify(state))` (`snapshot-storage.ts:72-73`, `run-store.ts:863-864`). `lat.md/provenance-integrity.md:7` documents the two families, but no helper normalizes them for comparison.

**Fix.** Add `canonicalStateDigest(state)` used by both families and store a `hashDomain` tag with each digest so a reader can compare like-for-like.

## F4 (Low) — identity-keyed serialization cache depends on caller immutability

**Evidence (`source-verified`).** `canonicalStringifyCached` (`core/canonical.ts:16-27,47-57`) caches subtree strings in a `WeakMap`; correctness relies on callers treating cached objects as immutable (`:23,51`). `stateHash` (`facade.ts:398-399`) inherits this. No enforcement exists.

**Fix.** Restrict the cache to frozen/internal paths or key the cache by an explicit structural version counter.

## Verified working (not findings)

- `canonicalHash` is a strict serializer with UTF-16 key ordering and a version domain (`core/canonical.ts:37-45,64-183`) (`source-verified`).
- `stateHash` delegates with no divergent path (`facade.ts:398-399` → `canonicalHashCached:53-57`) (`source-verified`).
- Replay frames are deterministically ordered and read-only (`replay-cursor.ts#buildFullReplayTimeline`; `lat.md/runner-internals.md#Replay timelines and perturbation`) (`source-verified`).
- Manifest write/verify binds runId, state hash, catalog hash and provenance (`run-manifest.ts:52-129`) (`source-verified`).
- `nightly-harness.ts` source-specifies deterministic re-run and equal terminal hashes (`committed-artifact`, documented in `lat.md/validity.md#Nightly harness`).

## Net change from prior audit

**Finding count: 4 → 3 active.** F1 resolved; F2–F4 unchanged and current as of HEAD `b22a8a34`.
