# Stage 2 — Capital (v4)

**Works.** `request_credit` now ignores caller rating and filing booleans and derives them from state (`src/farmbench/tools/registry/finance-credit.ts:136-158`); NAV comes from `computeNav(state).total` (`:175`) and DSCR is derived (`:181`); FSA products are capped via `CALIBRATED_LENDERS` (`:159-167`). **Fixed since v3:** `pledge_collateral` now actually raises capacity because `borrowOperatingLine` adds `pledgedCollateralHeadroomCents` to the line cap (`src/farmbench/engine/finance.ts:229-242`, `credit.ts:651`, LE-04). Covenants fire on real term-loan ids (LE-05 FIXED) and emergency micro-credit is correctly period-rated (LE-12 FIXED).

**Residual.** Commercial products still have an `Infinity` cap (`finance-credit.ts:166`, LE-03); `pledge_collateral` still does not alias `valueCents` (NEW-3 PARTIAL). Source-verified, runtime not re-probed.
