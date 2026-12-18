# 06 · Seed disclosure: `assertSeedDisclosure`, `promptParityGate`, V12

## What the docs say

`lat.md/validity.md#Publication gates` (line 11): "V12 is emitted when
disclosure evidence is supplied and `evaluateDisclosure` calls
`evaluateDisclosureGate` so seed commitment, prompt parity and the optional
profile-parity verifier are all recomputed." `lat.md/validity-evidence.md#Capabilities
and disclosure` (line 29) describes `assertSeedDisclosure` as verifying the
commitment and proving the seed is absent from every public artifact, and
`promptParityGate` as comparing two adapters' prompt windows.

`lat.md/season-workflows.md#Planning` (line 17) documents
`containsSeasonSeed` as detecting a leak in three forms.

## What the code does

`src/farmbench/validity/disclosure.ts`:

| Helper | Lines | Live callers |
| --- | --- | --- |
| `assertSeedDisclosure` | 78-100 | `evaluateDisclosureGate` only (plus `tests/unit/validity/scoring-validity.test.ts:309-317`) |
| `assertSeedDisclosureStrict` | 108-132 | `evaluateDisclosureGate` when `adapter !== undefined` (line 192) - and no caller ever supplies `adapter` |
| `buildSeedDisclosure` | 135-150 | tests only (`scoring-validity.test.ts:307`) |
| `promptParityGate` | 161-175 | `evaluateDisclosureGate` only |
| `evaluateDisclosureGate` | 177-201 | `evaluateDisclosure` in `src/farmbench/validity/gates.ts:681` |
| `writeLeaderboardStrict` (re-export) | 26 | nobody (`src/farmbench/runner/results.ts:1557-1568` has no caller) |

`evaluateValidityGates` emits V12 only when `evidence.disclosure` is supplied
(`gates.ts:590-601`). `MANDATORY_GATE_IDS` excludes V12 (`gates.ts:325-336`);
only `STRICT_RELEASE_GATE_IDS` includes it (`gates.ts:340-354`), and the strict
profile is enforced only by `farmbench validity/publish`
(`src/farmbench/cli.ts:275-285`). `ValidityVerifiers` has **no** disclosure
verifier (`gates.ts:131-162`) - the evidence is "recomputed" only from the
caller-supplied `input`, `first` and `second`.

## What works

- `evaluateDisclosureGate` does recompute the commitment with
  `verifySeasonSeed` and scans every supplied artifact
  (`disclosure.ts:177-201`).
- `assertSeedDisclosureStrict` fails closed on an empty seed or empty artifact
  list and counts validated artifacts (`disclosure.ts:108-132`).
- The season CLI attaches commitment metadata (`seasonSeedCommitmentRecord`,
  `commitmentCrosswalk`) to its envelope without publishing the seed
  (`src/farmbench/season/cli.ts:194,341`, imported at 39-42).
- Leaderboard writes do check committed effective seeds when a season manifest
  is present (`src/farmbench/runner/results.ts:1479-1511,1557-1568`).

## What is broken or missing

1. **No release step produces disclosure evidence** (H-4). `scripts/release.ts`
   runs `validity:gates --collect` and `publish`; neither generates a
   `disclosure` section. The `--collect` base normalizer does not even accept a
   `disclosure` key (`scripts/validity-gates.ts:435-509`), so the release's
   collect path cannot carry V12 evidence at all. A leaked season seed or a
   broken commitment is never a release blocker.
2. **V12 is self-attested** (H-4). With no verifier hook, an evidence file can
   claim any commitment/parity transcripts; `promptParityGate` only requires
   `compared > 0` and identical arrays pass.
3. **`assertSeedDisclosure` passes with zero artifacts** (M-6): `publicArtifacts: []`
   yields `artifactsScanned: 0, seedAbsent: true, pass: true` (only the
   commitment is checked). The strict variant that forbids this is unreachable
   because V12 never passes the `adapter` argument (`gates.ts:681-685`).
4. **`buildSeedDisclosure` and `writeLeaderboardStrict` have no production
   caller** (L-2). The helper-caller release gate only inspects files whose
   names contain "helper" (`scripts/check-helper-callers.ts:22-25`), so
   `disclosure.ts` is not covered.
5. **`containsSeasonSeed` returns `false` for cyclic payloads** (L-4) instead of
   failing closed (`src/farmbench/engine/season-seed.ts:62-70`). Direct callers
   would treat an uninspectable artifact as clean; `assertPublicArtifactDisclosesNoSeed`
   does throw on unserializable artifacts (`src/farmbench/runner/results.ts:818-855`),
   so the gate path is protected but the helper's own contract is not.
6. **Leaderboard seed checking is optional by construction** (L-5):
   `publicationSecretSeeds(undefined)` returns `[]`
   (`results.ts:1464-1477`), so `writeLeaderboard` without a season id scans no
   seed; base seeds are deliberately excluded.

## Fixes

- Add a release step that produces V12 evidence from the real season:
  `buildSeedDisclosure(seasonSeed, salt)` for the commitment, the sealed
  manifest and every published artifact (`report.json`, leaderboard, archives)
  as `publicArtifacts`, and two adapter transcript windows for parity. Wire it
  into `RELEASE_COMMANDS` before `validity-publish`.
- Add `verifyDisclosure` to `ValidityVerifiers` and supply it from
  `createProductionVerifiers` (operator seed from `--season-seed`, artifacts
  from the run directory), so V12 is recomputed rather than trusted.
- Make V12 mandatory (or at least always emitted) on the publication path, and
  make `assertSeedDisclosure` require at least one artifact (or call the strict
  variant) so an empty scan cannot pass.
- Extend `check-helper-callers.ts` to exported functions in `validity/` (or add
  `buildSeedDisclosure`/`writeLeaderboardStrict` to the unused-exports
  baseline explicitly) so an unwired disclosure helper is visible.
- Make `containsSeasonSeed` throw or return `true` for uninspectable payloads,
  matching `assertPublicArtifactDisclosesNoSeed`'s fail-closed stance.
