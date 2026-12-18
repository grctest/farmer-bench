# Path 1 - Field hygiene

Claim under test: `stripPrivateArtifactFields` and
`assertPublicArtifactDisclosesNoSeed` must remove seeds and keys from public
artifacts.

Design basis: `lat.md/provenance-integrity.md#Manifest and result sealing`
(line 31: "Seed hygiene is enforced by stripPrivateArtifactFields, which drops
private keys and redacts credential-shaped values, and
assertPublicArtifactDisclosesNoSeed, which requires an explicit seed set and
scans for it; writeLeaderboard derives that set from the season manifest. Base
seeds are public commitments, so only effective seeds that are not also
committed base seeds are treated as secret.").

## Source evidence (source-verified)

- `PRIVATE_ARTIFACT_KEYS` (`src/farmbench/runner/results.ts:781`) is an exact,
  case-sensitive set: `seed`, `rawSeed`, `seasonSeed`, `rngState`,
  `privateSeed`, `apiKey`, `api_key`, `OPENROUTER_API_KEY`, `OPENCODE_API_KEY`.
- `stripPrivateArtifactFields` (`results.ts:794`) recurses arrays and plain
  objects, drops those exact keys, and runs `redactProviderText` on every
  string. `redactProviderText` (`src/farmbench/providers/types.ts:175`) removes
  `sk-or-`, `sk-ant-`, `ghp_` and `Bearer` shapes plus any caller-supplied
  secrets - but `stripPrivateArtifactFields` passes no secrets.
- `assertPublicArtifactDisclosesNoSeed` (`results.ts:818`) requires the `seeds`
  argument to be an array (`TypeError` otherwise, `:822-826`), canonicalizes
  the original and stripped values, and throws when:
  - a supplied seed appears raw, escaped or quoted in the stripped JSON
    (`:838-851`, `public artifact discloses N operator seed(s)`);
  - `original !== stripped` (`:852-854`, `public artifact contains private
    artifact fields`), i.e. any private key or provider-shaped token was
    present;
  - the value cannot be canonicalized (`:829-837`).
- Callers: `writeLeaderboard` (`results.ts:1511`) and `writeLeaderboardStrict`
  (`:1568`) pass manifest-derived secret seeds (`publicationSecretSeeds`,
  `:1464`); `validity/disclosure.ts:91,120` pass the season seed;
  `season/reports.ts:665` now passes `reportPublicationSeeds(options)`
  (`reports.ts:603`), and `season/cli.ts:315` supplies the attempts.
- `writeRunResultRecord` (`results.ts:962`) writes sealed result records under
  `results/<provider>/<model>/<run>.json` **without** calling either hygiene
  function. `modelSettingsJson` is an opaque string on the provenance schema
  (`results.ts:205`).

## Runtime probe (runtime-probed, Bun 1.4.5)

Scratch script: `/tmp/opencode/probe-hygiene.ts` (imports the pure functions
only).

| Input | Observed |
|---|---|
| `{seed, apiKey, nested:{rawSeed,seasonSeed,rngState}, rows:[{privateSeed}], text:'sk-or-... ghp_...'}` | all exact-case private keys and nested keys dropped; provider tokens replaced with `[REDACTED]` |
| `{Seed:'CAP-SEED', API_KEY:'CAP-KEY', token:'PLAIN-TOKEN'}` | all three survive unchanged |
| `assert({seed:'S'}, ['S'])` | throws `public artifact contains private artifact fields` |
| `assert({note:'value S here'}, ['S'])` | throws `public artifact discloses 1 operator seed(s)` |
| `assert({note:'value S here'}, [])` | passes silently |
| `assert({Seed:'S'}, [])` | passes silently |
| `assert({Seed:'S'}, ['S'])` | throws `discloses 1 operator seed(s)` (string scan catches it) |
| `assert({ok:1}, undefined)` | throws `public artifact seed check requires an explicit seed set` |

The same script also showed `createSealedRunResultRecord(...)` persists
`modelSettingsJson: "{\"apiKey\":\"sk-or-v1-LEAKEDSECRET\",\"maxTokens\":10}"`
and `verifySealedRunResultRecord` accepts it; `/tmp/opencode/probe-result-write.ts`
then wrote it through `writeRunResultRecord` to
`/tmp/fb-result-probe-*/results/~probe/~m/~r.json` and read the secret back from
disk.

## Observed state changes

None - both functions are pure transforms/checks. The writers either write the
artifact or refuse it; nothing is silently rewritten.

## Rejection codes

Plain `Error`/`TypeError` with the messages above. There is no structured
`ToolCode` because these are harness/publication APIs, not tools.

## Score effect

A leaked seed would break fairness (models could anticipate the seeded world),
so this gate protects rankability. A leaked credential is an operator security
issue. The check does not change NAV or the economic score directly.

## Verdict

**PASS WITH ISSUES.** Exact-case key stripping and provider-token redaction
work, and the seed-string scan rejects a known seed in any field. Two gaps
remain: (a) key matching is case-sensitive and configured secrets are not
threaded into the strip (`Seed`, `API_KEY`, `token` survive), and (b) the agent
can read effective seeds from `get_season_manifest` - see
[findings-and-fixes.md](findings-and-fixes.md) F2, F3, F4.
