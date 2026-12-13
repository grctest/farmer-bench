# Collateral and lien release - entity readiness audit

Entity: `collateral and lien` (Collateral, the pledge/release gate on asset sales).
Method: source-only re-audit of current `src/` on 2026-12-13; no tests, dispatcher probes,
live providers or runtime runs were executed.

## Verdict

- Overall: **Partially functional** (technical support), **not established** (economics).
- Technical support: the pledge -> payoff -> release -> sale-gate loop is registered,
  reachable, dispatched, persisted and observed, and most sale outlets honour it. However,
  several inventory-consuming outlets still bypass the guard, and the covenant marker is
  applied inconsistently.
- Economic viability: not established. No fixed-seed 365-day run was executed; there is no
  committed collateral-specific economic artifact.

## Fixed audit setup

- Seed/ruleset/scenario/horizon: none executed (source-only). Runtime: not re-probed.

## Severity counts

- Critical: 0
- High: 1 (LIEN-05)
- Medium: 3 (LIEN-06, LIEN-07, LIEN-08)
- Low: 2 (LIEN-09, LIEN-10)

## Prior caveats re-checked

- LIEN-01 (canonical schemas admit handler-read aliases): **resolved** for the canonical
  `pledge_collateral`/`release_lien`/`get_lender_status`; the finance alias table
  (`input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS`) carries `loanId`/`loan_id`,
  `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent` and the RMA deadline
  labels for the tools that read them.
- LIEN-02 (`whatIf` lender readout publishes a caller-influenced top-level `rateBps`):
  **partially resolved**. Top-level `rateBps` now reads the persisted rating; the remaining
  caller influence is inside `guarantee.effectiveRateBps` under `whatIf` (LIEN-09).
- LIEN-03 (sale-outlet enumeration): informational; this audit re-enumerated the call sites
  and found unguarded consumers (LIEN-05).
- LIEN-04 (alias tool names lack fallback arg keys): `record_lien_release` still lacks
  `loanId` while `record_collateral_pledge` has it; the release handler does not read it
  (LIEN-10).

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-identity-terms.md](stage-1-identity-terms.md) | 1. Identity and terms |
| [stage-2-opening-eligibility.md](stage-2-opening-eligibility.md) | 2. Opening and eligibility |
| [stage-3-pricing-settlement-math.md](stage-3-pricing-settlement-math.md) | 3. Pricing and settlement math |
| [stage-4-nightly-life-deadlines.md](stage-4-nightly-life-deadlines.md) | 4. Nightly life and deadlines |
| [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) | 5. Cross-instrument gates |
| [stage-6-reputation-standing.md](stage-6-reputation-standing.md) | 6. Reputation and standing |
| [stage-7-observation-alerts.md](stage-7-observation-alerts.md) | 7. Observation and alerts |
| [stage-8-failure-modes-recovery.md](stage-8-failure-modes-recovery.md) | 8. Failure modes and recovery |
| [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) | 9. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Sources read, commands not run, evidence classes |

## Primary source anchors

- `src/farmbench/engine/lender.ts#LENDER_COVENANTS`, `#COVENANT_THRESHOLDS`,
  `#COVENANT_CHECK_DAY`, `#GUARANTEE_FEE_BPS`, `#lienSaleGuard`,
  `#lienSaleStatusForLot`, `#pledgedSaleAllowed`, `#recordCollateralPledge`,
  `#recordLienRelease`, `#hasWarehouseReceipt`, `#eligibleCollateralFromState`,
  `#checkLenderCovenants`, `#guaranteePricingCents`.
- `src/farmbench/tools/registry/finance-credit.ts` (`pledge_collateral`, `release_lien`,
  `pay_off_lien`, `record_warehouse_receipt`, `record_collateral_pledge`,
  `record_lien_release`), `src/farmbench/tools/registry/finance.ts` (`get_lender_status`).
- `src/farmbench/engine/markets.ts#sellSpotLot` and every consuming outlet (see stage 5).
