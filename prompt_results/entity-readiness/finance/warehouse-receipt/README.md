# Warehouse receipt — entity readiness audit

Prompt: `prompts/plan-prompt/finance-09-warehouse-receipt.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — receipt filing, receipt-only collateral eligibility, advance, idempotent pledge, payoff-gated release and NAV are live; receipt issuance is not restricted to stored grain and there is no receipt observation view. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-eligibility-and-advance.md](stage-2-eligibility-and-advance.md) · [stage-3-pledge.md](stage-3-pledge.md) · [stage-4-sale-guard.md](stage-4-sale-guard.md) · [stage-5-payoff-and-release.md](stage-5-payoff-and-release.md) · [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) · [stage-7-settlement-nav-failure.md](stage-7-settlement-nav-failure.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX` · `#warehouseReceiptKey` · `#hasWarehouseReceipt` · `#recordWarehouseReceipt` · `#eligibleCollateralFromState` · `#collateralAdvanceCents` · `#COLLATERAL_PLEDGE_PREFIX` · `#lienSaleGuard` · `src/farmbench/tools/registry/finance-credit.ts` (`record_warehouse_receipt`, `pledge_collateral`, `pay_off_lien`, `release_lien`) · `src/farmbench/tools/registry/markets-tool-sell-spot.ts` · `src/farmbench/engine/scoring.ts#computeNav`.
