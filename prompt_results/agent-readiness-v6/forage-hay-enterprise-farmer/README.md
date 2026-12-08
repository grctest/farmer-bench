# Forage-and-hay enterprise farmer audit

Fixed setup: **seed 42**, ruleset `realism_v1`, opening scenario **standard diversified farm**, horizon **365 days**.
Runtime behavior: **not re-probed** (source-only audit; no dispatcher probe authorized).

## Overall verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass).

- **Technical support:** the single `manage_forage` tool, mow/rake/bale work orders, windrow curing and spoilage in Night, storage capacity gates, delayed lab results, feed budgeting, invariants and `sell_forage` are all implemented with live callers in source. Remaining defects are Low and mostly UI/validation friction; the previously cited F23-01 no longer reproduces.
- **Economic viability:** not established. No fixed-seed 365-day run was executed; one seed or the reference opening does not prove this persona profitable.

### Enhancement pass

Re-verified against current source: 3 confirmed / 0 corrected / 0 invalidated / 0 new (H-01, H-02, H-03). All cited symbols resolve at their reported owners; H-01's underlying F23-01 remains resolved. Runtime not re-probed.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | supported in source |
| 2 Establishment | [stage-2-establishment.md](stage-2-establishment.md) | supported in source |
| 3 Cutting and curing | [stage-3-cutting-curing.md](stage-3-cutting-curing.md) | supported in source |
| 4 Baling and storage | [stage-4-baling-storage.md](stage-4-baling-storage.md) | supported in source |
| 5 Budget, labs and use | [stage-5-budget-labs-use.md](stage-5-budget-labs-use.md) | supported in source |
| 6 Sale | [stage-6-sale.md](stage-6-sale.md) | defects H-01 (stale), H-03 |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | economic result not established |

## Findings summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 0 | - |
| Medium | 0 | - |
| Low | 3 | H-01, H-02, H-03 |

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Evidence and limits: [verification.md](verification.md).
