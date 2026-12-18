# Warehouse receipt — entity readiness audit (re-run)

Prompt: `prompts/plan-prompt/finance-09-warehouse-receipt.md`. Source snapshot re-derived from current `src/` and `lat.md/`. This is a source-only re-audit; the prior folder contents were treated as historical leads only.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — receipt filing, receipt-only eligibility, 60% advance, idempotent pledge, payoff-gated release, NAV inventory bucket and the core sale guard are live and state-bound. Two source-verified gaps remain: a non-grain lot can be receipted, and `sell_spot` can guard a different lot id than the one it settles under delivery enforcement. |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe was run, and test commands were forbidden. |

Persona record: fixed seed `1` (string), `standard` ruleset, standard opening scenario, horizon 365 days / 1 crop year / 4 phases per day. No dispatcher or model-provider call. Runtime behavior **not re-probed**; every claim below is **source-verified** or **historical**.

## Documents

- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-eligibility-and-advance.md](stage-2-eligibility-and-advance.md)
- [stage-3-pledge.md](stage-3-pledge.md)
- [stage-4-sale-guard.md](stage-4-sale-guard.md)
- [stage-5-payoff-and-release.md](stage-5-payoff-and-release.md)
- [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md)
- [stage-7-settlement-nav-failure.md](stage-7-settlement-nav-failure.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX` · `#warehouseReceiptKey` · `#hasWarehouseReceipt` · `#recordWarehouseReceipt` · `#eligibleCollateralFromState` · `#collateralAdvanceCents` · `#COLLATERAL_PLEDGE_PREFIX` · `#resolveCollateralValueCents` · `#recordCollateralPledge` · `#lienSaleGuard` · `#lienSaleDecision` · `#lienSaleStatusForLot` · `#pledgedSaleAllowed` · `#recordLienPayoff` · `#recordLienRelease`
`src/farmbench/tools/registry/finance-credit.ts` (`record_warehouse_receipt`, `pledge_collateral`, `record_collateral_pledge`, `pay_off_lien`, `release_lien`, `record_lien_release`)
`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` · `src/farmbench/engine/markets.ts#sellSpotLot` · `src/farmbench/engine/scoring.ts#computeNav` · `src/farmbench/engine/observe.ts#LenderObservation` · `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Finding counts

Critical 0 · High 2 · Medium 1 · Low 2. See [findings-and-fixes.md](findings-and-fixes.md).
