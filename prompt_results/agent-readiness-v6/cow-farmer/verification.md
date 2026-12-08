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

## Enhancement pass

Re-verified against current source:

- COW-B: `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT` still `'disabled'`
  (`manure-management.ts:86`), also disclosed at `:82`, `:325`, `:453-455`.
  Confirmed; severity depends on whether the compliance model requires the
  threshold (source comment and `lat.md` say it does not).
- COW-A: corrected scope. `shouldDryOff` defaults to 305
  (`dairy-operations.ts:1000-1005`) while production stops at 245
  (`calibrated-livestock.ts:318-327`, `livestock-tick-helpers.ts:511`), and the
  alert at `observe-alerts.ts:1728` uses the former - but a `DRY_OFF` notice is
  emitted at day 245 (`livestock-tick.ts:1072-1088`) and unbred cows have the
  lactation clock held at 245 (`livestock-breeding.ts:275-281`).
- COW-C: `lactationCurveFraction` has exactly one occurrence, its definition
  (`dairy-operations.ts:141`). Confirmed.
- COW-D: the four prompt-named docs are absent from `lat.md/`; archived copies
  live under `latest_plans/archive/`. Confirmed.

Corrected: COW-A (scope). Invalidated: none. New: none.

Not re-verified: runtime behaviour (no dispatcher probe), full ledger/NAV
postings, persona economics. No `bun test`, check chain, provider or lat CLI
was run.

Queries used: grep `SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT|syntheticNmpThresholdEnforcementStatus`,
`shouldDryOff|dryOff`, `dairyDryOffDue`, `lactationCurveFraction`; globs
`lat.md/*.md`, `lat.md/**/agent-readiness.md`, `lat.md/**/remediation-state.md`,
`lat.md/**/navigation.md`, `latest_plans/**/*remediation*`; direct reads of
`dairy-operations.ts`, `calibrated-livestock.ts`, `observe-alerts.ts`,
`livestock-tick.ts`, `livestock-breeding.ts`, `manure-management.ts`.

Evidence classes: all enhancement claims source-verified; no committed-artifact,
runtime-probed or historical claim added. Setup unchanged: seed 42,
`realism_v1` (`individual`), "standard diversified farm", 365 days (runtime not
re-probed).
