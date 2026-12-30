# Canonical envelope construction

## Scope

Trace `toCanonical` and `parseCanonicalEnvelope` to confirm envelopes are built and validated at boundaries.

## What works

- The helpers themselves are functional: `toCanonical` returns `{version: 1, kind, payload}`, `parseCanonicalEnvelope` rejects non-objects, wrong versions, empty kinds and missing payloads, and `roundTripCanonical` round-trips payloads (P8).
- The **real** boundary contract is key-order-stable canonical JSON plus hashing in `src/farmbench/core/canonical.ts` (`canonicalStringify`, `canonicalHash`, `sha256HexUtf8`). It is used by:
  - `persistence/snapshot-storage.ts#writeSnapshotImpl` (serialises and hashes state into the snapshot row),
  - `persistence/snapshot-storage.ts#parseSnapshotRow` (recomputes SHA-256 and compares the stored digest),
  - `persistence/run-manifest.ts#writeRunManifest` / `verifyRunManifest`,
  - `engine/facade.ts#stateHash`.
- `parsePersistedState` (`persistence/persisted-json.ts`) performs the load-bearing shape check on read before the hub runs. Together with the hash check and `assertStateInvariants`, the persisted read boundary is fully validated even without the envelope wrapper.

## What is broken or missing for an AI agent

- **`toCanonical` / `parseCanonicalEnvelope` are unwired at every production boundary (F1).** `toCanonical` has no live caller outside `canonical.ts`; `encodeCanonical`, `hashCanonical` and `roundTripCanonical` are only reached through `model-canonical.ts`, whose only caller is `tests/property/engine/state-canonical.test.ts` (plus the descriptive `validity/authority-map.ts` metadata). `parseCanonicalEnvelope` is only called by `roundTripCanonical` inside `canonical.ts`. No snapshot write, tool commit, tick or persisted read builds or parses a `CanonicalEnvelope`.
- **The prompt's premise does not match reality, and the docs say so.** `lat.md/state-model.md#Canonical envelopes` explicitly states: "`toCanonical` ... and its siblings wrap a payload ... but no production seam currently calls them. They remain opt-in helpers: do not read the persistence boundary as a typed-envelope exchange." The docs are accurate; the prompt's requirement to "confirm envelopes are built and validated at boundaries" is therefore a false premise for this snapshot.
- **Dead surface named in docs.** Any agent or reviewer following `lat.md` may reasonably conclude these envelopes are the contract. They are not; the real contract lives in `core/canonical.ts` and has no `version`/`kind` wrapper (the version is `CANONICAL_VERSION` inside the hashed payload/schemaVersion).

## Fix

- Either retire `src/farmbench/engine/state/canonical.ts` (+ `model-canonical.ts` test-only surface) or make the persistence boundary use `toCanonical`/`parseCanonicalEnvelope` explicitly for the snapshot and manifest payloads.
- If keeping the helpers, change `lat.md/state-model.md#Canonical envelopes` and the prompt to say the canonical contract is `canonicalStringify` + `canonicalHash`/`sha256HexUtf8`, not the envelope codec.
- Add a test that asserts the chosen contract (envelope or raw) is the one `writeSnapshotImpl`/`parseSnapshotRow` call, so a future refactor cannot silently diverge.

## Status

- Evidence: `source-verified` (caller scan), `runtime-probed` (P8), `lat.md/state-model.md#Canonical envelopes`.
- Outcome: **documented opt-in seam gap, not a runtime defect (F1)**.
