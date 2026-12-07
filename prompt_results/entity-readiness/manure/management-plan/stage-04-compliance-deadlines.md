# Stage 4 - Compliance and deadlines

## Verdict: partially functional

The fee and penalty constants are live and the Night sweep posts a dated,
specific late penalty with reputation loss. The filing path, however, can throw
an invariant `TypeError`, and the construction-review notice is misleading.

## Evidence matrix

| Gate | Rule | Enforcement | Source | Evidence |
| --- | --- | --- | --- | --- |
| Executed | annual fee | `manureManagementAnnualFeeCents`, min/cap | `manure-management.ts:335-348` | source-verified |
| Executed | late penalty | `MMP_LATE_PENALTY_PCT = 0.1`, cap 45,000, grace 30 d | `compliance.ts:569-575,632-713` | source-verified |
| Executed | Night sweep | `sweepMmpDeadlines` from `settlementSweepsNight` | `lending-night.ts:139` | source-verified |
| Broken | initial filing | invariant `mmpApplicable(filing.animalUnitCapacity)` can throw | `registry/compliance.ts:174`; `manure-invariants.ts` | source-verified |
| Misleading | construction review | notice -> `file_report`, which has no such branch | `observe-alerts.ts:3360-3361`; `registry/compliance.ts:499-598` | source-verified |

## Trace

- `mmpCadenceWindow` gives due years after the anniversary and overdue years
  after the 30-day grace (`manure-management.ts:106-150`).
- `sweepMmpDeadlines` posts one penalty per overdue year, stamps
  `mmp_penalized:<year>`, and adjusts regulator reputation by -2
  (`compliance.ts:649-713`).
- The filing handler persists `status.animalUnitCapacity` (design capacity), not
  `effectiveAnimalUnits`; when the farm is MMP-applicable only because of herd
  AU the invariant rejects the filing and throws -> MP-01 (Critical).
- Construction-review notices advertise `file_report`, but no `report_type`
  maps to construction review; the real writer is `record_construction_review`
  (`registry/finance-filings.ts:32-76`) -> MP-02.
