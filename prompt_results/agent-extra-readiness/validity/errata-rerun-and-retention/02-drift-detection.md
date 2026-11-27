# Stage 2 — Drift detection

Intent: change `rulesHash`/`scoringHash` in provenance and see whether a new-entry requirement is flagged.

## Source trace (source-verified)

`src/farmbench/validity/bundles.ts#detectAdapterDrift:85-115` validates both `ResultProvenance` records via `validateResultProvenance` (`runner/results.ts:508`), then compares provider, modelKey, settings (modelSettingsJson/engineBuildHash/cliRunnerIdentity), rulesHash, catalogHash and scoringHash; `requiresNewEntry` is the OR of all six.

## Probe actually run (runtime-probed)

Inline `bun -e` with a valid provenance record (`horizonDays:365, seasonCommitment:'sc', bundleHash:'b'` plus the six compared fields):
- identical → all flags false, `requiresNewEntry:false`
- `rulesHash: 'r2'` → `rulesChanged:true, requiresNewEntry:true`
- `scoringHash: 's2'` → `scoringChanged:true, requiresNewEntry:true`

## Caller chain (source-verified)
Repo grep: `detectAdapterDrift` appears only at its definition (`bundles.ts:85`) and in `tests/unit/validity/scoring-validity.test.ts:39,412,572`. No `season/reports.ts`, `cli/commands/leaderboard.ts`, `scripts/release.ts` or `scripts/validity-gates.ts` caller.

## Verdict
The detector works; the enforcement seam is dead. A rule/scoring change can leave an old leaderboard row in place silently.

## Fix
In `season/reports.ts#buildSeasonLeaderboard:109-130`, compare each manifest's `ResultProvenance` against the official/committed provenance and either split rows or set `excludedFromRanking` when `requiresNewEntry` is true.
