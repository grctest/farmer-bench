# Stage 2 - Drift detection

Question: change `rulesHash` or `scoringHash` in provenance; does `detectAdapterDrift` flag a new-entry requirement?

## What works

`detectAdapterDrift(official, candidate)` (`src/farmbench/validity/bundles.ts:86-116`) validates both provenances, compares provider, model key, settings (model settings JSON, engine build hash, CLI runner identity), rules hash, catalog hash and scoring hash, and sets `requiresNewEntry` when any differ. `assertSameAdapterEntry` (`bundles.ts:118-127`) throws on drift and then compares an adapter configuration digest.

## What is broken

The only caller of `detectAdapterDrift` is `assertSameAdapterEntry` inside the same module, and the only caller of that is `evaluateDisclosureGate`'s adapter branch (`src/farmbench/validity/disclosure.ts:191`). V12 is conditional and no release command collects disclosure evidence, so a rules/scoring drift between an official and candidate provenance record never forces a separate leaderboard entry in practice. The season leaderboard's own drift guard (`assertNoAdapterDrift`, `src/farmbench/season/reports.ts:276-299`) checks prompt-template and model-settings identity across ranked manifests, but not rules/scoring/catalog hashes against a prior official entry.

## Fix

Call `assertSameAdapterEntry` when comparing a submission with its official archive (e.g. in `compareRunResultRecords`), not only in V12; or add rules/scoring/catalog hashes to the leaderboard drift guard.

Runtime: not re-probed.
