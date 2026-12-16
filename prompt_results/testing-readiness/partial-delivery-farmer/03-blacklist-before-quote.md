# Blacklist refusal before pricing

Covers `lat.md/community-welfare.md#Counterparty reputation` (committed-artifact) against
source (source-verified).

## One accessor

`getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts:153`) is the single read:
it resolves the buyer key (`standingKeyForBuyer` → catalog staff contact folds into the
elevator key), blends reputation with delivery standing, and applies
`regulatorComplianceFactor`. `lat.md/scoring.md#Settlement trust boundaries` documents it
as the accessor consumed by spot, direct, elevator, forward, auction, custom-hire, co-op
and finished-good outlets.

## The block

`buyerStandingBlock` (`src/farmbench/engine/buyer-standing.ts:222`) returns
`{ code: 'BUYER_SUSPENDED', enablingTool }` when the standing record is blacklisted, with
`appeal_contract_default` for a listed blacklist and `get_market_standing` otherwise. It
returns null for a merely low-standing buyer.

## Ordering

Callers invoke the block before pricing:

- spot sale: `markets-tool-sell-spot.ts:203` (elevator) and `:326` (delivery destination);
- elevator market: `market-system.ts:1579`;
- forward contracts: `marketing-contracts.ts:1096`;
- specialty/direct channels: `market-channels.ts:490`, `logistics.ts:1560`;
- processor: `markets.ts:1400`;
- co-op: `community.ts:577`;
- negotiation: `advanced-systems.ts:727`.

Only after that does `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:103`)
price the sale; neutral 50 is exactly 1.0.

## Observed outcome

A blacklisted buyer is refused with `BUYER_SUSPENDED` before any quote or cash movement.
