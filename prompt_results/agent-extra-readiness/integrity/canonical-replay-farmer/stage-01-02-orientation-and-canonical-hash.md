# Stages 1-2 - Orientation and canonical hash

Lens: does the agent see the canonical state hash before and after actions, and is there one
deterministic serialization feeding it?

## Stage 1 - Orientation

**What the agent sees.** Every tool envelope carries `stateHash`, `navCents` and
`availableTools` (`src/farmbench/runner/dispatcher.ts:320-344`, built by `envelope` at
`dispatcher.ts:682-`). `get_observation` adds round telemetry
(`dispatcher.ts:1561-1568`). The envelope hash is `envelopeStateHash`
(`dispatcher.ts:648-652`), documented as byte-identical to `stateHash`
(`dispatcher.ts:644-647`).

**Verdict.** Works: the agent can read the state hash before and after each call. The
duplication of the hash formula is CR-03.

## Stage 2 - Canonical hash

**What the code does.** `src/farmbench/core/canonical.ts#canonicalHash` is:

```
sha256(UTF8('farmbench-canonical-json-v${CANONICAL_VERSION}\0' + canonicalStringify(value)))
```

(`canonical.ts:56-64`), with `CANONICAL_VERSION = 1` (`:8`). `canonicalStringify` encodes with
UTF-16 code-unit key ordering (`compareCodeUnits`, `:213-`) and strict JSON semantics, so
insertion order never changes a digest. `canonicalStringifyCached` is the memoized variant
(`:39-49`), used by `src/farmbench/runner/reflection.ts:59`.

**Live callers of `canonicalHash`.** `stateHash` (`facade.ts:448`), `writeRunManifest`
(`run-manifest.ts:64`), `verifyRunManifest` (`:114`), `hashCatalogBundle`
(`catalog/loader.ts:422`), `hashCatalogProvenance` (`loader.ts:332`), archive verification
(`persistence/archive.ts:256`), envelope hashing elsewhere (`dispatcher.ts:907`, `1069`), and
others. It is the single serialization source; there is no second encoder in `src/farmbench`
(grep for `farmbench-canonical-json` finds only `canonical.ts`, the duplicated envelope hash and
a publication digest scheme constant).

**Verdict.** Works. No finding.

**Dead surface (CR-02).** `canonicalHashCached` (`canonical.ts:72-77`) has no production caller
- only `tests/unit/zz-todo-v3-contracts.test.ts:1060-1084` - while `lat.md/persistence.md:31`
says `stateHash`'s "identity-keyed subtree cache stays valid". The doc describes a cached path
that `stateHash` does not use.
