# Stage 8 - Evidence and settlement

Docs read: `lat.md/season-workflows.md`, `lat.md/scoring.md#Season orchestration`, `lat.md/provenance-integrity.md#Manifest and result sealing`, `lat.md/design-decisions.md#Evidence over claims`.

## What a fixed-seed 365-day season produces

- One `AttemptManifest` per seed x model attempt (`src/farmbench/season/attempt.ts#executeAttemptInner`, lines 640-716), carrying `seed`, `baseSeed`, `stance`, `inspectionProbability`, `modelSettings`, `runConfigIdentity`, `promptTemplateHash`, `stateHash`, `score`, `contentHash`.
- A sealed `SeasonManifestBundle` (`src/farmbench/season/manifests.ts#createSeasonManifestBundle`, `#attemptContentHash`, `#sealManifestContentHashes`). The content hash covers the knobs and `runConfigIdentity` (`SCORED_ATTEMPT_FIELDS` lines 30-73), so the knobs are tamper-evident *once sealed*.
- `report.json` and a season leaderboard (`src/farmbench/season/cli.ts#runSeasonCli` lines 312-327), plus per-run archives.
- The CLI envelope publishes `seedCommitment` (`commitSeasonSeedSet` fingerprint) and `effectiveSeedCommitment` (`commitEffectiveSeedSet` fingerprint) as side-band labels (lines 330-342).

## Is the fairness record observable at settlement?

- `src/farmbench/season/reports.ts#buildSeasonReport` has an optional `validity` field, but the season CLI never supplies one; there is no fairness/knob section in the report at all. The only knob-derived field is `sessionSpanDays` copied from the first manifest.
- `src/farmbench/season/reports.ts#manifestsToResultRecords` converts manifests to score cards without provenance, so the leaderboard cannot see `rulesHash`, `catalogHash`, `scoringHash`, `engineBuildHash` or `seasonCommitment`, and `src/farmbench/runner/results.ts#buildLeaderboard`'s "one provenance identity" check degenerates to comparing all-null keys.
- `src/farmbench/season/reports.ts#assertNoAdapterDrift` compares provider/model/promptTemplateHash/modelSettings/stance/inspectionProbability per model, but not `difficulty`, `perturbation` or `runConfigIdentity`.
- Scoring itself (`src/farmbench/engine/scoring.ts#scoreFarmRun`) never reads fairness evidence. Settlement prices a farm, not a comparison.

Conclusion: after a 365-day fixed-seed year, the knobs exist only as sealed metadata on attempt manifests. Nothing in the settlement/report/leaderboard path evaluates them, and the one command that evaluates them (`farmbench publish`) is a dry run that cannot turn green (F-05). The fairness record is therefore **advisory** with respect to what gets ranked and written.

## What works

- The manifests are sealed and the knobs are inside the seal, so post-hoc tampering is detectable by `attemptContentHash`/`archiveSeal` (`src/farmbench/validity/publish-gate.ts#fairnessAttemptsFromManifest` checks both on the bundle path).
- Medians key on provider and model and read the terminal basis (`src/farmbench/runner/results.ts#buildLeaderboard`), so two providers with the same model name do not merge their medians.
- The season report refuses mixed seasons and unrankable-only boards.

## What is broken

- No fairness section is emitted or consumed at settlement (F-10).
- The real leaderboard writes are not gated (F-01).
- Provenance is dropped before the board, so the documented identity check is vacuous (F-08).
- Resume can mix stance/inspection across attempts because `RUN_CONFIG_IDENTITY_FIELDS` omits them (F-09).

## Fix direction

Persist a `fairness` block in `SeasonReport` built from the sealed manifests (per model: provider, seed set, all five knobs, prompt template hash, model settings hash, catalog hash), assert it in `writeSeasonReport`, and pass it to the publication gate. Keep the median/NAV computation unchanged.
