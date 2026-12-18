# Stage 4 — Canonical envelope construction: are envelopes built and validated at boundaries?

Prompt stage: §3.4 "Canonical envelope construction — trace `toCanonical` and `parseCanonicalEnvelope` to confirm envelopes are built and validated at boundaries."

## Contract as documented

`lat.md/state-model.md#Canonical envelopes` (:17-21) is unusually explicit:

- The committed persistence contract is `canonicalStringify` + `canonicalHash` + `sha256HexUtf8`, with key order by UTF-16 code units (`compareCodeUnits`) and a fixed `CANONICAL_VERSION`.
- `toCanonical` / `parseCanonicalEnvelope` / `encodeCanonical` / `hashCanonical` / `roundTripCanonical` "wrap a payload in a `version` + `kind` + opaque `payload` record with key-order-independent hashing, **but no production seam currently calls them**. They remain opt-in helpers: do not read the persistence boundary as a typed-envelope exchange."
- `lat.md/state-model.md#Model canonicalization` (:25-29): `toModelCanonical`/`hashModel`/`roundTripModel` "their only live callers are in `tests/property/engine/state-canonical.test.ts`".

## What the code shows

`src/farmbench/engine/state/canonical.ts`:

- `toCanonical` (:18-23) only rejects an empty kind and returns `{ version, kind, payload }`.
- `encodeCanonical` (:26-28) = `canonicalStringify(toCanonical(...))`.
- `hashCanonical` (:31-33) = `canonicalHash(toCanonical(...))`.
- `roundTripCanonical` (:64-68) = encode -> `JSON.parse` -> `parseCanonicalEnvelope`.
- `parseCanonicalEnvelope` (:36-61) validates that the value is an object, `version === CANONICAL_VERSION`, `kind` is a non-empty string and `payload` is present. Its own comment (:54-55) says the payload stays opaque: "The envelope shape above is validated; only the domain payload keeps an opaque type, decoded by the caller that knows T." It performs no domain validation.

`src/farmbench/engine/state/model-canonical.ts` (:49-77) is the only in-repo consumer, and `grep -r "model-canonical" src/` finds no importer: the module is not imported anywhere in `src/`. `grep -r "state/canonical" src/` likewise finds no importer outside that file. No `src/farmbench/api-manifest.json` entry exists for any of these names.

The real boundary is different and live:

- `writeSnapshotImpl` (`src/farmbench/persistence/snapshot-storage.ts`, :62-107) calls `canonicalStringify(state)` once and hashes it with `sha256HexUtf8`.
- `parseSnapshotRow` (:338-360) calls `parsePersistedState` (shape), recomputes `sha256HexUtf8(canonicalStringify(state))` and compares it with `state_hash`, then runs `assertStateInvariants`.
- `canonicalHash` (`src/farmbench/core/canonical.ts`) is used for manifests and effect hashes.

## The authority map disagrees with the docs

`src/farmbench/validity/authority-map.ts` classifies `toCanonical` as `advisory-with-caller` with the rationale "Called internally by encodeCanonical, hashCanonical, and toModelCanonical for canonical persistence and digests, not settlement posting" (:120-127), and lists `toCanonical` in `VERIFIED_LIVE_ENGINE_CALLS` (:161-169). The "canonical persistence" half of that claim is false: the chain terminates in `model-canonical.ts`, which has no production caller, and no persistence code imports `state/canonical.ts`. The authority map is advisory evidence and never enters the publication decision (`lat.md/validity.md#Authority evidence`, :79-83), but it is still a published liveness claim that a reader would trust.

## What works

- The actual persistence contract is sound and fully live: one serialization feeds both the stored bytes and the SHA-256 digest, key order is canonical, and every snapshot read re-derives the hash before trusting the row.
- Reloaded state is validated, just not by `parseCanonicalEnvelope`: `parseSnapshotRow` -> `parsePersistedState` -> hash compare -> `assertStateInvariants` (see stage 5).
- `canonicalStringify` itself rejects the unstable shapes (non-finite/unsafe numbers, cycles, accessors, symbol keys, non-plain prototypes), so the serialization is a real guard even without an envelope type.

## What is broken or missing for an AI agent

1. **The canonical-envelope seam is production-dead (HUB-04).** `toCanonical`, `parseCanonicalEnvelope`, `encodeCanonical`, `hashCanonical`, `roundTripCanonical`, `toModelCanonical`, `hashModel`, `roundTripModel` and `encodeModel` have no live caller in `src/`. The prompt's rule is that a published helper with no caller is a defect to record. This one is documented as opt-in, so it is a documentation-versus-expectation defect rather than a runtime bug, but the authority map's "verified live" claim makes it worse than a neutral omission.
2. **`parseCanonicalEnvelope` would not validate reloaded state even if it were wired.** It checks the envelope metadata only; a payload of any shape passes. Using it at the read boundary without a payload validator would be weaker than today's path.
3. **The persistence boundary is not a typed-envelope exchange.** Anyone reading `state-model.md#Canonical envelopes` as "state crosses boundaries in validated envelopes" is misled; `state_json` is a bare state object.

## Fixes

- Correct `src/farmbench/validity/authority-map.ts`: either reclassify `toCanonical` as `advisory-no-caller` with the rationale "reached only through model-canonical, whose only callers are property tests", or delete the entry and drop it from `VERIFIED_LIVE_ENGINE_CALLS`.
- Either delete `state/canonical.ts` and `state/model-canonical.ts` (and the `StateModelMap` contract) or give them a real caller: make `parseSnapshotRow` decode a versioned envelope (`{version, kind:'farm-state', payload}`) and validate the payload with the hub. That would make the docs true, but it changes stored artifact shape, so a schema version bump and migration would be required.
- If the envelope stays opt-in, state in `state-model.md` and in the `authority-map` entry that no boundary uses it, and document the actual boundary chain (`parsePersistedState` -> digest -> hub) as the canonical read contract.
