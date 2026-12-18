# Stream isolation, canonical hashing, call-pattern invariance

Docs: `lat.md/simulation.md#Determinism`, `lat.md/state-model.md#Canonical envelopes`,
`lat.md/design-decisions.md#Determinism first`, `#Hash order`.
Source: `src/farmbench/core/rng.ts#RNG_STREAMS`/`#uniform`,
`src/farmbench/core/canonical.ts#canonicalHash`/`#compareCodeUnits`,
`src/farmbench/engine/state/canonical.ts`, `src/farmbench/engine/state/model-canonical.ts`,
`src/farmbench/runner/dispatcher.ts#createSession`.

## Stream isolation - runtime-probed

`RNG_STREAMS` (`src/farmbench/core/rng.ts:9`) now lists **78** unique stream
names (weather, markets, agronomy.*, spray.*, grid.*, ...). `uniform(seed, stream,
day, phase, index)` has no mutable generator state: the domain/seed/stream prefix
is framed and hashed with the day/phase/index suffix (`prefixBytes`,
`drawUniform`). Probe on seed `1`:

- `uniform('1','weather',10,'morning',0)` = `0.27389751860584044`
- `uniform('1','markets',10,'morning',0)` = `0.9228079964838791`
- after drawing 10,000 unrelated weather values: weather repeat = identical,
  markets = identical.

A draw in one stream cannot consume another's sequence, and a domain change
cannot perturb a different domain's draws. This is the structural basis for the
"change weather, keep markets" metamorphic claim.

## Canonical hashing - runtime-probed

`canonicalHash(value)` = SHA-256 over `hashCanonicalBody(canonicalStringify(value))`
with the `farmbench-canonical-json-v1` domain tag. `compareCodeUnits`
(`src/farmbench/core/canonical.ts:214-216`) is plain `<`/`>` on UTF-16 code
units, never `localeCompare`. Probe with a nested object holding `I`, `i`, `ı`,
`ä`:

- shuffled key insertion order hashed identically: `491ac437...16f094`;
- the same script under `LC_ALL=C` and `LC_ALL=tr_TR.UTF-8` produced identical
  output, including both 4-phase session state hashes.

Locale caveat: this image has no `tr_TR` locale installed, so the Turkish run
proves Bun's process behavior under that environment variable rather than a
glibc case-folding switch. The primary evidence is source-level: ordering never
calls `localeCompare` on a hashed path.

`state/canonical.ts#toCanonical` and `model-canonical.ts#toModelCanonical` remain
opt-in envelope codecs (property tests are their only callers), as documented in
`lat.md/state-model.md#Canonical envelopes`; the production boundary hashes
`canonicalStringify(state)` directly.

## Call-pattern invariance - runtime-probed

Four phase advances through the dispatcher on seed `1`, each preceded by
`get_observation`, in three patterns:

| Pattern | Final state hash |
|---|---|
| plain, no `callId` | `de4976ff...e9e792` |
| unique `callId` per call | `de4976ff...e9e792` |
| batched `[get_observation, end_phase]` per phase | `de4976ff...e9e792` |

`callId` scopes the idempotency key and conflict fingerprint
(`src/farmbench/runner/dispatcher.ts:921-940, 1001-1038`) and is never written
into `FarmState`; batch grouping changes only round accounting. Same ordered
calls therefore converge to the same state identity.

## Entry path is an intentional identity difference - runtime-probed

A raw `createRun` + `endPhase` run and a `createSession` + `end_phase` run of the
same seed/calls differ:

- raw after 4 phases: `a7083315...70df94d`
- session after 4 phases: `de4976ff...e9e792`

After deleting `extendedSystems.marketRhythm` from both states, both hash to
`a7083315...70df94d` - the stamp is the only difference. `createSession` calls
`enableMarketRhythm` when the seam is absent and records
`marketRhythmEnabledBy: 'createSession'` / `entryPath: 'session'`
(`src/farmbench/runner/dispatcher.ts:418-423`), documented in
`lat.md/design-decisions.md#Immutable state`. An auditor must compare like entry
paths, not raw vs session state.

## Verdict

**Guarded** for streams, hashing and call patterns. The entry-path stamp is
documented and now proven to be the sole divergence.
