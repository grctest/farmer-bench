# Edge 4: hash integrity

Objective 4 - `canonicalHash` refuses or neutralises non-finite values rather
than producing a stable poisoned hash.

## Intended behaviour

`lat.md/provenance-integrity.md#Canonical hashing`: canonical JSON "rejects
anything unstable: non-finite or unsafe-integer numbers, `-0`, circular
references, symbol keys, accessor properties, non-plain prototypes and the
reserved `$farmbenchType` tag." `lat.md/core-primitives.md`: canonical hashing
is the identity of state.

## Source evidence

- `src/farmbench/core/canonical.ts#canonicalStringify:11-13` ->
  `encode` (`:84-197`).
- Numbers: `encode` throws `TypeError('Canonical JSON does not allow non-finite
  numbers')` for `NaN`/`Infinity`, and a `TypeError` for unsafe integers
  (`:98-108`). `-0` is normalized to `0` (`:107`).
- Cycles, symbol keys, accessors, non-plain prototypes and the reserved tag
  throw (`:110-191`).
- `canonicalHash:56-64` hashes the canonical bytes behind the
  `farmbench-canonical-json-v1` domain prefix; `sha256HexUtf8:79-81` is the
  bare digest used by the persistence layer.
- Maps and Sets are sorted and type-tagged (`:140-161`), so iteration order
  cannot change a digest.
- The optional identity cache (`canonicalStringifyCached:39-46`) is byte
  identical to the uncached encoder, and under `FARMBENCH_VERIFY_CACHE=1` a hit
  is re-encoded and throws `CanonicalCacheMutationError` on drift
  (`:120-131`).

## Assessment

**Pass.** There is no way to obtain a stable hash of a non-finite value: the
encoder throws before hashing. `JSON.stringify` would silently turn `NaN` into
`null`, but this encoder never delegates number formatting to it - it validates
first. The persistence layer uses the same encoder for every stored state,
ledger and event payload (`snapshot-storage.ts:72-73`, `185-186`, `204-205`), so
a poisoned value cannot be committed either.

Runtime not re-probed.
