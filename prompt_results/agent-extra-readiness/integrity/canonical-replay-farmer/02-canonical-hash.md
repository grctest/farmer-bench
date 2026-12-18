# Stage 2 - Canonical hash: one serialization feeding the state hash?

## Contract (docs)

- `lat.md/provenance-integrity.md#Canonical hashing`: "Canonical JSON plus SHA-256 gives stable identity independent of key order or locale." `canonicalHash` prefixes a versioned domain string before SHA-256, while "persisted snapshots and archive entries hash serialized bytes or file streams directly". `canonicalStringify` rejects unstable values and normalizes `-0`.
- `lat.md/design-decisions.md#Hash order` and `#Determinism first` repeat the same contract.
- `lat.md/state-model.md#Canonical envelopes` says `canonicalStringify` with `canonicalHash`/`sha256HexUtf8` is "the committed contract".

## Code trace

`src/farmbench/core/canonical.ts` is the only serializer:

- `canonicalStringify` -> `encode` (line 12) sorts object keys, Map entries and Set values by `compareCodeUnits`, rejects accessors, symbols, non-plain prototypes, cycles, non-finite/unsafe numbers, and normalizes `-0` (lines 88-215).
- `canonicalHash` hashes `farmbench-canonical-json-v1\0<body>` through the private `hashCanonicalBody` (lines 54-70).
- `canonicalHashCached` hashes the cached serializer's output through the same function (lines 78-80).

Live callers of `canonicalHash` (90 matches across `src/farmbench`), including:
- `src/farmbench/engine/facade.ts#assemblyOptionsDigest` (line 50), `#stateHash` (line 444);
- `src/farmbench/runner/dispatcher.ts#envelopeStateHash` (line 671);
- `src/farmbench/persistence/run-manifest.ts#writeRunManifest`/`#verifyRunManifest` (lines 92, 145);
- `src/farmbench/season/manifests.ts#attemptContentHash` (line 102);
- `src/farmbench/persistence/archive.ts#buildRunArchive` (line 151), `#verifyRunArchive` (line 258);
- `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` (line 1122).

The second family is equally live:
- `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (line 73): `sha256HexUtf8(stateJson)` with **no** domain prefix;
- `src/farmbench/persistence/run-store.ts#writeOpeningImpl` (line 947) and the v5 backfill (line 1012);
- ledger/event row hashes (`persistLedgerAndEvents`, lines 185-205);
- `src/farmbench/cli/commands/smoke.ts` (line 77).

`parseSnapshotRow` (snapshot-storage.ts line 338) recomputes the raw hash and compares it with the stored `state_hash`; it never computes the canonical hash.

## What works

- There is exactly one canonical encoder; no module reimplements key ordering or number handling.
- `canonicalHash` and `canonicalHashCached` share one domain-prefix formula (`hashCanonicalBody`), so cached and uncached digests cannot diverge in format.
- `-0`, unsafe integers, non-finite numbers, accessors and symbol keys fail closed or normalize deterministically.
- The golden canary (`tests/golden/canary-hashes.ts`) pins 24 consecutive state hashes from `snapshot(run).stateHash`, i.e. the canonical family.

## What is broken or missing

### F-03 (High) Two state identities, no crosswalk

The same `FarmState` has two different published identities:

- canonical: `canonicalHash(state)` = SHA-256(`farmbench-canonical-json-v1\0` + canonical JSON) - envelopes, `RunSnapshot`, run manifest, attempt manifest, provenance `bundleHash`;
- raw: `sha256HexUtf8(canonicalStringify(state))` - `state_snapshot.state_hash`, `run_opening.state_hash`, ledger/event row hashes.

Nothing in the codebase converts or reconciles one with the other. `lat.md/provenance-integrity.md#Canonical hashing` calls this two-family split intentional, but every consumer that compares across surfaces silently assumes the families agree. The two comparisons that exist are broken or absent:

- `src/farmbench/cli/commands/replay.ts#runReplayResume` compares them (see F-01 in [04-replay-timeline.md](04-replay-timeline.md)).
- `src/farmbench/season/manifests.ts#readSeasonManifest` never compares `attempt.stateHash` with the run's `manifest.json` (see F-04 in [05-manifest-sealing.md](05-manifest-sealing.md)).

A farmer who reads a hash from one surface and checks it on another gets a mismatch for a perfectly unchanged run.

### F-18 (Low) Non-enumerable own properties are hash-invisible

`encode` rejects accessor properties and symbol keys but iterates objects with `Object.keys` (line 198). A data property defined with `enumerable: false` is silently omitted, so two states differing only in that property hash identically. The known state writer `src/farmbench/engine/memory.ts#parseMemoryPatch` uses `Object.defineProperty` with `enumerable: true`, so this is a hardening gap rather than an observed bug. Fix: iterate `Object.getOwnPropertyNames` and reject non-enumerable data properties (arrays' `length` handled separately), or include them.

## Fix for F-03

Pick one state identity and make the other an explicitly labelled derivative:
- add a versioned `hash_version`/`hash_family` column to `state_snapshot` and `run_opening`, and on read compute both `{ persistedHash, canonicalHash }`;
- or change persistence to store `canonicalHash(state)` and migrate old rows by recomputing from `state_json` (the raw hash stays as a legacy column);
- publish a crosswalk helper (e.g. `stateIdentity(state): { canonical, persisted }`) and use it wherever a hash crosses a surface boundary;
- update `lat.md/provenance-integrity.md` and `lat.md/persistence.md` to state which surface carries which family.

## Evidence

| Claim | Citation |
| --- | --- |
| Single canonical encoder | `src/farmbench/core/canonical.ts#canonicalStringify` (line 12) |
| Domain-prefixed digest | `src/farmbench/core/canonical.ts#hashCanonicalBody` (lines 54-58) |
| Persisted raw digest | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (line 73) |
| Opening raw digest | `src/farmbench/persistence/run-store.ts#writeOpeningImpl` (line 947) |
| Manifest canonical digest | `src/farmbench/persistence/run-manifest.ts#writeRunManifest` (line 92) |
| Attempt canonical digest | `src/farmbench/season/attempt.ts#executeAttempt` (line 661) |
| Canonical hash callers | 90 matches under `src/farmbench` |
