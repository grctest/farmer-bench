# Stage 1 - Field hygiene

Provenance path: public artifact export -> `stripPrivateArtifactFields` ->
`assertPublicArtifactDisclosesNoSeed`.

Design intent: [[lat.md/provenance-integrity.md#Manifest and result sealing]]
- the public artifact is seed-free; disclosure permits a commitment, never the
seed.

## Source verification

- `PRIVATE_ARTIFACT_KEYS`
  ([[src/farmbench/runner/results.ts#stripPrivateArtifactFields]],
  results.ts:740-750) is a denylist: `seed`, `rawSeed`, `seasonSeed`,
  `rngState`, `privateSeed`, `apiKey`, `api_key`, `OPENROUTER_API_KEY`,
  `OPENCODE_API_KEY`.
- `stripPrivateArtifactFields` (results.ts:753-769) deep-copies, drops those
  keys at any depth, and runs `redactProviderText` on every string.
- `assertPublicArtifactDisclosesNoSeed` (results.ts:776-808) canonicalizes the
  original and the stripped copy, fails when they differ (a private field was
  present), fails when serialization throws, and fails when any supplied seed
  appears raw, inner-escaped or fully quoted in the stripped text.

## State effect (source-derived)

An artifact carrying `seed`/`apiKey` (or a supplied seed value anywhere) is
rejected before write; callers that need the cleaned form use the stripped
copy. Call sites: season/reports.ts:628 (no seed list),
validity/disclosure.ts:91 and :120 (explicit seed).

## Note (Low)

`baseSeed` is a real seed field written on manifests and result records
(season/attempt.ts:223, :290) and is collected as a secret at publication
(runner/results.ts:1379-1416), but it is not in `PRIVATE_ARTIFACT_KEYS`. A
caller that omits the explicit seed list - as season/reports.ts:628 does -
would not catch it. See F-39-4.

## Verdict

Effective. Runtime not re-probed.
