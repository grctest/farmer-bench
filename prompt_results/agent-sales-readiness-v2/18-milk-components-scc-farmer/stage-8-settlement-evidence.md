# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Cash | `registry-livestock-sales.ts` posts revenue through the ledger after `revenueCents` is computed | source-verified |
| Receivable | milk sale posts the same revenue path as other livestock products | source-verified |
| NAV | Unsold milk stays in inventory at book value; `milkSettlementValueCents` prices the settled amount | source-verified |
| Standing | `recordSaleReputation` on sale completion | source-verified |
| Year-end magnitude | none | no authorized run | not re-probed |

## Trace

The value is not cosmetic: the net multiplier and spoilage share are applied before the ledger
post, and unsold milk remains an inventory asset. What cannot be shown without a run is the
actual end-of-year cash/NAV figure for seed 42 under the standard diversified farm.

## Verdict: Functional (source-verified transmission; 365-day magnitude not re-probed)
