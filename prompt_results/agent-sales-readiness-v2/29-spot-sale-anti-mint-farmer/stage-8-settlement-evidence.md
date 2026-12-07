# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash/receivables/NAV/buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Cash posting | markets.ts:958-1012; friction markets-tool-sell-spot.ts:759-784 | source-verified | Real cash |
| Buyer standing update | `recordBuyerSale` markets-tool-sell-spot.ts:745-749 | source-verified | Persisted reputation |
| Window-miss standing | markets-tool-sell-spot.ts:824-861 | source-verified | Persisted |
| NAV | cash/ledger feed scoring (see [[lat.md/scoring.md]]) | committed-artifact | Assets counted |
| 365-day run | not re-probed | - | **Not re-probed** |

## Trace

The sale writes cash, a ledger entry, inventory reduction and a buyer-standing record in one transition. A fixed-seed run would therefore show a real cash delta, not a notice. I did **not** run the harness, so I cannot assert a specific year-end NAV; the reference baseline in README.md states the shipped scripted driver is unprofitable on seeds 1-3, which is a committed-artifact statement about the whole farm, not this lens.

## What is broken/missing

Runtime settlement is source-verified only. To close it, run a fixed-seed dispatcher probe (seed 42, standard diversified farm, 365 days) that lists a lot, sells it, and asserts `cashDelta == revenueCents - friction.totalCents`. This is the "not re-probed" gap in [verification.md](./verification.md).
