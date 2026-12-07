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
