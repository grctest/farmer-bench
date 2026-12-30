# Field hygiene

## Scope

`stripPrivateArtifactFields` and `assertPublicArtifactDisclosesNoSeed` must
remove seeds and keys before an artifact becomes public.

## Docs and source

- `lat.md/provenance-integrity.md#Manifest and result sealing` — name-based
  stripping with a manifest-derived value-shape scan, failing closed when the
  seed set cannot be derived.
- `lat.md/provenance-integrity.md#Canonical hashing` — canonical text is the
  scan surface.
- `src/farmbench/runner/results.ts#stripPrivateArtifactFields` (`:806`),
  `#PRIVATE_ARTIFACT_KEYS` (`:793`)
- `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` (`:832`)
- `src/farmbench/runner/results.ts#committedPublicationSeeds` (`:1588`),
  `#writeLeaderboard` (`:1615`)
- `src/farmbench/providers/types.ts#redactProviderText` (`:175`)
- `src/farmbench/runner/results.ts#validateRunResultRecord` (`:469`)

## Runtime probe (seed 1)

`stripPrivateArtifactFields` on a nested payload:

- input keys `seed`, `apiKey`, nested `apiKey`, `list[0].rawSeed` — all removed
  (`topSeedKeyPresent: false`, `topApiKeyPresent: false`).
- the surviving `keep: "yes"` field is untouched; the string
  `Bearer abc.def-ghi` becomes `Bearer [REDACTED]` through `redactProviderText`.

`assertPublicArtifactDisclosesNoSeed` observations:

| Input | Outcome |
|---|---|
| `{ ok: 1, note: "nothing secret" }`, seeds `["PROBE-SEED-123"]` | accepted |
| `{ payload: { plant: "PROBE-SEED-123" } }` (unknown key) | threw `public artifact discloses 1 operator seed(s)` |
| `{ note: "planted with PROBE-SEED-123" }` (free text) | threw `public artifact discloses 1 operator seed(s)` |
| `{ seed: "PROBE-SEED-123" }` | threw `public artifact contains private artifact fields` |
| `{ apiKey: "some-key" }` | threw `public artifact contains private artifact fields` |
| `{ seed: "PROBE-SEED-123" }` with `seeds: []` | threw `public artifact contains private artifact fields` |
| non-array `seeds` argument | threw `public artifact seed check requires an explicit seed set` |

Adding a `seed` field to a score card was refused before any write:
`validateRunResultRecord` and `writeRunResultRecord` both threw
`Invalid run result record: / must NOT have additional properties`.

## Observed state / score effects

None. Both helpers are pure and rejected artifacts never reach `writeRunResultRecord`
or a leaderboard file; no state, cash or score changed during this probe.

## Verdict

**Pass.** Name-based stripping removes private keys, credential-shaped strings
are redacted, and the value-shape guard fails closed for leaked seed values even
under unknown keys or in free text. The result schema separately refuses a
`seed` field on a score card.

Evidence class: `runtime-probed`.
