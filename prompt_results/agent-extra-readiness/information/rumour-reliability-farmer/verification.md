# Verification

## What was verified

- `seededBriefingRumours` is deterministic, non-empty, and never mutates state.
- `RUMOUR_RELIABILITY` and `rumourReliability` are consulted when building each rumour.
- `rumourTruthRate` is only an identity clamp on a uniform draw.
- `attend_event` persists knowledge flags and charges cash/hours.
- `knowledgeFlagReduction`/`adjustedRiskRate` have exactly one live consumer: advice fidelity at `info-advice.ts:565`.

## What was not verified

- No fixed-seed 365-day run was executed; no dispatcher probe is authorized. Runtime evidence is "not re-probed".
- Whether an agent could monetize rumour text over a season was not simulated.

## Queries used

- `rg -n "seededBriefingRumours|RUMOUR_RELIABILITY|rumourTruthRate|knowledgeFlagReduction|adjustedRiskRate|attendEvent|FARM_EVENT_OFFERS" src/farmbench`
- Direct reads of `info-network.ts`, `info-events.ts`, `info-advice.ts`, `observe.ts`.

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. The prompt persona mentions `--seed 1`; neither seed was executed.
