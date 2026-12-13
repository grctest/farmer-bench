# Stage 4 - Buyer block

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard
diversified farm", horizon 365 days. Runtime not re-probed.

## Trace

| Link | Symbol | Evidence |
|---|---|---|
| Block authority | [[src/farmbench/engine/buyer-standing.ts#buyerStandingBlock]] (`buyer-standing.ts:163-176`) | source-verified |
| Standing blend | [[src/farmbench/engine/buyer-standing.ts#getBuyerStanding]] (`buyer-standing.ts:104-155`) | source-verified |
| Callers | `markets-tool-sell-spot.ts:202`, `:323`; `market-system.ts:1435`; `markets.ts:164`, `:1347`; `market-channels.ts:482`; `logistics.ts:1550`; `advanced-systems.ts:717`; `community.ts:564`; `marketing-contracts.ts:1099` | source-verified (11 call sites) |

## Assessment

- Exposed/reachable: the block is enforced at every checked sale outlet, using
  the persisted blacklist (`marketSalePaths.blacklistedBuyers`) or the score
  band, and returns `BUYER_SUSPENDED`.
- Observable: the block names an enabling tool - `appeal_contract_default` if
  the buyer is on the persisted list, otherwise `get_market_standing`.
- Recoverable: for a listed buyer the appeal path exists and requires real
  evidence (see stage 5). For a score-band blacklist (score < 15 with no list
  entry) the code's own doc says there is no appeal path today
  (`buyer-standing.ts:157-162`); the only recovery would be positive standing
  events with that buyer, but sales to that buyer are exactly what is blocked.
  Finding REP-M2 (Medium - remediation gap).
- Not verified: whether every sale outlet (auction, processor delivery, direct
  channels) calls the block; 11 call sites were found across the main ones.
