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

## Enhancement pass

### Re-verified from current source

- F09-01: `stripTrialVarietyDecision` (`strip-trials.ts:248-273`), writers (`:350-354`, `:378-380`); `recommendedVarietyId` has no consumer (grep below).
- F09-02: `stripTrialEstimate` recomputes via `trialYearResult` (`strip-trials.ts:178-182`) instead of `settledResults` (`:292-320`).
- F09-03: `info-value.ts:171-181` prices scouting from existing histories only.
- F09-04: `info-value.ts:150-154` feeds price submissions to the legacy weather scorer (`weather.ts:1792-1827`), while `info-economy.ts:1274-1276` filters them.
- Purchase path: `payCash` at `info-economy.ts:375`, `:522`, `:723`, `:990`; orders 79-82.
- Decision link: `field-work.ts:400` -> `sprayThresholdBlock` (`field-work-resistance.ts:120-164`).

### New findings from this pass

- NEW-01 (High): `get_value_of_information` throws `RangeError` once a scouted parcel is sold - `info-value.ts:171-178` passes acres 0 to `scoutingCostCents` (`scouting.ts:34-38`) after `leases.ts:1166` removes the field while `info-state.ts:211` keeps the history.
- NEW-02 (Low): moisture scouting's `soilWaterIndex` is `organicMatterPct / 5` (`scouting.ts:131`), not a water index.

### Grep/read queries used in this pass

- `recommendedVarietyId` and `varietyId` over `src/farmbench`
- `stripTrials` over `src/farmbench`
- `soilWaterIndex` over `src/farmbench`
- `scoutingHistory` over `src/farmbench`
- `fields: .*filter|fields\.filter\(` over `src/farmbench`
- Direct reads of `engine/strip-trials.ts`, `tools/registry/info-value.ts`, `tools/registry/info-economy.ts`, `engine/scouting.ts`, `engine/weather.ts:1700-1840`, `tools/registry/field-work.ts:360-440`, `tools/registry/field-work-resistance.ts:100-229`, `tools/registry/leases.ts:1110-1180`, `tools/registry-work-order-planting.ts:660-780`.

### What could not be re-verified

- The paid-vs-unpaid A/B and any cash/NAV/lot delta: no dispatcher probe authorized; runtime not re-probed.
- Whether the trial recommendation, once wired, actually improves settlement - requires runtime.

### Evidence classes

All original findings and both new findings: source-verified. No committed-artifact, runtime-probed or historical claims were added.
