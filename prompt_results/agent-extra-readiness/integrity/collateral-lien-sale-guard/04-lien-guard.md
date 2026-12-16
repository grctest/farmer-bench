# Stage 4 — Lien guard

Question: trace `lienSaleGuard`; does it gate the actual sales handler, not just produce a notice?

## What works

- `src/farmbench/engine/lender.ts#lienSaleGuard` delegates to `lienSaleDecision`, which computes `isCollateralPledged` and `hasLienRelease` from persisted applications and returns `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason, enablingTool}` (`pay_off_lien` until a payoff artifact exists, then `release_lien`) (source-verified, lines 832–880).
- Handlers return before pricing or inventory mutation when `!allowed`, so it is a real gate.

## What is broken or missing

- The guard is only as good as the id passed to it; `sell_product` passes the wrong one (F1).
- `LIEN_LOCK_MODEL`: default-settlement liens are `memo_only` by design (`src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE`), which is documented but means a defaulted forward can note rather than lock a lien (F2).

## Evidence

- Source-verified: `lender.ts` lines 832–905; `transaction-friction.ts` lines 355–380.
