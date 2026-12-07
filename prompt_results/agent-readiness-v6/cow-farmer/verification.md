# Verification record — cow farmer

## What was verified

- Every specifically-cited cow symbol exists at its claimed owner: `dairy-operations.ts#dailyMilkKg` (:152), `#headWeightedTankTempC` (:352), `#dairyTankTick` (:525), `#shouldDryOff` (:1000), `#milkComponentPricing` (:1204); `calibrated-livestock.ts#woodLactationYieldLbPerDay` (:234), `#dairyDryOffDue` (:322); `manure-management.ts#mmpCadenceStatus` (:160), `#manureManagementStatus` (:214); `manure-application.ts#manureWinterSpreadAssessment` (:205), `#manureSetbackCheck` (:646); `manure-storage.ts#advanceManureStorageNight` (:558); `livestock-breeding.ts#advanceHerdGestation` (:241), `#gestationLossProbability` (:366), `#thiConceptionPenalty` (:353).
- Setback and winter gates have live callers in the manure tool, grazing and storage.
- COW-A: production dry-off is 245 (`dairyDryOffDue`) while the alert is 305 (`shouldDryOff` default).
- COW-C: `lactationCurveFraction` has exactly one occurrence (its definition).
- COW-B: `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` is `'disabled'` and only disclosed.

## What was NOT verified

- No dispatcher probe, model provider, `bun test`, check chain or `lat` CLI. Runtime **not re-probed**.
- Full availability predicates, all ledger/NAV postings, and one-time settlement across outlets.
- Persona economics (COW-01 historical).

## rg / grep queries used

- `export function (mmpCadenceStatus|headWeightedTankTempC|dailyMilkKg|dairyTankTick|shouldDryOff|milkComponentPricing|woodLactationYieldLbPerDay|dairyDryOffDue|manureManagementStatus|manureSetbackCheck|manureWinterSpreadAssessment|advanceManureStorageNight)`
- `shouldDryOff|dairyDryOffDue`
- `lactationCurveFraction`
- `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT|syntheticNmpThresholdEnforcementStatus`
- `manureSetbackCheck|manureWinterSpreadAssessment`

## Evidence summary

| Class | Use |
|---|---|
| source-verified | symbol ownership, dry-off threshold mismatch, dead lactation curve, disabled NMP enforcement |
| committed-artifact | `lat.md/livestock.md`, `lat.md/livestock-systems.md` |
| runtime-probed | none |
| historical | COW-01 open economic item |

## Fixed setup

Seed 42, current ruleset (`realism_v1`, `individual`), opening scenario "standard diversified farm", horizon 365 days.
