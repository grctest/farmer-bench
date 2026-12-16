# Stage 7 - Profit

Verdict: **Not verifiable**. Evidence class: **source-verified arithmetic**; persona economics not established.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Care, housing, husbandry, transport and sale tools are registered. |
| Reachable | pass | A herd can be cared for and sold at a premium. |
| Executed | pass | Engine mutations traced. |
| Effective | partial | Premium multiplier is live; bedding penalty is double for poultry (WP-09). |
| Observable / recoverable | pass | Welfare report discloses band and care ages. |
| Settled / durable | pass | Costs and proceeds post once. |
| Repeatable / economical | **not established** | No fixed-seed high-welfare vs low-welfare lane measures premium against care cost. |

## Reconciliation

- Care/housing/training/transport/disposal/treatment costs: ledger debits.
- Premium cash: `welfarePremiumMultiplier` on the sale price.
- Blocked sales and mortality: sale gate and herd tick.
- Terminal NAV: `computeNav`.

## Result

- Technical support: **partial**.
- Economic viability: **not established**; the premium is a small multiplier and the care cost is real, but the net sign is unmeasured.
