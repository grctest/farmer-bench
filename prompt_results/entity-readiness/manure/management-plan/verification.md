# Verification - manure management plan (MMP)

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days

## What was verified (source-verified)

- `MMP_ANIMAL_UNIT_THRESHOLD = 500`, initial fee 25,000, annual 15 ¢/AU bounded
  by 1,500 and 50,000, `MMP_LATE_PENALTY_PCT = 0.1`, cap 45,000, grace 30 days,
  retention 5 years.
- `manureManagementStatus` returns `mmp_required`/`safo_exempt` with filing,
  fee and cadence status; `mmpCadenceStatus` is a live internal authority.
- `file_report report_type=mmp` records a filing, charges the fee, and is
  guarded against double-initial and premature annual filings.
- `sweepMmpDeadlines` posts a dated late penalty in the Night sweep
  (`lending-night.ts:139`) and stamps `mmp_penalized:<year>`.
- Filing fee exposure is carried in NAV.
- The filing invariant can throw when herd AU exceeds design capacity (MP-01).

## What could not be verified

- Runtime behaviour of the filing path or the Night penalty - **not re-probed**.
- A fixed-seed 365-day fee/penalty reconciliation.

## Commands / queries used

Searches for `MMP_`, `manureManagementPlan`, `sweepMmpDeadlines`,
`mmpCadenceStatus`, `mmpCadenceView`, `mmpApplicable`, `construction_review`,
`CONSTRUCTION_REVIEW_REQUIRED`; direct reads of `manure-management.ts`,
`compliance.ts`, `manure-invariants.ts`, `registry/compliance.ts`,
`registry/finance-filings.ts`, `observe-alerts.ts`, `scoring-nav-helpers.ts`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-checked against current source on the same fixed setup (seed 42, current ruleset, "standard
diversified farm", 365 days). Runtime **not re-probed**.

Re-verified (source-verified):

- Constants: `MMP_ANIMAL_UNIT_THRESHOLD = 500`, initial fee 25,000, 15 c/AU annual bounded
  1,500-50,000 (`manure-management.ts:17-25`), grace 30 d and 10% late penalty capped 45,000
  (`compliance.ts:568-575`), construction threshold 1,000 and penalty 25,000 (`:577-581`).
- Status: `effectiveAnimalUnits = max(animalUnitCapacity, herdAnimalUnits)`
  (`manure-management.ts:246-258`); `mmpCadenceStatus` is called at `:277`; `classification` at
  `:285`.
- Filing: guards and fee (`registry/compliance.ts:77-147`), persisted `animalUnitCapacity` `:174`,
  `lastAnnualFeePaidYearIndex` `:219-225`; invariant `manure-invariants.ts:214-215,221-222,308-319`.
- Sweep: `sweepMmpDeadlines` `compliance.ts:632-785`, called `finance/lending-night.ts:139`.
- Premise check: `MANURE_STORAGE_KINDS` is kind-keyed (`manure-storage.ts:89-93`),
  `MANURE_PROFILE_BANDS` species-keyed (`manure-application.ts:37-66`) and
  `WASTE_DUTY_REGULATIONS` duty-keyed (`waste-system.ts:758-810`).
- Standard opening: 400 AU design (1000 head x 0.4, `animals.json:171-181`) + 60 layers x 0.005 AU
  (`scenario.ts:228-242`, `housing-grazing.ts:37-45`) stays below 500.

Corrected:

- MP-04: the caps and retention are single exported constants imported by both handler and
  invariant (`manure-storage.ts:110-112`; `manure-management.ts:28`), not duplicated literals.
- Stage-01: storage AU is 0.04 AU/kg (1/25), so 12.5 t (not 10 t) reaches 500 AU; the storage-kind
  premise finding is MP-05, not MP-04.

New: NEW-01 - construction-permit fee quoted from effective AU while the review duty reads the
filed capacity and requires a prior filing.

Could not be verified: any runtime path, a fixed-seed 365-day fee/penalty reconciliation, or the
construction-review Night behaviour (unchanged from the original pass).

Queries used: `grep` for `MMP_|manureManagementPlan|sweepMmpDeadlines|mmpCadenceStatus|
mmpCadenceView|mmpApplicable|construction_review|CONSTRUCTION_REVIEW_REQUIRED|MAX_MANURE_FACILITIES|
MAX_COMPOST_WINDROWS|MAX_MANURE_HAULS|MMP_RECORD_RETENTION_YEARS|manureKgPerHeadPerDay|
facility_swine_finisher_small`; direct reads of `manure-management.ts` (full),
`manure-invariants.ts`, `compliance.ts` (MMP range), `registry/compliance.ts`,
`finance-filings.ts`, `manure-storage.ts`, `input-schema-fallbacks.ts`, `registry.ts`,
`scenario.ts`, `animals.json`, `calibrated-livestock.ts`, `housing-grazing.ts`.

Evidence-class summary for this pass: all corrected/new claims are **source-verified**; no
committed-artifact, runtime-probed or historical claim was added.
