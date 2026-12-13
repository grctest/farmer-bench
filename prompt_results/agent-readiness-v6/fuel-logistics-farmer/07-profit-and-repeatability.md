# Stage 7 - Profit and repeatability

Source-only: no fixed-seed 365-day run. Claims **source-verified**; economics are source arithmetic.

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | `refuel` (73), `order_input`, machinery status registered once. |
| Reachable | Pass | Machinery domain active at opening; yard has 1,000 L. |
| Executed | Pass | Handlers mutate; deliveries settle on the morning machinery pass. |
| Effective | Partial | Price/tier/burn/delivery move real state; replenished fuel cannot be drawn (FG-1). |
| Observable | Partial | Tanks, usable litres, lots, pending deliveries and quotes are visible; delivered-lot grade is not, and there is no alert that the yard fuel is unusable. |
| Settled | Partial | Prepaid/inventory conversions post once with duplicate-lot protection; FG-3 writes cash from a field. |
| Repeatable | Partial | Multiple cycles work only while the opening lot lasts. |
| Economical | Not established | No run; tier savings (<=5%) vs a 15c/L delivery fee mean small orders are uneconomic. |

## Cycle arithmetic (source-derived)

- 1,000 L at 120c/L base + 15c/L delivery = 135,000 cents gross; 5% tier discount -> 128,250 cents. Pump: 1,000 x 140 = 140,000. Tiered delivery saves ~11,750 cents at 1,000 L.
- Burn prices at the delivered quote regardless of stock origin, so the ledger fuel expense exceeds the cash paid for old stock; the inventory credit absorbs the difference until the lot is exhausted.
- Dry-tank recovery: the machine pauses, the agent refuels and reactivates. It works with the opening lot; after that the refuel draw refuses ungraded delivered fuel.

## Technical support vs economic viability

- Technical support: **partial** (FG-1 is a loop blocker after the opening stock).
- Economic viability: **not established**; needs a fixed-seed run with documented purchase and work policy.
