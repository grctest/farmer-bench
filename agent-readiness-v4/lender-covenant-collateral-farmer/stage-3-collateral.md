# Stage 3 — Collateral (v4)

## Intended behavior

`prompts/43` §3.3 and `lat.md/finance.md#Lender covenants and collateral` require pledge/release to mutate state, lien-sale guards to block guarded sales, and pledged value to unlock borrowing-base draws.

## Current state

**Works.** `pledge_collateral` and `release_lien` mutate `programsState.applications`/funds and emit notices (`src/farmbench/tools/registry/finance-credit.ts:460-531,536-584`; `src/farmbench/engine/lender.ts#recordCollateralPledge:363-374`). `lienSaleGuard` is wired into real sell tools (`src/farmbench/tools/registry/markets.ts:172-186,1108-1115`, `market-channels.ts:219-226`). **LC-5 FIXED:** `src/farmbench/engine/finance.ts#borrowOperatingLine:237-243` now caps draws at `operatingLineCents + pledgedCollateralHeadroomCents(funds)`, so pledging genuinely raises the usable line. `pledge_collateral` derives `collateralValueCents` from the referenced machine/structure/lot resale value when the caller omits it (`finance-credit.ts:481-492`) and reports derived headroom (`:525-528`). **LC-5b/LC-2 FIXED:** one 60% advance rate (`src/farmbench/engine/lender.ts:27` = `COLLATERAL_ADVANCE_PCT / 100`, `src/farmbench/engine/credit.ts:635`), and `collateralValueCents`/`documents`/`whatIf` are present in every fallback schema (`src/farmbench/tools/input-schema-fallbacks.ts:164-260,268-269`). **LC-4 FIXED:** `eligibleCollateralFromState` includes owned-land equity (`lender.ts:141-147`).

**Broken/missing.** LC-16 still-open: scoring has no lien/collateral bucket (`src/farmbench/engine/scoring.ts`), so a pledged asset scores identically in both NAV bases. Runtime pledge/line probe not re-run in v4 (source-verified).

## Fix

None for the pledge/line loop; add a lien/collateral NAV treatment under LC-16 if scoring should reward discipline, and keep a pledge→draw regression.

## Verdict

Collateral is fully wired: pledging now unlocks credit, values are state-derived, and guarded sales are blocked.
