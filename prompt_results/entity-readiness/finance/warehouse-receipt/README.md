# Warehouse receipt - entity readiness audit

Entity: the warehouse receipt on stored grain (state-bound eligibility -> idempotent pledge ->
borrowing-base advance -> hard sale guard -> payoff-gated release -> single settlement ->
one NAV bucket).

Method: source-only re-audit of current `src/` on 2026-12-13; no tests, dispatcher probes,
live providers or runtime runs were executed.

## Verdict

- Overall: **Partially functional** (technical support), **not established** (economics).
- Technical support: the receipt -> pledge -> advance -> payoff -> release chain exists and is
  observed; the sale guard is hard at most outlets but is still bypassed at several
  stored-grain consumers, and a product-key guard can miss a lot-level pledge.
- Economic viability: not established. No fixed-seed 365-day run was executed and no
  warehouse-receipt committed artifact proves an economic effect.

## Fixed audit setup

- Seed/ruleset/scenario/horizon: none executed (source-only). Runtime: not re-probed.

## Severity counts

- Critical: 0
- High: 1 (WR-06)
- Medium: 3 (WR-05, WR-07, WR-08)
- Low: 1 (WR-09)

## Prior caveats re-checked

- WR-01 (receipted grain from total inventory): **resolved** -
  `eligibleCollateralFromState` sums only lots with `hasWarehouseReceipt`.
- WR-02 (pledge of un-receipted lot): **resolved** - `INELIGIBLE_COLLATERAL` with
  `enablingTool: record_warehouse_receipt`; unknown lots are rejected.
- WR-03 (`pledgedSaleAllowed` omits `enablingTool`; crop-key fallback): partially true.
  The public `lienSaleGuard` adds the `enablingTool` through `lienSaleDecision`, but some
  outlets still check a product/crop key instead of the lot id (WR-07).
- WR-04 (no receipt observation view): **confirmed** (WR-08).

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-identity-terms.md](stage-1-identity-terms.md) | 1. Identity and terms |
| [stage-2-eligibility-advance.md](stage-2-eligibility-advance.md) | 2. Eligibility and advance |
| [stage-3-pledge.md](stage-3-pledge.md) | 3. Pledge |
| [stage-4-sale-guard.md](stage-4-sale-guard.md) | 4. Sale guard |
| [stage-5-payoff-release.md](stage-5-payoff-release.md) | 5. Payoff and release |
| [stage-6-observation-alerts.md](stage-6-observation-alerts.md) | 6. Observation and alerts |
| [stage-7-settlement-nav-failures.md](stage-7-settlement-nav-failures.md) | 7. Settlement, NAV and failure modes |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Sources read, commands not run, evidence classes |

## Primary source anchors

- `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `#warehouseReceiptKey`,
  `#hasWarehouseReceipt`, `#recordWarehouseReceipt`, `#resolveCollateralValueCents`,
  `#eligibleCollateralFromState`, `#collateralAdvanceCents`, `#recordCollateralPledge`,
  `#lienSaleGuard`, `#lienSaleStatusForLot`, `#pledgedSaleAllowed`, `#recordLienRelease`.
- `src/farmbench/tools/registry/finance-credit.ts` (`record_warehouse_receipt`,
  `pledge_collateral`, `pay_off_lien`, `release_lien`), `src/farmbench/tools/registry/finance.ts`
  (`get_lender_status`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`sell_spot`).
- `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
