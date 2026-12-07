# Stage 7 - Profit

Reconcile care, housing, training, transport, disposal and treatment costs against premium cash,
blocked sales, mortality and terminal NAV; repeat a care-and-sale cycle and cross a year boundary.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | Costs and revenues post through the shared ledger. |
| Reachable | Pass | All routes reachable with cash/stock. |
| Executed | Pass | Balanced entries in care (`animal-care.ts:562-578`), housing, transport, processing. |
| Effective | Pass | Premium multiplies settlement (stage 6); mortality reduces effective head (`livestock-processing.ts:1146`). |
| Observable | Pass | `get_finance`, `get_nav_breakdown`. |
| Settled | Pass | `postLedgerEntry`; NAV via `computeNav` (`src/farmbench/engine/scoring.ts`). |
| Repeatable | Not established | A second cycle/year boundary was not probed. |

## Trace

- Cost sources: care supplies/wages; housing builds; routine procedure + complication
  (`routine-husbandry.ts:302-329`); transport shrink/mortality.
- Revenue: premium-adjusted sale price (`livestock-welfare.ts:77-93`).
- Ledger: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`).
- NAV: `computeNav` includes livestock, housing and inventory.
- Source symbols: `WELFARE_MAX_PREMIUM` `src/farmbench/engine/livestock-welfare.ts:30`,
  `WELFARE_MINIMUM_STANDARD` `src/farmbench/engine/livestock-constants.ts:7`.
- Evidence class: source-verified arithmetic; **historical** for profitability.

## Result

- **Technical support:** yes - premium, floor, mortality and costs are connected.
- **Economic viability:** not verifiable. The premium band is at most +8% while the below-standard
  multiplier bottoms at 0.9, so the welfare edge is narrow versus care/housing cost (WP-50-B).
  Seed 42 was not run; neither seed-1 nor generic reference profitability would establish this
  persona.
