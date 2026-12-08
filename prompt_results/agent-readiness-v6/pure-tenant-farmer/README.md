# Pure tenant farmer (`zero owned acres`) audit

Fixed setup: **seed 42**, ruleset `realism_v1`, opening scenario **standard diversified farm**, horizon **365 days**.
Runtime behavior: **not re-probed** (source-only audit; no dispatcher probe authorized).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional ->
Partially functional.)

### Enhancement pass

Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new. Enhanced severity totals: High 1,
Medium 2, Low 2, Critical 0 (the table below keeps the original Medium 2 / Low 2). T-01/T-02/T-03/
T-04 re-verified in source; NEW-01 (High) adds a rent-timing leak: a lease acquired after day 1
skips the already-passed installment(s), so a lease signed after day 215 is rent-free for the rest
of the crop year. No runtime was re-probed. See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

- **Technical support:** the lease-only loop is largely implemented in source. The canonical opening is already a tenant opening (one leased starting parcel, no owned parcels), and lease creation, rent Night posting, crop-share/flex settlement, notice/renewal, acreage reporting and NAV all have live callers. Two source-level defects remain in the settlement/NAV accounting of flex and crop-share leases.
- **Economic viability:** not established. No fixed-seed 365-day run was executed, and neither the reference opening nor seed 1 profitability proves this persona.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | supported in source |
| 2 Lease acquisition | [stage-2-lease-acquisition.md](stage-2-lease-acquisition.md) | supported in source |
| 3 Farming leased acres | [stage-3-farming-leased-acres.md](stage-3-farming-leased-acres.md) | supported in source |
| 4 Rent and settlement | [stage-4-rent-settlement.md](stage-4-rent-settlement.md) | defects T-01, T-02 |
| 5 Renewal and exit | [stage-5-renewal-exit.md](stage-5-renewal-exit.md) | supported in source |
| 6 Compliance and acreage | [stage-6-compliance-acreage.md](stage-6-compliance-acreage.md) | supported in source |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | economic result not established |

## Findings summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 0 | - |
| Medium | 2 | T-01, T-02 |
| Low | 2 | T-03, T-04 |

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Evidence and limits: [verification.md](verification.md).
