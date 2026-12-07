# The acreage-report and spot-check farmer

Program-paperwork filer: file acreage reports that survive tolerance spot
checks, close documents, keep stacked eligibility intact to payment day.

## Overall verdict

**Partially functional.**

- **Technical result:** Filing, spot checks, document closure, stacking
  conflicts and receivables are live in source. The FSA deadline is published
  two ways (a day-30 enrolment authority in reads/eligibility versus the
  Sep 16–Dec 11 signup window accepted by `apply_grant`) which is materially
  misleading. The spot-check tolerance is duplicated as a literal, and the
  planted-acre evidence falls back to base acres, so zero-planting years are
  not distinguishable from real plantings in the check.
- **Economic result:** **Not established.** No dispatcher probe; runtime is not
  re-probed.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Acreage reports | [stage-2-acreage-reports.md](stage-2-acreage-reports.md) | Fully functional (source) |
| 3 Spot checks | [stage-3-spot-checks.md](stage-3-spot-checks.md) | Partially functional |
| 4 Document closure | [stage-4-document-closure.md](stage-4-document-closure.md) | Fully functional (source) |
| 5 Stacking | [stage-5-stacking.md](stage-5-stacking.md) | Fully functional (source) |
| 6 Receivables | [stage-6-receivables.md](stage-6-receivables.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): Medium A-01, A-06; Low
A-04.
