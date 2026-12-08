# Warehouse-receipt-collateral farmer

Narrow sales lens: stored grain supported by a warehouse receipt is eligible collateral,
and a pledged lot cannot be sold until the lien is released.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Nothing was run; claims are
**source-verified** unless labelled otherwise. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the receipt, pledge, payoff, release and sale-guard tools exist and
  are reachable. `lienSaleGuard` is enforced at spot, forward delivery, Night close, leases,
  machinery, structures, specialty, manure and power-export outlets. The pledge/release
  records are persisted and the release is payoff-gated.
- **Economic result:** a warehouse receipt - not a pledge - is what enters the borrowing
  base, so pledging adds no credit once the receipt exists. NAV is deliberately lien-agnostic,
  so releasing a lien moves no NAV bucket. `pay_off_lien` pays the whole operating line to
  release a single collateral and can issue a payoff artifact for free when the line is zero.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-eligibility.md](stage-2-eligibility.md) | Eligibility |
| [stage-3-borrowing-base.md](stage-3-borrowing-base.md) | Borrowing base |
| [stage-4-sale-guard.md](stage-4-sale-guard.md) | Sale guard |
| [stage-5-release-settlement.md](stage-5-release-settlement.md) | Release and settlement |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Evidence and limits |

## Design references

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`
- `lat.md/marketing-channels.md#Forward contracts and collections`
- `lat.md/finance.md#Ledger`
- `lat.md/scoring.md`
- `lat.md/invariants.md`

## Finding counts

Critical 0 · High 1 · Medium 3 · Low 2

## Enhancement pass

Verdict re-derived from current source: **Partially functional -> Partially functional**
(unchanged; all six original findings reproduced).

Counts: 6 confirmed / 0 corrected / 0 invalidated / 1 new (Medium 1).
Enhanced totals: Critical 0 · High 1 · Medium 4 · Low 2. Runtime behaviour was
**not re-probed**; every claim remains source-verified.
