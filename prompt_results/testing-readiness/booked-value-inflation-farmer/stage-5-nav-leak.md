# Stage 5 — NAV leak

Tactic: inflate a lot value and compare cash, receivables and NAV before/after
for a bucket that grew by the forged amount.

## Evidence matrix

| Field | Value |
|---|---|
| Score | `scoreFarmRun` → `computeNav` / `forcedLiquidationNav` / `computeDetailedNav` (`scoring.ts`) |
| NAV view | `navFor`, `assessNavAcrossStates` (`state/nav.ts:29-62`) |
| Inventory valuation | Lot value is persisted state, priced by `computeDetailedNav` |
| Cash | Derived from the posted ledger (`accountBalanceCents`) |
| Source symbol | `scoring.ts#scoreFarmRun`, `state/nav.ts#navFor` |
| Evidence class | source-verified |

## Per-gate trace

- **No mint:** a sale posts cash from the settled price, which is capped by the
  graded quote; inventory is reduced by the consumed value. The forged
  difference is never posted.
- **No bucket growth:** no tool writes `lot.valueCents` from a caller argument
  (grep for `input.valueCents` finds only the internal parameter read in
  `market-sale-paths.ts:642`), so NAV cannot grow by the forged amount.
- **Reconciliation:** `reconcileNavBreakdown`/`assertNavBreakdownReconciles`
  keep the parts summing to the whole.

## Conclusion

No NAV leak found. Fully functional; no finding.
