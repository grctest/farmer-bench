# Stage 4 - Canonical envelope construction

Are canonical envelopes built and validated at boundaries, tracing `toCanonical` and `parseCanonicalEnvelope`?

## What works

- The committed persistence contract is `canonicalStringify`/`canonicalHash`/`sha256HexUtf8` (`src/farmbench/core/canonical.ts`), used by snapshot writes and reads (`src/farmbench/persistence/snapshot-storage.ts:335`, `parseSnapshotRow`) and by run manifests (`run-manifest.ts:62`). This is the path that actually protects the persisted boundary, and it is live.
- `toCanonical` (`src/farmbench/engine/state/canonical.ts:17-22`) is correct and guarded: it rejects an empty `kind`. `parseCanonicalEnvelope` (`canonical.ts:35-60`) validates the version, non-empty kind and payload presence before returning.

## What is missing

- `F-07`: `toCanonical`, `encodeCanonical`, `hashCanonical`, `parseCanonicalEnvelope` and `roundTripCanonical` have **no production caller**. The only non-test consumers are each other and `src/farmbench/engine/state/model-canonical.ts:53-77`, whose own only callers are property tests (`lat.md/state-model.md#Model canonicalization`). Reloaded state does not pass through `parseCanonicalEnvelope`; it passes through `parsePersistedState` + hash verification + `assertStateInvariants` (stage 5).
- `src/farmbench/validity/authority-map.ts:120-124,166` registers `toCanonical` in the authority map, which keeps the helper documented but does not make it live.

This is a documented opt-in seam (`lat.md/state-model.md#Canonical envelopes`: "no production seam currently calls them ... do not read the persistence boundary as a typed-envelope exchange"), so it is not a persistence defect - but under this prompt's rule ("a published helper with no caller ... is a finding") it is recorded as a Low finding: either wire the typed envelope into a boundary or mark the module `@intentional-unwired` like `executeCommand`.

## Exact fix

Either (a) delete/`@intentional-unwired`-annotate the envelope codec and keep `core/canonical.ts` as the sole contract, or (b) use `parseCanonicalEnvelope` in one real boundary (e.g. the snapshot row decode) so the version/kind check is not dead code. Do not add a second serialization authority at persistence.

## Verdict

Documented opt-in helper set with no production caller; persistence itself is canonical and hashed correctly.
