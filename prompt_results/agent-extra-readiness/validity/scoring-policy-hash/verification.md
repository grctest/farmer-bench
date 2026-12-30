# Verification

Re-verified on 2026-12-30 against the current `src/` and `lat.md/` tree, with fixed-seed (`seed=1`) runtime probes. Evidence classes: `source-verified` and `runtime-probed`.

## Runtime probes (seed 1)

| Probe | What it exercises | Recorded output |
|---|---|---|
| `probes/probe-01-orientation.seed1.ts` | agent visibility of scoring identity + hash reconstruction + NAV authority | `probe-01-orientation.seed1.out` |
| `probes/probe-02-scoring-run.seed1.ts` | dispatcher 365-day run, both bases, policy-selected basis | `probe-02-scoring-run.seed1.out` |
| `probes/probe-03-seal-and-tamper.seed1.ts` | createSealedRunResultRecord, verify, 7 tamper mutations | `probe-03-seal-and-tamper.seed1.out` |
| `probes/probe-04-version-binding.seed1.ts` | version-change hash/ fingerprint / portable seal / V1 | `probe-04-version-binding.seed1.out` |
| `probes/probe-05-seed-disclosure.seed1.ts` | assertPublicArtifactDisclosesNoSeed + V12 gate | `probe-05-seed-disclosure.seed1.out` |
| `probes/probe-06-production-attempt.seed1.ts` | real `executeAttempt` (MockProvider, managed dataDir) | `probe-06-production-attempt.seed1.out` |

CLI run also executed: `FARMBENCH_DATA_DIR=/tmp/fb-probe-data bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` → 1,460 ticks, outcome `completed`, terminal 9,068,938c, both bases present.

No live model provider was invoked.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/runner/results.ts#verifySealedRunResultRecord` | yes | yes | yes | 4 |
| `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` | yes | yes | yes | 8 |
| `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` | yes | yes | yes | 10 |
| `src/farmbench/engine/scoring.ts#SCORING_POLICY_VERSION` | yes | yes | yes | 5 |
| `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` | yes | yes | yes | 6 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/runner/results.ts#resultProvenanceFingerprint` | yes | yes | yes | 3 |

## Live-caller chains

- `SCORING_POLICY_HASH` → `season/attempt.ts#buildAttemptProvenance`, `runner/results.ts#portableProvenanceFields`, `validity/production-verifiers.ts#createProductionVerifiers`, `_elysia/app/src/sessions/observation.ts`.
- `resultProvenanceFingerprint` → `runner/results.ts#createRunResultRecord`, `validateRunResultRecord`.
- `verifySealedRunResultRecord` → `runner/results.ts#asRunResultRecordView`, `validateRunResultRecord`.
- `assertPublicArtifactDisclosesNoSeed` → `runner/results.ts#writeLeaderboard`, `writeLeaderboardStrict`, `validity/disclosure.ts#assertSeedDisclosure`, `assertSeedDisclosureStrict`, `season/reports.ts`.
- `scoreFarmRun` → `persistence/run-store.ts#scoreRunAtStop`, `season/attempt.ts`, `runner/scripted.ts`, `runner/personas.ts`, `validity/performance.ts`, and others.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/provenance-integrity.md#Canonical hashing` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/validity.md#Independent verifiers` | yes |

## Summary

- Anchors checked: 7; missing: 0; zero-caller: 0.
- Source-verified checks: hash reconstruction, live-caller coverage, schema mismatch.
- Runtime-probed checks: orientation visibility, 365-day scoring, seal, tamper, version binding, seed disclosure, production attempt.
- Blocking: `NavBreakdownSchema` missing `fieldTileNavCents` and `npcCapacityAdjustmentCents` breaks sealed result creation for all real runs (`probe-06`).

