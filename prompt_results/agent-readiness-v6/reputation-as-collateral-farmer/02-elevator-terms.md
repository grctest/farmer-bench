# Stage 2 - Elevator terms

Elevator and haul settlement read buyer standing from state and apply it once to
the settlement price; the block and the price come from the same authority.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `sell_spot`, `settle_elevator`, `haul_load` | `marketsToolEntries`, `logisticsToolEntries` | Sale handlers | `buyerStandingBlock` + `getBuyerStanding` | Night close records prices | Buyer key `elevator` (staff contact resolves to the elevator authority) | Rejection names the enabling tool | Cash settles at the adjusted ticket | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:203-326`; `src/farmbench/tools/registry/logistics.ts:1554,1808` | source-verified |
| Price applied once | `settle_elevator` | `logisticsToolEntries` | `settle_elevator` invoke | `applyReputationTermsToSettlement(price, standing.score)`; the ticket's caller multiplier is refused | - | `applyReputationTermsToSettlement` floors at 0 and never lifts a zero bid | Ticket lines show the adjusted gross | - | `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement`, `#elevatorSettlementWithReputation`, `#buildSettlementTicket:970-1000` | source-verified |
| Buyer key binding | - | - | `buyerStandingKey`, `resolveBuyerStandingKey` | `elevator-staff` maps to `elevator`; processor ids resolve to the shared processor key | - | One authority for reads and writes | - | - | `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `#resolveBuyerStandingKey` | source-verified |
| Night sale path | - | - | `market-system` | `buyerStandingBlock(state,'elevator')` gates the Night settlement path | Night | - | Block reason + enabling tool | - | `src/farmbench/engine/market-system.ts:1573` | source-verified |
| Sale writes standing | - | - | `recordBuyerSale` -> `recordSaleReputation` | +2 for a sale >= 50,000c, else +1 | - | Persisted | - | - | `src/farmbench/engine/buyer-standing.ts#recordBuyerSale`; `src/farmbench/engine/reputation.ts#recordSaleReputation` | source-verified |

## Walk decision

- Better standing really changes price or terms at the elevator outlet:
  **present** (terms multiplier at settlement, price multiplier through
  `getBuyerStanding`).
- Fully functional: **yes**.
