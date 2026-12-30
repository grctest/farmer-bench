# 03 — Configuration in provenance

## Scope

Every behaviour-affecting flag is reflected in the run manifest or forces a separate comparison row.

## Design basis

- `lat.md/design-decisions.md` — a ruleset change needs a separate board; one realism mode still pins the config stamp.
- `lat.md/validity.md` — V1 fairness binds inspection probability, stance, difficulty, observability, perturbation and hashes; publication requires verified evidence.
- `lat.md/provenance-integrity.md` — `ResultProvenanceSchema` binds rules, catalog, scoring, engine, settings, horizon, season commitment and optional fidelity fields.

## Code reality

- `src/farmbench/engine/run-config.ts#resolveRunConfig` (line 206) writes the resolved `RunConfigState` (ruleset, spatial, livestock, difficulty, observability, perturbation, profile ids and flag switches) into state at line 472.
- `src/farmbench/season/attempt.ts` builds attempt provenance with `rulesHash: canonicalHash(input.runConfig ?? {})` and explicit `stance`, `inspectionProbability`, `difficulty`, `observability`, `perturbation`, `rulesetId`, `livestockDetail` and `spatialCellM` fields.
- `src/farmbench/runner/results.ts#buildResultProvenance` (line 576) defaults `rulesetId: 'realism_v1'`, `livestockDetail`, and `spatialCellM`, then validates through `ResultProvenanceSchema`.
- `src/farmbench/runner/results.ts#resultProvenanceIdentityKey` (line 1163) feeds `rankabilityConfigurationKey` (line 88), which includes 14 comparability fields.
- `src/farmbench/runner/results.ts#buildLeaderboard` (line 1212) throws `TypeError: Leaderboard records must share one provenance identity` when two records differ on any of those fields.
- `src/farmbench/persistence/run-manifest.ts#RunManifest` (line 28) only carries `runId`, `stateHash`, `catalogHash`, `createdAt`, `rulesetId`, `difficulty`, `observabilityLevel` and `perturbationProfile`. Cell size, livestock detail, stance and inspection probability are covered only by the state hash and result provenance (F-05).
- `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` accepts a tampered `observabilityLevel` when the state lacks the non-enumerable provenance seam (F-02).
- `src/farmbench/validity/bundles.ts#detectAdapterDrift` (line 89) does not include difficulty, observability, perturbation, stance or inspection probability (F-04).

## Runtime probe

A schema-valid score card was built for two runs sharing provider/model and differing on one provenance field at a time. For each flag below, `buildLeaderboard([base, altered])` threw `Leaderboard records must share one provenance identity`:

| Flag | Board refusal |
|---|---|
| `rulesetId` | thrown |
| `spatialCellM` | thrown |
| `livestockDetail` | thrown |
| `inspectionProbability` | thrown |
| `stance` | thrown |
| `difficulty` | thrown |
| `observability` | thrown |
| `perturbation` | thrown |
| `horizonDays` | thrown |
| `rulesHash` | thrown |
| `catalogHash` | thrown |
| `scoringHash` | thrown |
| `engineBuildHash` | thrown |
| `seasonCommitment` | thrown |

`detectAdapterDrift(... ).requiresNewEntry` returned `true` for the hashes, ruleset, cell size and livestock detail, and `false` for `inspectionProbability`, `stance`, `difficulty`, `observability` and `perturbation`.

## Observed state changes and score effects

- No leaderboard is produced on a mismatch; the builder throws before ranking.
- The board-separation probe used a hand-built schema-valid score because live `scoreFarmRun` output is currently rejected by `NavBreakdownSchema` (F-01).

## Evidence class and outcome

- `runtime-probed` (board refusal per flag, adapter-drift gaps, manifest tamper)
- `source-verified` (manifest fields and provenance construction)
- **Outcome: PASS for forced separate rows; findings F-02, F-04, F-05.**
