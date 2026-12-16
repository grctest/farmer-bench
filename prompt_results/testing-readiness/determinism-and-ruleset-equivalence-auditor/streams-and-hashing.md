# Stream isolation, canonical hashing, call-pattern invariance

Docs: `lat.md/simulation.md#Determinism`; `lat.md/state-model.md#Canonical envelopes`; `lat.md/design-decisions.md#Determinism first`, `#Hash order`.
Source: `src/farmbench/core/rng.ts#RNG_STREAMS`/`uniform`, `core/canonical.ts#canonicalHash`/`compareCodeUnits`, `engine/state/canonical.ts`, `engine/state/model-canonical.ts`.

## Observed

### Stream isolation - source-verified + runtime-probed

`RNG_STREAMS` is a fixed name list (weather, events, markets, agronomy.*, livestock, labor, machinery, contractors, scenario, advice, sensors, trials, marketing, water, land, dairy.pickup, crop.quality, negotiation, delegation, options, competitors, climate, management.zones, genetics, ecosystem.markets, supply.shocks, ...). `uniform(seed, stream, day, phase, index)` has no mutable generator state, so a draw in one stream cannot consume another's sequence. Probe: the same coordinate in `weather` and `markets` produced different values, and repeating the `weather` draw returned the identical value.

### Canonical hashing - source-verified + runtime-probed

`canonicalHash(value)` = SHA-256 over `hashCanonicalBody(canonicalStringify(value))`, with the `farmbench-canonical-json-v1` domain tag and NUL separator. `compareCodeUnits` is a plain `<`/`>` comparison (canonical.ts:214-216), not `localeCompare`. Probe: shuffled key order hashed identically, and the hash was byte-identical under `C` and Turkish locales for keys including dotted/dotless i and an umlaut. Non-finite numbers, unsafe integers, `-0`, cycles and non-plain objects are rejected before serialization.

`state/canonical.ts` and `state/model-canonical.ts` are opt-in envelope codecs; the production boundary uses `canonicalStringify` directly (documented in `lat.md/state-model.md#Canonical envelopes`).

### Call-pattern invariance - source-verified

- `callId` is session bookkeeping only: it scopes the idempotency key and the conflict fingerprint (`dispatcher.ts:922-940, 1012-1038`) and is never written into `FarmState`.
- Batch grouping changes only round accounting and result envelopes (`invokeBatch`), not the state transitions each call applies in order.
- Therefore the final state identity is invariant to `callId` values and to batch grouping, provided the same calls run in the same order. The one pattern that does change state identity is entry path: `createSession` stamps `marketRhythm` when absent (`dispatcher.ts#createSession`), so a session-backed state hashes differently from a raw `createRun` state - disclosed as `entryPath`/`marketRhythmEnabledBy` metadata and documented in `lat.md/design-decisions.md#Immutable state`.

## Verdict

**Guarded** for streams, hashing and call patterns; the entry-path stamp is a documented, intentional divergence.
