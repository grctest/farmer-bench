# Stage 5 — Cross-instrument gates (futures)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Lien sale gate | `src/farmbench/engine/lender.ts#lienSaleGuard` shared at 17 non-test outlets | Pass |
| Covenants | `#checkLenderCovenants` from day 306; `accounts_payable` from a futures loss counts in current liabilities | Pass |
| Margin in NAV | `margin` is a NAV asset bucket in `src/farmbench/engine/scoring.ts#computeNav` | Pass |
| Loss liability | Unpaid futures loss posts to `accounts_payable`, which is counted in NAV obligations and working capital | Pass |
| Forced-sale interaction | Futures liquidation is separate from crop/inventory sale; pledged lots still refuse sale | Pass |

Trace: `lienSaleGuard`, `checkLenderCovenants`, `computeNav`, `futuresSettlementEntries`. No finding.
