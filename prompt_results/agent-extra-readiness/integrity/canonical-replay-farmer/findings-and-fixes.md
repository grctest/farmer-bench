# Findings and fixes — canonical replay

Severity: **High** = bit-identity broken on a normal path; **Medium** = reachable validation gap or agent-invisible guarantee; **Low** = latent cache/doc drift. All **source-verified**; no runtime probe (bun unavailable).

## F1 (Medium) — `verifyRunManifest` does not check domain validity

**Evidence.** `run-manifest.ts#verifyRunManifest:76-120` compares shape, runId, `canonicalHash(state)`, catalogHash and provenance only; no `assertStateInvariants`/`assertDomainCapabilities`. It is publicly exported via `public/persistence.ts:37`, so an external caller can accept a hash-valid, domain-invalid state. The shipped CLI compensates at `cli/commands/verify-run.ts:28`.

**Fix.** Call `assertStateInvariants(state)` at the start of `verifyRunManifest` (return `false` on invalid state) or rename it to `verifyManifestHashes` and document the precondition.

## F2 (Medium) — no agent-facing canonical hash or replay frame hash

**Evidence.** `buildObservation` (`observe.ts:2280`) has no `stateHash`; `facade.ts#snapshot:385-393` and `replay-cursor.ts#buildFullReplayTimeline:225` are API/CLI only; no `get_state_integrity`/`get_replay_frame` tool is registered.

**Fix.** Register a read-only tool returning `stateHash`, `navBasis`, and a `frameHash` computed per tick; add `stateHash` to `Observation`.

## F3 (Low) — two hash domains without a shared comparator

**Evidence.** `canonicalHash` prefixes `farmbench-canonical-json-v1\0` (`core/canonical.ts:41`), while `writeSnapshotImpl` and `writeOpeningImpl` use bare `sha256HexUtf8(canonicalStringify(state))` (`snapshot-storage.ts:73`, `run-store.ts:864`). `provenance-integrity.md:7` documents the two families, but no helper normalizes them for comparison.

**Fix.** Add `canonicalStateDigest(state)` used by both families and store a `hashDomain` tag with each digest.

## F4 (Low) — identity-keyed serialization cache depends on caller immutability

**Evidence.** `canonicalStringifyCached` (`core/canonical.ts:16-27`) caches subtree strings in a `WeakMap`; correctness relies on callers treating cached objects as immutable (`:19-27`). No enforcement exists.

**Fix.** Restrict it to frozen/internal paths or key the cache by an explicit structural version.

## Verified working (not findings)

- `canonicalHash` is a single strict serializer with UTF-16 key ordering and version domain (`core/canonical.ts:37-45,63-181`).
- `stateHash` delegates with no divergent path (`facade.ts:397-399` → `canonicalHashCached:53-55`).
- Replay frames are deterministically ordered and read-only (`replay-cursor.ts:225-242`).
- Manifest write/verify binds runId, state hash, catalog hash and provenance (`run-manifest.ts:52-120`).
- `nightly-harness.ts:188,206` source-specifies deterministic re-run and snapshot hash equality.
