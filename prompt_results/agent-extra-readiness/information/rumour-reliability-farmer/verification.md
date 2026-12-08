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

## Enhancement pass

Re-derived every finding from current source; no run was executed, so all evidence stays source-verified.

- Re-verified: `seededBriefingRumours` is deterministic and non-mutating (`info-network.ts:335-382`); `RUMOUR_RELIABILITY` is consulted for each item (`:167-184`, `:235`) and for the price claim's accuracy (`:293-295`); `rumourTruthRate` is an identity clamp with a single caller (`:149-154`, `:236`); `attendEvent` charges hours/cash and grants the flag (`:539-578`); the flag's only live consumer is advice fidelity (`tools/registry/info-advice.ts:565` via `adjustedRiskRate`, `info-network.ts:647-658`); `attend_event` advertises "reduces the relevant risk rate" (`tools/registry/info-events.ts:32`).
- Corrected: the original F4 fix named `:295` as a `rumourTruthRate` call site; that line calls `rumourReliability`.
- Could not verify: a fixed-seed 365-day season showing whether an agent monetizes rumour text or flags. Runtime **not re-probed**; the fixed setup above would be the probe configuration if authorized.

Queries used (grep/read only):

```text
grep: rumourTruthRate|knowledgeFlagReduction|adjustedRiskRate|RumourItem
grep: FARM_EVENT_OFFERS|farmEventOffer
read: engine/info-network.ts:120-419, :419-658;
      tools/registry/info-events.ts (full); tools/registry/info-common.ts (full);
      tools/registry/info-advice.ts:540-599, :762-781;
      tools/registry/observe.ts:300-364; tools/registry/info-economy.ts:1350-1363
```

Evidence classes: 3 confirmed + 1 corrected, all source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.
