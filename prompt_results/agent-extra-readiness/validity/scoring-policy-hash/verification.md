# Verification

## What was verified

- `SCORING_POLICY_HASH` hashes `SCORING_POLICY_VERSION`, both haircut tables, the outcome→basis rule and quality constants (`src/farmbench/engine/scoring.ts:859-869`).
- Live consumers: provenance `scoringHash` (`season/attempt.ts:334`, `runner/results.ts:669`), portable seal (`results.ts:666-671`), V1 recomputation (`validity/gates.ts:704-736`), production verifiers (`validity/production-verifiers.ts:90,107`).
- `scoreFarmRun` is the authoritative scoring function and does not read the hash to compute NAV (`scoring.ts:1028-1104`).
- `verifySealedRunResultRecord` verifies provenance fingerprint and provider/model identity only (`results.ts:697-738`).
- `assertPublicArtifactDisclosesNoSeed` rejects a supplied seed (`results.ts:775-807`), is called with seeds at leaderboard writes, and without seeds at `writeSeasonReport` (`season/reports.ts:340`).
- V12 catches disclosure failures and returns a failing gate (`gates.ts:611-651`).

## What was not verified

- No runtime execution: bash is prohibited and the brief forbids bun test, the check chain, providers and the lat CLI. All verdicts are `source-verified`.
- The `--seed 1` tamper probe was reasoned from source (schema + fingerprint + reconciliation), not executed.
- Whether `SCORING_POLICY_HASH` equals the committed hash at HEAD was not recomputed.

## Searches performed

- `verifySealedRunResultRecord|assertPublicArtifactDisclosesNoSeed|SCORING_POLICY_HASH` over `*.ts` → scoring, results, disclosure, reports, production verifiers, attempt, tests.
- `SCORING_POLICY_HASH|SCORING_POLICY_VERSION|FORCED_LIQUIDATION_HAIRCUTS|scoreFarmRun` in `src/farmbench/engine/scoring.ts`.
- `scoringHash|committedScoringHash|SCORING_POLICY|V4|evaluateRules` in `src/farmbench/validity/gates.ts`.

## Evidence summary

- source-verified: 6 findings (SCORE-01..06).
- committed-artifact: 0.
- runtime-probed: 0.
- historical: 0.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days (audit brief). Runtime: **not re-probed**.

## Enhancement pass

Re-read all eleven documents in this report directory and re-derived each material claim against current source. No runtime was available or authorized.

- Re-verified: `src/farmbench/engine/scoring.ts:24-27`, `:798-820`, `:849-869`, `:1028-1104`; `src/farmbench/runner/results.ts:190-247`, `:596-600`, `:648-676`, `:697-738`, `:775-807`, `:864-907`, `:1408-1479`, `:1611-1627`; `src/farmbench/validity/gates.ts:611-651`, `:704-736`; `src/farmbench/validity/production-verifiers.ts:90`, `:107`, `:130-144`; `src/farmbench/validity/publish-gate.ts:76-104`; `src/farmbench/season/reports.ts:340`; `src/farmbench/season/manager.ts:142-143`; `src/farmbench/season/cli.ts:551-556`; `src/farmbench/engine/crop-valuation.ts:19-23`; `src/farmbench/engine/observe.ts:2931`.
- Could not re-verify: an actual tampered-record run, the live hash value at HEAD, and runtime seed-disclosure behavior.
- Queries used: `SCORING_POLICY|scoringHash|FORCED_LIQUIDATION` over `observe*.ts`; `PROVISIONAL_GROWING_CROP_HAIRCUT` repo-wide; `readRunResultFile|verifySealedRunResultRecord`; `collectSeasonEvidence`; `--seed|options.seed|seed:` over `src/farmbench/season`.
- Evidence classes: 7 source-verified dispositions (6 confirmed + NEW-01); 0 corrected; 0 invalidated; 0 runtime-probed; 0 historical.
