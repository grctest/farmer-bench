# Stage 4 — Canonical envelope construction

## Question

Are canonical envelopes actually built and validated at commit and read, as the design docs claim?

## Intended contract (docs)

`lat.md/state-model.md#Canonical envelopes` (lines 13–17): "State, scores, and evidence serialize through typed canonical envelopes." It names `src/farmbench/engine/state/canonical.ts#toCanonical` as the wrapper, `#hashCanonical` as the hasher, `#parseCanonicalEnvelope` as the validator that "rejects mismatched kinds", and `#roundTripCanonical` as the stability proof. `lat.md/provenance-integrity.md#Canonical hashing` (lines 7–11) adds `stateHash` and `SCORING_POLICY_HASH`.

## Observed result (fixed-seed probe)

| Probe | Result |
|---|---|
| `toCanonical('FarmState', state)` | `{version: 1, kind: 'FarmState', payload: …}` |
| `encodeCanonical('FarmState', state)` | 12,781 canonical bytes |
| `parseCanonicalEnvelope(rawState)` | rejected with `TypeError` (no `version`/`kind`) |
| `roundTripCanonical('FarmState', state)` | `roundTripOk: true` |
| `stateHash(state)` | `7952f8bec12bf7b71080361300c30f41bd8609c6da8b29896d08053f52602949` |
| `hashCanonical('FarmState', state)` | `3337dc43ed7bedc73ffbb03d8c6bd2b8120e6bab0c02630dfa50f71cc55f4053` |
| Equal? | **no** (`stateHashEqualsEnvelopedHash: false`) |

## Interpretation

The envelope implementation itself is correct, but it is not on a commit or read path:

- `src/farmbench/engine/state/canonical.ts#toCanonical:17`, `#parseCanonicalEnvelope:35`, `#encodeCanonical:25`, `#roundTripCanonical:63` have **zero** production callers outside their own module. The only cross-module use is `src/farmbench/engine/state/model-canonical.ts:53,61,69,77`, which wraps *model* payloads for the parallel model-level hashing path described in `lat.md/state-model.md#Model canonicalization`.
- State commit/read hashing bypasses envelopes entirely: `src/farmbench/engine/facade.ts#stateHash:328-330` calls `canonicalHashCached(state)`; `src/farmbench/persistence/snapshot-storage.ts:249` calls `sha256HexUtf8(canonicalStringifyCached(state))`; `src/farmbench/persistence/run-manifest.ts:61,102` calls `canonicalHash(state)`.
- Therefore `parseCanonicalEnvelope` never sees a reloaded FarmState. Its kind/version checks are real but unused; a snapshot whose content hash matches is accepted regardless of any envelope framing (stage 5 shows a hash-valid, domain-invalid state being returned from `parseSnapshotRow`).

The `stateHash` vs `hashCanonical` probe result confirms the two representations are different byte streams: the shipped hash is raw canonical state (`canonicalHashCached(state)`), not the enveloped form.

## What works

- `roundTripCanonical` proves the envelope encoder/decoder is internally stable and would be usable if wired in.
- `lat.md/state-model.md#Model canonicalization` is accurate: model-level hashing does use the envelope helpers through `model-canonical.ts`.

## Fix

1. Decide which contract is authoritative. If envelopes are meant for state, serialize snapshots with `encodeCanonical('FarmState', state)` and parse with `parseCanonicalEnvelope` → `parsePersistedState` in `parseSnapshotRow`, plus a migration path for existing raw-JSON rows; then add a backlink from the commit/read helpers to `lat.md/state-model.md#Canonical envelopes`.
2. If envelopes are intentionally model-only (the current code), correct `lat.md/state-model.md#Canonical envelopes` lines 13–17 to say so and remove the claim that reloaded state passes through `parseCanonicalEnvelope`; keep the helpers published with accurate docs.
3. Add a seed-1 test asserting whichever path is chosen (envelope framing validated on read, or docs updated with no envelope claim), so the published contract cannot drift again.

## Evidence citations

`lat.md/state-model.md#Canonical envelopes:13-17`, `#Model canonicalization:19-23`; `lat.md/provenance-integrity.md#Canonical hashing:7-11`; `src/farmbench/engine/state/canonical.ts#toCanonical:17`, `#encodeCanonical:25`, `#parseCanonicalEnvelope:35`, `#hashCanonical:30`, `#roundTripCanonical:63`; `src/farmbench/engine/state/model-canonical.ts:53-77`; `src/farmbench/engine/facade.ts#stateHash:328-330`; `src/farmbench/persistence/snapshot-storage.ts:249`; `src/farmbench/persistence/run-manifest.ts:61,102`; seed-1 probe fields `canonical.*`.
