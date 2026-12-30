# 02 — Canonical hash: is `canonicalHash` the single deterministic serialization source?

## Contract

`lat.md/provenance-integrity.md#Canonical hashing` requires canonical JSON plus SHA-256 to give stable identity independent of key order or locale, with a `farmbench-canonical-json-vN` prefix and NUL separator, rejecting unstable values. `lat.md/design-decisions` (via the `@lat` comment at `canonical.ts:64`) pins determinism first.

## Source trace

- `src/farmbench/core/canonical.ts#canonicalStringify` encodes plain objects with UTF-16 key sorting (`compareCodeUnits`), normalises `-0` to `0`, type-tags `Map`/`Set`, and rejects `NaN`/`Infinity`, unsafe integers, cycles, symbol keys, accessor properties, non-plain prototypes and the reserved `$farmbenchType` tag.
- `src/farmbench/core/canonical.ts#canonicalHash` (`canonical.ts:68`) is the only public path that builds the domain prefix: `hashCanonicalBody` (`canonical.ts:52`) hashes `farmbench-canonical-json-v${CANONICAL_VERSION}\0${body}` with `sha256HexUtf8`.
- `canonicalHashCached` (`canonical.ts:81`) builds the same prefix through `canonicalStringifyCached`; it is marked `@intentional-unwired` ("no production caller: facade.stateHash hashes the uncached path") and is kept for tests/benchmarks.
- `src/farmbench/validity/state-identity.ts` is the crosswalk between the canonical digest and the raw SHA-256 family (`STATE_HASH_SURFACES`).
- Live callers include `facade.stateHash` (`facade.ts:448`), `facade.assemblyOptionsDigest` (`facade.ts:50`), `run-manifest.ts:97,154`, archive root hashing and dispatcher idempotency keys (146 occurrences in `src/`).

## Probe evidence (`runtime-probed`, seed 1)

- `canonicalHash({b:1,a:{y:2,x:3}}) === canonicalHash({a:{x:3,y:2},b:1})` → `true`.
- `canonicalHash({v:-0}) === canonicalHash({v:0})` → `true`.
- `canonicalHashCached(state) === canonicalHash(state)` and `canonicalStringifyCached(state) === canonicalStringify(state)` → `true`.
- Rejects `NaN` ("Canonical JSON does not allow non-finite numbers"), `MAX_SAFE_INTEGER+1` ("must be safe integers") and a cyclic object ("does not allow circular references").
- Domain separation: `canonicalHash(state) = 2fd19c9d…`, while `sha256HexUtf8(canonicalStringify(state)) = c328fa5a…`; `canonicalHash(state) !== canonicalHash(body)`.
- `stateIdentity(state)` returns `canonical = 2fd19c9d…`, `rawSha256 = c328fa5a…`, matching the two documented families.

## What works / what is broken

- **Works:** one deterministic serialization feeds every canonical digest; the cache path is bit-identical and deliberately unwired.
- **No defect found** on this stage. The only nuance is the deliberate coexistence of two hash families, documented in `state-identity.ts` (see F4 for the agent-facing exposure gap).

## Fix

None required for the hash core. (Optional: expose `stateHashFamily` alongside the observation hash to remove the cross-family trap — F4.)

