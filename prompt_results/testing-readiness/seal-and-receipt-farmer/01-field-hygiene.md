# Path 1 - Field hygiene

Claim under test: `stripPrivateArtifactFields` and
`assertPublicArtifactDisclosesNoSeed` must remove seeds and keys
(`lat.md/provenance-integrity.md#Manifest and result sealing`).

## Source evidence (source-verified)

- `PRIVATE_ARTIFACT_KEYS` (`src/farmbench/runner/results.ts:740`) is a Set
  containing `seed`, `rawSeed`, `seasonSeed`, `rngState`, `privateSeed`,
  `apiKey`, `api_key`, `OPENROUTER_API_KEY`.
- `stripPrivateArtifactFields` (`:753`) recurses arrays and plain objects,
  drops private keys, and runs `redactProviderText` on every string, which
  removes `sk-or-`, `sk-ant-`, `ghp_` and Bearer token shapes plus configured
  secrets.
- `assertPublicArtifactDisclosesNoSeed` (`:777`) canonicalizes both the
  original and the stripped value. It throws when serialization fails, when a
  supplied seed appears in raw, escaped or quoted form in the stripped value,
  or when `original !== stripped` (any private field present).
- Callers: `writeLeaderboard` (`results.ts:1410`) collects committed
  publication seeds and passes them; `src/farmbench/validity/disclosure.ts:91,120`
  passes the seed; `src/farmbench/season/reports.ts:633` passes **none**.

## Observed state changes

None - pure transforms; the writer writes the stripped/validated artifact.

## Rejection codes

`Error` with 'public artifact discloses N operator seed(s)' or 'public artifact
contains private artifact fields'; `commitPublicationSeedsStrict` refuses an
uncommitted seed set.

## Score effect

A leaked seed would break fairness (V1/V12), so this gate protects rankability.

## Verdict

PASS on key stripping (source-verified); the seed-string scan is caller-dependent
(finding F1).
