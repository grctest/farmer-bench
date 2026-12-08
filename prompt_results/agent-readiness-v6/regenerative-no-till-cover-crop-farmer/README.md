# Regenerative no-till / cover-crop farmer audit

Fixed setup: **seed 42**, ruleset `realism_v1`, opening scenario **standard diversified farm**, horizon **365 days**.
Runtime behavior: **not re-probed** (source-only audit; no dispatcher probe authorized).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially
functional - unchanged; the enhancement pass confirmed all three Low findings and added one Medium
finding.)

- **Technical support:** tillage policy, intercropping, soil amendments, cover N credit, rotation memory, nutrient uptake/settlement and harvest grading are all implemented with live consumers in source. The only defects found are Low: one cover N-credit leak and one stale prompt finding.
- **Economic viability:** not established. No fixed-seed 365-day run was executed; one seed or the reference opening does not prove this persona profitable.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | supported in source |
| 2 Policy and plan | [stage-2-policy-plan.md](stage-2-policy-plan.md) | supported in source |
| 3 Inputs and planting | [stage-3-inputs-planting.md](stage-3-inputs-planting.md) | supported in source |
| 4 Tending | [stage-4-tending.md](stage-4-tending.md) | supported in source |
| 5 Termination | [stage-5-termination.md](stage-5-termination.md) | defect R-03 |
| 6 Harvest and sale | [stage-6-harvest-sale.md](stage-6-harvest-sale.md) | supported in source |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | economic result not established |

## Findings summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 0 | - |
| Medium | 1 | NEW-01 |
| Low | 3 | R-01, R-02, R-03 |

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **3 confirmed, 0 corrected,
0 invalidated, 1 new** (Medium). The original verdict is unchanged. See
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Evidence and limits: [verification.md](verification.md).
