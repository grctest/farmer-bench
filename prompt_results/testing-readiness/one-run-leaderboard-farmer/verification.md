# Verification

## Fixed setup

- Seed 42 (prompt suggests `--seed 1`; gate evaluation is seed-independent), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No publication gate was executed against live artifacts; no test suite or model provider was run. Evidence is source + committed artifacts only.

## What was verified

- `evaluateValidityGates` emits V1-V9/V13 always and V10-V12 conditionally (`src/farmbench/validity/gates.ts:438-547`).
- `validityReleaseReport` sets `publishable = results.every(pass)` with no mandatory-set check (`:559-568`).
- `MANDATORY_GATE_IDS = V1-V9 + V13` (`:287-298`); `STRICT_RELEASE_GATE_IDS = V1-V13` (`:300-315`).
- The CLI injects `v10` from the board minimum (`src/farmbench/validity/publish-gate.ts:153-160`), and `buildLeaderboard` throws below 5 ranked attempts per model (`src/farmbench/runner/results.ts:1141`).
- `MIN_RANKED_ATTEMPTS = 5` and `isSmallRankedSample` (`src/farmbench/runner/rankability.ts:9`, `:100-102`).
- All-null fairness knobs fail V1 (`src/farmbench/validity/gates.ts:688-699`).
- Missing `verifyArchive` fails V3 (`:789-812`), and missing V1 hash verifiers fail V1 (`:681-721`).
- `stanceSeparability === undefined` passes V1 (`:722-727`).
- Mixed boards with invalid `runCount` entries are silently dropped (`src/farmbench/validity/publish-gate.ts:172-187`; `src/farmbench/cli/commands/leaderboard.ts:18-44`).

## What was not verified

- No gate was run end to end against a real evidence file or board.
- No strict-profile publication was executed.
- No invariant sweep executed.

## Queries used (rg/grep equivalents)

- `evaluateValidityGates|validityReleaseReport|MANDATORY_GATE_IDS|STRICT_RELEASE_GATE_IDS` in `src/farmbench/validity/gates.ts`.
- `isSmallRankedSample|isRankable|MIN_RANKED_ATTEMPTS` in `src/farmbench/runner/rankability.ts`.
- `capabilityEnforcementReport` in `src/farmbench/validity/capabilities.ts`.
- `validityEvidenceComplete|buildValidityEvidence` in `src/farmbench/validity/evidence.ts`.
- `evaluatePublicationGate|readRankedAttemptCount|isStrictReleaseProfile` in `src/farmbench/validity/publish-gate.ts`.
- `warnSmallBoard|MIN_RANKED_ATTEMPTS` in `src/farmbench/cli/commands/leaderboard.ts`.
- `remediation-state` under `lat.md/`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| V10 conditional at release API | source-verified | `src/farmbench/validity/gates.ts:534-536`, `:559-568` |
| CLI injects V10 | source-verified | `src/farmbench/validity/publish-gate.ts:153-160` |
| V10 floor is five | source-verified | `src/farmbench/runner/rankability.ts:9`, `:100-102` |
| Null knobs fail V1 | source-verified | `src/farmbench/validity/gates.ts:688-699` |
| Missing verifier fails V3 | source-verified | `src/farmbench/validity/gates.ts:789-812` |
| Stance absent passes V1 | source-verified | `src/farmbench/validity/gates.ts:722-727` |
| Invalid board entries dropped | source-verified | `src/farmbench/validity/publish-gate.ts:172-187` |

Evidence classes: source-verified for all findings; runtime-probed none; committed-artifact none; historical none.
