# Findings and fixes

Severity-ranked, all source-verified (no runtime probe; the Bun runtime is not installed here).

## F1 — HIGH: `sell_product` checks the lien against the product id, not the lot id

- Where: `src/farmbench/tools/registry/markets.ts` `sell_product` handler (tool at line 902) calls `lienSaleGuard(state.programsState?.applications ?? [], product)` at line ~991, while the handler has already resolved the sold `lot` and every other outlet passes `lot.id` (e.g. the same file line ~754, `market-system.ts` line 1568, `manure.ts` line 90).
- Why it matters: pledge markers are recorded per lot/asset id (`COLLATERAL_PLEDGE_PREFIX`, `lender.ts#recordCollateralPledge`), so a pledged processed/livestock-product lot is never matched and the sale succeeds without a lien release. `fishLienSaleGuard` exists precisely because a product-scoped check was recognised as unsafe for fish (`lender.ts` lines 908–930).
- Fix: pass `lot.id` (the resolved sold lot) to `lienSaleGuard`, and reuse `lienSaleStatusForLot` for the refusal payload so the enabling tool and the lot badge agree.

## F2 — MEDIUM: default-settlement liens are memo-only

- Where: `src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE` is `'memo_only'` (lines ~355–380).
- Why it matters: a buyer/forward default can note a lien in the ledger memo instead of locking the asset; explicit pledges are still refused at the tool layer, so the hole is limited to default-derived liens.
- Fix: if default liens are meant to bind, write the pledge marker on default and let the existing guard block; otherwise document the limit in `finance.md`.

## F3 — LOW: covenants are priced only from day 306

- Where: `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY` = 306 and the early return in `#checkLenderCovenants`.
- Fix: keep the window but publish it as an alert earlier (e.g. a "covenant review in N days" deadline), or check cheaply every Night and price only in the window.

## F4 — LOW: no committed lender probe
- Where: lender/credit unit suites exist but no artifact records the blocked sale or the fee posting.
- Fix: add a scripted probe that pledges `L-…`, attempts `sell_product`, expects `SALE_REQUIRES_LIEN_RELEASE`, then breaches a covenant and asserts one `professional_fees`/`cash` posting and a nonzero spread step-up.

## Verdict

Covenant remedies genuinely move cash and rates, and most sale outlets honour the lien; the `sell_product` product-vs-lot id is the one concrete guard hole.
