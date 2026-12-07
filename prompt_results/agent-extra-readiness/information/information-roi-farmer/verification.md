# Verification

## What was verified

- `get_value_of_information` is descriptive: it returns `state` unchanged and posts no ledger entry (`info-value.ts:86-191`).
- `buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial` are registered and each calls `payCash` (`info-economy.ts:375`, `:522`, `:723`, `:990`).
- `scoutingObservation` output reaches `sprayThresholdBlock` through `field.scoutingHistory` (`field-work.ts:400`, `field-work-resistance.ts:120`).
- `stripTrials#recommendedVarietyId` has no consumer (verified by `rg recommendedVarietyId`).

## What was not verified

- The paid-vs-unpaid seed-42 A/B was **not run**: no dispatcher probe was authorized, and the `bash` tool was deliberately not used. Runtime is **not re-probed**, so cash/NAV/lot deltas and the sign of ROI are undetermined.
- No test suite, check chain, model provider or lat CLI was run.

## rg queries used

```bash
rg -n "submit_forecast|createForecastSubmission|buy_sensor|subscribe|scout_field_visit|run_strip_trial" src/farmbench
rg -n "recommendedVarietyId|decisionAnnualMeanDifference|stripTrialVarietyDecision" src/farmbench
rg -n "sprayThresholdBlock|scoutingHistory" src/farmbench
```

## Evidence summary

| Symbol | Class | Location |
|---|---|---|
| `infoValueToolEntries` / `get_value_of_information` | source-verified | `tools/registry/info-value.ts:46`, `:80` |
| `infoEconomyToolEntries` | source-verified | `tools/registry/info-economy.ts:269` |
| `scoutingObservation` | source-verified | `engine/scouting.ts:182` |
| `stripTrialEstimate` / `stripTrialVarietyDecision` | source-verified | `engine/strip-trials.ts:172`, `:248` |
| `settleStripTrialsNight` | source-verified | `engine/strip-trials.ts:328` |
| `sprayThresholdBlock` | source-verified | `tools/registry/field-work-resistance.ts:120` |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked not re-probed; A/B not run.
