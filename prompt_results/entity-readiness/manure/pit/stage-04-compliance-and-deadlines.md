# Stage 4 - Compliance and deadlines

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the 500-AU MMP threshold, the 25,000c initial fee and the annual fee gate a pit over the threshold, and does a missed deadline produce a specific, dated, non-destructive penalty with an actionable next tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Threshold | `MMP_ANIMAL_UNIT_THRESHOLD = 500` (`src/farmbench/engine/manure-management.ts:17`); `mmpApplicable = au > 500` (`:152-154`). |
| Fees | `MMP_INITIAL_FILING_FEE_CENTS = 25_000` (`:19`); `MMP_ANNUAL_FEE_CENTS_PER_AU = 15`, min 1,500, max 50,000 (`:21-25`); `manureManagementAnnualFeeCents` (`:340-353`). |
| AU authority | `manureStorageAnimalUnits` = stored design capacity / beef daily manure baseline (`:38-59`), added to facility capacity and compared with herd AU; `effectiveAnimalUnits = max(design, herd)` (`:250-262`). |
| Status | `manureManagementStatus` (`:216-337`) publishes required/filed flags, fee quotes and due years, cadence, construction review and enforcement labels; `get_mmp_status` exposes it (`tools/registry/compliance.ts:778`). |
| Cadence | `mmpCadenceWindow` (`:106-150`) derives due/overdue years from the filed anniversary; `mmpCadenceStatus` (`:160-188`) adds P-Index, soil test, sample count and anniversary-month flags; `mmpCadenceView` (`manure-storage.ts:1289-1365`) adds per-year penalties. |
| Night enforcement | `sweepMmpDeadlines` called from `src/farmbench/engine/finance/lending-night.ts:129` posts the late penalty once per due year (`mmp_penalized:<year>`), emits `MMP_ANNUAL_UPDATE_LATE`, adjusts regulator reputation (`src/farmbench/engine/compliance.ts:626-700`) and flags a missing construction review.
| Construction review | `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000` and `CONSTRUCTION_REVIEW_PENALTY_CENTS = 25_000` (`compliance.ts:572-575`); the review is required at >= 1,000 AU (`manure-management.ts:319-324`).
| Observation | `manure:mmp_overdue` alert with outstanding years and penalty, enabling `file_report` (`manure-storage.ts:1221-1245`); observation `mmp` block (`observe.ts:3238-3258`).
| Exact symbols | `MMP_ANIMAL_UNIT_THRESHOLD`, `MMP_INITIAL_FILING_FEE_CENTS`, `manureManagementAnnualFeeCents`, `sweepMmpDeadlines`, `mmpCadenceView`. |

## Trace

1. A pit's design capacity contributes AU; the herd contributes AU; the larger figure decides applicability.
2. Above 500 AU the plan is required, with the initial fee and annual fee quotes; at 1,000 AU the construction permit review is required.
3. The Night lending sweep posts the late-annual-update penalty once per due year, with a dated notice and a reputation hit; the construction-review check is in the same sweep.
4. The alert surface names the outstanding years and points at `file_report`.

## What holds

- Thresholds and fees are exact published constants used from one authority.
- Missed deadlines post a real, once-only penalty and a specific notice.
- The next enabling tool is named in the alert.
- A registered facility's design capacity really feeds the AU gate instead of a second conversion.

## Gaps

- None for the pit beyond the provider-schema defect shared with stage 1 (registration of a huge pit is what can push AU).

## Finding links

MNP-PIT-01 (High).
