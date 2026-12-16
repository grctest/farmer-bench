# Stage 2 - Drift detection

## Change `rulesHash` or `scoringHash` in provenance: does `detectAdapterDrift` flag a new-entry requirement?

**Yes (source-verified).** `detectAdapterDrift` (bundles.ts:86-116) validates
both provenance records and compares six dimensions:

| Dimension | Fields |
|---|---|
| provider | `provider` |
| model | `modelKey` |
| settings | `modelSettingsJson`, `engineBuildHash`, `cliRunnerIdentity` |
| rules | `rulesHash` |
| catalogs | `catalogHash` |
| scoring | `scoringHash` |

`requiresNewEntry` is true if any dimension changed (108-115).

## Live callers

- `assertSameAdapterEntry` (bundles.ts:118-128), which also compares
  `adapterConfigDigest`.
- `assertSameAdapterEntry` is called by
  `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` (disclosure.ts:191)
  when an adapter pair is supplied - i.e. only in V12's adapter branch - and is
  re-exported from disclosure.ts.
- V12 evidence is never produced by any release step (see the V9 audit), so in
  practice this drift check decides nothing in a release.

## Where drift is checked elsewhere

`src/farmbench/season/reports.ts#assertNoAdapterDrift` (reports.ts:277-301) is a
separate local check run by `buildSeasonLeaderboard` unless the audit view is
requested. It hashes `{provider, modelKey, promptTemplateHash, modelSettings,
stance, inspectionProbability}` per model and throws if one model has more than
one identity. It does **not** include `rulesHash`, `catalogHash` or
`scoringHash`, so a mid-season rules/scoring change is not caught there.
