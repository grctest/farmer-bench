# Stage 4 - Compliance and deadlines (`pit`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: partially functional

The 500-AU threshold, $250 initial filing fee, annual fee and late penalty are
live and dated, but filing can violate a state invariant when MMP is driven by
the herd rather than design capacity (PIT-01), and the construction-review
notice points at a tool that silently no-ops (PIT-02).

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| AU threshold 500 | `MMP_ANIMAL_UNIT_THRESHOLD` - `engine/manure-management.ts:17`; `mmpApplicable` `:152-154` | source-verified |
| Initial filing fee 25,000c | `MMP_INITIAL_FILING_FEE_CENTS` `:19`; charged `tools/registry/compliance.ts:131-136` | source-verified |
| Annual fee | `manureManagementAnnualFeeCents` `:335-348`; min/cap `:23-25` | source-verified |
| Cadence authority | `mmpCadenceStatus` `:160-188`; `mmpCadenceWindow` `:106-150`; used in `manureManagementStatus` `:260-277` | source-verified |
| Night late penalty | `sweepMmpDeadlines` - `engine/compliance.ts:632-785`; caller `finance/lending-night.ts:139`; grace 30d `compliance.ts:569`; penalty 10% cap 45,000c `:572-575` | source-verified |
| Construction review | `CONSTRUCTION_REVIEW_AU_THRESHOLD=1_000` `compliance.ts:578`; penalty 25,000c `:581`; Night check `:714-783` | source-verified |
| Construction-review tool | `record_construction_review` - `tools/registry/finance-filings.ts:29-78` | source-verified |
| Notice mapping | `CONSTRUCTION_REVIEW_*` -> `file_report` - `observe-alerts.ts:3360-3361` | source-verified |
| `file_report` MMP path | `tools/registry/compliance.ts:485-493` -> `fileManureManagementPlan` `:63-259` | source-verified |

## Trace

- `get_mmp_status` computes design AU plus herd AU, takes the max, and decides
  applicability. Above 500 AU a filing is required.
- `file_report` `report_type=mmp|mmp_initial|mmp_annual_update` charges the fee,
  writes a `ManureManagementPlanFiling`, sets `anniversaryDayOfCropYear` on the
  initial filing and `lastAnnualFeePaidYearIndex` on an annual update.
- Night `sweepMmpDeadlines` posts a dated `MMP_ANNUAL_UPDATE_LATE` notice and
  fine once per due year (marker `mmp_penalized:<year>`), and a one-time
  construction-review penalty when capacity is at least 1,000 AU and no pass is
  recorded.

## PIT-01 (Critical) detail

`fileManureManagementPlan` persists `animalUnitCapacity: status.animalUnitCapacity`
(`compliance.ts:174`), which is design capacity only (`manure-management.ts:246-248`),
while `mmpRequired` uses `effectiveAnimalUnits = max(design, herd)` (`:257-258`).
The state invariant requires `mmpApplicable(filing.animalUnitCapacity)`
(`state/manure-invariants.ts:214-215`). A farm made MMP-applicable by its herd
(design capacity <= 500 AU) therefore writes a filing that the next invariant
pass rejects with a `TypeError`, faulting the harness.
