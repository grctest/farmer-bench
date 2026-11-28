# Stage 4 — Lien guard

The guard must gate the sales handler, not merely produce a notice.

## Intent (docs)

`lat.md/finance.md#Lender covenants and collateral`: lien release recorded before sale; guard is the enforcement point.

## Source-verified

- `src/farmbench/engine/lender.ts#lienSaleGuard:661-669` composes `isCollateralPledged` and `hasLienRelease` into `pledgedSaleAllowed:679-691`, which returns `allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE'`. **[source-verified]**
- The 14 live callers listed in [stage 3](03-sale-probe.md) all use the result in an early-return branch *before* ledger posting, so the guard is authoritative. **[source-verified]**
- `src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE:376` = `'memo_only'` and `describeLienLock:379-390` returns `enforced:false`. These describe a "hard lock", which is deliberately not implemented; they do not describe the sale guard, which *is* enforced. No live caller exists for either symbol. **[source-verified]**

## Verdict

**Works, with a documentation trap.** A published helper advertises `enforced:false` and stale rationale even though the actual guard is live everywhere. Low severity (F2) because no agent surface calls it.
