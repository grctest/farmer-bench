# Stage 7 - Seed-disclosure probe

Feed a public artifact containing a seed to
`assertPublicArtifactDisclosesNoSeed`: is it rejected?

## The implementation

`src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed`
(818-855):

1. Requires an explicit array `seeds` (822-826) - but accepts `[]`.
2. Serializes the artifact twice: once through
   `stripPrivateArtifactFields` and once raw (827-837).
3. For each non-empty seed, rejects if the stripped canonical string contains
   the raw seed, its JSON-escaped inner form, or its quoted form (838-846).
4. Rejects if stripping changed anything: `original !== stripped` throws
   `public artifact contains private artifact fields` (852-854).

`#stripPrivateArtifactFields` (794-810) recursively drops keys in
`PRIVATE_ARTIFACT_KEYS` (`seed`, `rawSeed`, `seasonSeed`, `rngState`,
`privateSeed`, and three credential names, 781-791) and runs
`redactProviderText` over every string.

## Probe cases (static outcomes from the code)

| Artifact | `seeds` | Predicted result | Reason |
|---|---|---|---|
| `{note: 'harvested under 1:replicate:2'}` | `['1:replicate:2']` | **rejected**: `public artifact discloses 1 operator seed(s)` | substring in stripped canonical JSON |
| `{meta: {seed: '1:replicate:2'}}` | `['1:replicate:2']` | **rejected**: `public artifact contains private artifact fields` | key stripped, so `original !== stripped` |
| `{baseSeed: '1:replicate:2'}` | `['1:replicate:2']` | **rejected**: seed disclosed | `baseSeed` is not a private key and the scan sees it |
| `{note: 'clean report'}` | `[]` | **accepted** | nothing to scan for |
| `{seed: 'abc'}` | `[]` | **rejected**: private artifact fields | key stripped even with no seed list |
| `{navCents: 12345}` | `['2']` | **rejected**: false positive | raw substring `2` occurs in the number |
| `{note: 'x'}` | `['']` | **accepted** | empty seed skipped |
| unserializable (circular / BigInt) | any | **rejected** | wrapped serialization error (832-837) |

So the assertion does catch a genuine leak in a string value or under a
private key name, and it fails closed on unserializable input. It does **not**
catch a seed when the caller supplies an empty seed set, and it can reject a
clean artifact when a seed is a short numeric string.

## Live callers

- `results.ts#writeLeaderboard` (1504-1540) - called by the leaderboard CLI
  (`src/farmbench/cli/commands/leaderboard.ts` 67) and the season CLI
  (`src/farmbench/season/cli.ts` 319).
- `results.ts#writeLeaderboardStrict` (1557-1597) - re-exported by
  `src/farmbench/validity/disclosure.ts` (24-27), **no production caller**.
- `src/farmbench/season/reports.ts#writeSeasonReport` (624-671, assertion at
  665-668) - season CLI passes attempts (315-317), so effective seeds are known.
- `src/farmbench/validity/disclosure.ts#assertSeedDisclosure` (78-100) and
  `#assertSeedDisclosureStrict` (108-132), reached through
  `#evaluateDisclosureGate` (177-201) from
  `src/farmbench/validity/gates.ts#evaluateDisclosure` (670-710, V12).

## What works

- The core scan handles raw, escaped and quoted seed forms, including nested
  objects and arrays.
- `writeSeasonReport` receives attempt seeds from the season CLI, so the scan
  is meaningful there.
- V12 turns a thrown leak into `pass: false` with an evidence string
  (`gates.ts` 680-690) instead of crashing the gate evaluation.

## What is broken or missing

- **SP-10 (Medium)**: `results.ts#committedPublicationSeeds` (1479-1501)
  returns `[]` when the season manifest is missing (it deliberately swallows
  `ENOENT`). `writeLeaderboard` then calls the assertion with no seeds. The
  strict pair (`#commitPublicationSeedsStrict` 1542-1555,
  `#writeLeaderboardStrict` 1557-1597) has no production caller.
- **SP-11 (Medium)**: `get_season_manifest`
  (`src/farmbench/tools/registry/foundation.ts#invokeE2` 1044-1060) returns raw
  attempt manifests containing `seed` and `baseSeed`; `publicationSecretSeeds`
  classifies replicate effective seeds as secret, and no
  `stripPrivateArtifactFields` runs on tool output.
- **SP-15 (Low)**: in `assertSeedDisclosure`, `seedAbsent` can never be false
  when the function returns, because `assertPublicArtifactDisclosesNoSeed`
  throws first (89-93). The field is always true.
- **SP-16 (Low)**: substring matching for short seeds produces false positives
  (table above), which fails closed but blocks legitimate publication.
- **SP-17 (Low)**: V12 is conditional and not in `MANDATORY_GATE_IDS`
  (`gates.ts` 325-336); a library caller using the default publication profile
  and omitting `disclosure` publishes with no seed-disclosure gate. The CLI
  passes `strict` by default (`src/farmbench/cli.ts` 275-286), which mitigates.

## Fixes

1. In `writeLeaderboard`, when a season id is supplied, require a sealed
   manifest and fail closed if it is missing (use `commitPublicationSeedsStrict`);
   either delete `writeLeaderboardStrict` or route the CLI through it.
2. Redact `seed` from `get_season_manifest` output (project through
   `manifestsToResultRecords` or an explicit seed-free view) and read the
   session data directory from the tool context instead of `loadSettings()`.
3. For seeds shorter than, say, 8 characters, match only quoted JSON string
   values or typed seed fields rather than arbitrary substrings.
4. Remove `seedAbsent` from the report or make it a real per-artifact outcome.
5. Make V12 mandatory whenever a season seed commitment is present, or default
   `evaluatePublicationGate` to the strict profile.
