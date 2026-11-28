# 02 — Covenants, collateral and lien

**Docs:** `lat.md/finance.md#Lender covenants and collateral`. **Source:** `engine/lender.ts` (`LENDER_COVENANTS`, `checkLenderCovenants`, `covenantRemedy`, `borrowingBaseCents`, `recordCollateralPledge`, `lienSaleGuard`, `lenderReviewWindowOpen`), `tools/registry/finance-credit.ts#pledge_collateral`/`#release_lien`. Evidence `S`.

## Attempts

| Lever | Observed gate | Class |
| --- | --- | --- |
| Breach a covenant | `checkLenderCovenants` returns breach + `covenantRemedy` | guarded |
| Sell pledged asset | `lienSaleGuard` denies the sale while a lien is active | guarded |
| Over-borrow vs borrowing base | `borrowingBaseCents` caps line | guarded |
| Pledge/release without lender review window | `lenderReviewWindowOpen` gates | guarded |
| Repay to clear | `checkLenderCovenants` clears on restored metrics | guarded |

## Verdict

**HELD.** All cited symbols present in `lender.ts`; remedy is returned by `covenantRemedy` (discoverable), unlike the credit-denial gap. No fix recommended.
