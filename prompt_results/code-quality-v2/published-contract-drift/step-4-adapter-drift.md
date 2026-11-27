# Step 4 — Adapter drift

**Source-verified**: `src/farmbench/validity/bundles.ts#detectAdapterDrift` (lines 85-114) validates both provenance records and compares six dimensions: provider, modelKey, `modelSettingsJson`/`engineBuildHash`/`cliRunnerIdentity` (settingsChanged), `rulesHash`, `catalogHash`, `scoringHash`. It returns `requiresNewEntry` as the OR of all six.

`lat.md/validity-evidence.md#Archive and drift comparison` states this "forces a separate leaderboard row rather than a silent cross-model merge".

## Wiring gap (source-verified)

A project-wide grep for `detectAdapterDrift` finds:

```
src/farmbench/validity/bundles.ts:85   (definition)
tests/unit/validity/scoring-validity.test.ts:39,412,572   (test usage)
```

**No production caller.** `runner/results.ts#buildLeaderboard` (lines 965-1010) groups records by `JSON.stringify([record.provider, record.modelKey])` only; it validates season id, rankability and duplicate run ids, but never compares provenance, rules hash, catalog hash, scoring hash, or model settings. Two runs from the same provider/model but different rulesets or engine builds can therefore land in one leaderboard group.

## Consequence

The drift detector is correct and tested but inert in the published path. The published claim that drift "forces a separate leaderboard row" is aspirational. This is a gate-coverage finding, not evidence of current contaminated data — `bun run reference:check` passes and no mixed-provenance artifact was inspected.

## Proposed fix

In `runner/results.ts#buildLeaderboard`, before grouping by `[provider, modelKey]`, compare each record's optional sealed `provenance` (and fingerprint) against the first record's using `detectAdapterDrift`; throw when `requiresNewEntry` is true, or partition into separate rows. Because some records legitimately have no provenance, define the fail-closed policy explicitly (reject mixing provenance-less records with provenance-bearing ones rather than silently merging). Update `lat.md/validity-evidence.md#Archive and drift comparison` to match the chosen policy. Add a leaderboard test mirroring `scoring-validity.test.ts:412`.
