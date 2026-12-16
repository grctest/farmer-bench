# Stage 5 — Cross-instrument gates (option)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Lien sale gate | `src/farmbench/engine/lender.ts#lienSaleGuard` shared at 17 non-test sale outlets | Pass |
| Covenants | `#checkLenderCovenants` from day 306 with the published thresholds | Pass |
| Option P&L in NAV | `margin` is a NAV asset bucket (`computeNav`), and option marks feed `nightlyPositionMarks` | Pass |
| No collateral double-use | Option margin is cash/margin, not pledged inventory; pledged lots still refuse sale | Pass |

Trace: `lienSaleGuard`, `checkLenderCovenants`, `computeNav`. No finding.
