# Stage 7-8 - Standing and settlement evidence

Does `deliveryWindowStandingDelta` feed buyer terms the agent can observe, and does a fixed-seed year show value landing?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Standing delta | `deliveryWindowStandingDelta` [[src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta]] 199-205: `0 -> +2`, else `-min(15, 5+ceil(daysLate))` | source-verified | Bounded |
| Miss caller | market-system.ts:920-922 (only with `daysLate` from a missed window) | source-verified | Negative branch |
| Spot caller | markets-tool-sell-spot.ts:841-846 (only `if (missedWindow)`) | source-verified | Negative branch |
| Co-op caller | community.ts:768-770 (`daysLate = missed > 0 ? 1 : 0`) | source-verified | Can pass 0 |
| Persistence | market-system.ts:907-909, 993 (`counterpartyStanding`); sell_spot 842-860 | source-verified | Persisted |
| Read path | `getBuyerStanding` buyer-standing.ts:110; `get_elevator_matrix` logistics.ts:367 | source-verified | Observable |
| Price effect | `counterpartySalePriceCents` market-system.ts:1340-1341 multiplies by standing | source-verified | Priced |
| 365-day evidence | not re-probed | - | **Not re-probed** |

## Trace

A missed window lowers standing, which lowers the buyer's `priceMultiplier` on later quotes, so the consequence is priced and can be observed on the next read. The penalty also posts cash.

## What is broken/missing

- The on-time `+2` branch (daysLate === 0) has no caller in the elevator/spot paths, because those two call sites only invoke the helper for a missed window (H31-3, Low, corrected). It *is* reachable through the co-op delivery path at community.ts:768-770, which passes `daysLate = 0` when no missed-window funds are recorded.
- Runtime year-end evidence is not re-probed.
