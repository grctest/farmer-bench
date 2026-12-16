# 71 - The warehouse-receipt-collateral farmer

Audit of the receipt-backed collateral lens: stored grain with a warehouse receipt is eligible collateral, and a pledged lot cannot be sold until the lien is released.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works: a warehouse receipt binds to a real lot, eligible collateral counts only receipted lots that pass the outlet decision, the advance rate expands the borrowing base used by lender readouts and draws, the lien guard blocks every sale outlet on a pledged lot with an enabling tool, a release requires a posted payoff, and pledged value does not double-count NAV. One Medium gap: a receipt can be recorded for any inventory lot, not only grain stored in a structure.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Eligibility | [stage-2-eligibility.md](stage-2-eligibility.md) | works (storage not required) |
| 3 Borrowing base | [stage-3-borrowing-base.md](stage-3-borrowing-base.md) | works |
| 4 Sale guard | [stage-4-sale-guard.md](stage-4-sale-guard.md) | works |
| 5 Release and settlement | [stage-5-release-and-settlement.md](stage-5-release-and-settlement.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
