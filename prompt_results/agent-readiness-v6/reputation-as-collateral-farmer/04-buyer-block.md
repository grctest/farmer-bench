# Stage 4 - Buyer block

`buyerStandingBlock` refuses a blacklisted buyer at every priced outlet with a
`BUYER_SUSPENDED` code. A persisted-list blacklist routes to the appeal tool; a
score-band blacklist only routes to a read-only status tool. REP-02.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Block authority | Every priced outlet (`sell_spot`, `sell_direct`, `sell_forage`, `sell_product`, `deliver_to_coop`, `trade_with_neighbour`, `haul_load`, `settle_elevator`, processing, negotiation session) | Various registries | Each handler | `buyerStandingBlock(state,buyerId)` returns `BUYER_SUSPENDED` + enabling tool when `blacklisted` | - | Blacklisted when the band is `blacklisted` or the buyer is on `marketSalePaths.blacklistedBuyers` | Code + enabling tool | No cash/inventory move | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`; callers at `market-system.ts:1573`, `marketing-contracts.ts:1099`, `logistics.ts:1554`, `markets-tool-sell-spot.ts:203,326`, `market-channels.ts:489`, `community.ts:571`, `markets.ts:178`, `advanced-systems.ts:719` | source-verified |
| Cause split | Same | Same | Same | `blacklistCause = 'list'` if persisted list, else `'band'` if score band blacklisted | - | Band from blended score (reputation + delivery standing) | `enablingTool = 'appeal_contract_default'` for list, `'get_market_standing'` for band | - | - | `src/farmbench/engine/buyer-standing.ts:130-176` | source-verified |
| Appeal reach | `appeal_contract_default` | `marketChannelsToolEntries` order 1 | Handler | Accepts a listed buyer only | - | - | - | - | `src/farmbench/engine/buyer-standing.ts:157-162` (documented) | source-verified |
| Low-score recovery | `get_market_standing` | `marketChannelsToolEntries` | Read handler | No mutation | - | - | - | - | `src/farmbench/tools/registry/market-channels.ts:441` | source-verified |
| Score can rise | - | - | `recordSaleReputation`, `adjustReputation` | +1/+2 per sale to that buyer, community/vet writes | - | Persisted | - | - | `src/farmbench/engine/reputation.ts#recordSaleReputation` | source-verified |

## Walk decision

- `buyerStandingBlock` refuses a sale at a suspended buyer and returns an
  enabling alternative: **present**, but for a band blacklist the alternative is
  read-only, so there is no remediation path.
- Fully functional: **partially** (REP-02).
