# Warehouse-receipt-collateral farmer

Narrow sales lens: stored grain supported by a warehouse receipt is eligible collateral,
and a pledged lot cannot be sold until the lien is released.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe, harness run, test
suite or live model provider was used. Every claim is **source-verified**; runtime
behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the loop is real. `record_warehouse_receipt` stamps a receipt
  marker, `pledge_collateral` records a pledge and expands the operating-line draw
  headroom at 60% of value, the main grain/elevator/direct/forward/equipment sale outlets
  consult the lien guard, and `pay_off_lien` -> `release_lien` clears the block. Pledged ids,
  payoff readiness and release state are readable on `get_lender_status`.
- **Economic result:** the collateral is not a single authority. Pledged grain is counted
  twice against the draw ceiling (once in the borrowing base, once as pledge headroom),
  the spot sale guard can check a different lot than the one that settles, several
  lot-consuming outlets never consult the lien gate, and a pledge is not bound to any
  debt, so it can be released after re-borrowing. `LIEN_LOCK_MODE` is still `memo_only`
  with no Night enforcement.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-eligibility.md](stage-2-eligibility.md) | Eligibility |
| [stage-3-borrowing-base.md](stage-3-borrowing-base.md) | Borrowing base |
| [stage-4-sale-guard.md](stage-4-sale-guard.md) | Sale guard |
| [stage-5-release-settlement.md](stage-5-release-settlement.md) | Release and settlement |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Evidence, limits and queries |

## Design references

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`
- `lat.md/marketing-channels.md#Forward contracts and collections`
- `lat.md/finance.md#Ledger`
- `lat.md/scoring.md` (NAV buckets and forced-liquidation basis)
- `lat.md/invariants.md`

## Finding counts

Critical 0 · High 3 · Medium 3 · Low 2

Central symbols: `src/farmbench/engine/lender.ts#eligibleCollateralFromState`,
`#lienSaleGuard`, `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral`,
`src/farmbench/tools/registry/markets-tool-sell-spot.ts`.
