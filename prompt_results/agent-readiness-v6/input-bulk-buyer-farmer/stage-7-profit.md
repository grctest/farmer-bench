# Stage 7 — Profit

Compare bulk, just-in-time, shocked and overbought strategies through input
consumption, work completion, crop sale gates, cash, inventory and NAV.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Buy, refuel, plant, sell tools registered |
| Reachable | Pass (source) | Cash gates at buy/refuel |
| Executed | Partial | Buy/refuel/deliver traced; full consumption-to-sale not re-probed |
| Effective | Partial | Inventory carries paid cost into NAV |
| Observable/recoverable | Pass (source) | Short- and stock-out codes are specific |
| Settled/durable | Pass (source) | Prepaid → inventory once; carry bounded |
| Repeatable/economical | **Not established** | No 365-day run |

## Trace

- **Money path.** Buy debits prepaid / credits cash (`input-market.ts:920`);
  delivery debits inventory / credits prepaid (`input-market.ts:1076`); carry
  debits storage / credits cash under shocks (`finance-system.ts:88`).
- **Consumption.** Work orders consume input and fuel; crop sale gates settle
  revenue (outside this persona's traced depth).
- **NAV.** `computeDetailedNav` values inventory; overbought stock shows as an
  asset but ties up cash and incurs bounded carry under shocks.
- **Source symbols.** `placeInputOrder`, `deliverDueInputOrders`,
  `inventoryCarryChargeNight`.
- **Evidence class.** source-verified skeleton.

## Result

**Technical:** buying, bulk tiers (where published), delivery, shocks and carry
are coherent. **Economic:** not established. Whether bulk beats just-in-time
depends on discount size (absent for chemicals/fuel via `order_input`), the dead
energy leg, and carry cost; none can be claimed profitable without a fixed-seed
365-day run. Source arithmetic suggests the *diesel* bulk edge is thin through
`order_input` (no supplier tier) versus `refuel` (5% at 1,000 L), but this is a
hypothesis, not a measured result.
