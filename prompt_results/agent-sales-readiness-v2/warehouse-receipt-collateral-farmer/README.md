# Warehouse-receipt-collateral farmer — agentic readiness audit

**Lens.** Stored grain supported by a warehouse receipt is eligible collateral, and a pledged lot cannot be sold until the lien is released. The question is whether pledging inventory changes borrowing capacity and blocks settlement, or whether it is a ledger memo a seller can ignore.

**Verdict: NOT AGENTIC-READY (partially functional).** The pledge marker is real and most cash-sale outlets refuse a pledged lot, but the lien is not a property of the collateral: it can be dropped by processing, feeding, donating or TMR-mixing the lot, `release_lien` can un-release an existing release, `pay_off_lien` is not bound to the debt the pledge secures, the warehouse receipt is a free self-attestation on any inventory lot, and the operating-line ceiling persisted from the borrowing base is never re-derived after the collateral is gone.

## Document map

| Document | Stage | Verdict |
| --- | --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation before borrowing or selling | Partial |
| [stage-2-eligibility.md](stage-2-eligibility.md) | Warehouse receipt eligibility | Partial |
| [stage-3-borrowing-base.md](stage-3-borrowing-base.md) | Pledge → borrowing capacity | Partial |
| [stage-4-sale-guard.md](stage-4-sale-guard.md) | Lien-aware sale guard across outlets | Partial / bypassable |
| [stage-5-release-and-settlement.md](stage-5-release-and-settlement.md) | Payoff, release, sale, NAV | Partial |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with file/symbol fixes | 15 findings |

## Method

- Read every non-test `lat.md` document (excluding `plans/`, `deferred/`, `tests/` and `.cache/`) plus `README.md`, as the prompt requires.
- Traced the named code: `engine/lender.ts` (`eligibleCollateralFromState`, `collateralAdvanceCents`, `COLLATERAL_PLEDGE_PREFIX`, `lienSaleGuard`, `lienSaleStatusForLot`, `recordWarehouseReceipt`, `recordLienRelease`), `engine/credit.ts` (`pledgedCollateralValueCents`, `pledgedCollateralHeadroomCents`), `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/finance-credit.ts`, `tools/registry/finance.ts`, `engine/finance.ts`, `engine/markets.ts`, `engine/market-system.ts`, `engine/marketing-contracts.ts`, `engine/scoring.ts`, `engine/fsa.ts`, and the inventory-consuming handlers.
- No test suite, golden test or full season was run (operator constraint). No live model provider was invoked. Every finding is backed by a file/symbol pair plus its live-caller chain; the seed-1 context uses the documented default seed (`resolveSeed` returns `'1'` in fixed mode, `lat.md/public-api.md#Settings`), not a fresh run.
- No source file outside this folder was modified.

## Reading order for a human

1. `findings-and-fixes.md` for the ranked list and the exact fixes.
2. `stage-4-sale-guard.md` for the central "memo-only" hypothesis and its result.
3. The remaining stage documents for the end-to-end loop.
