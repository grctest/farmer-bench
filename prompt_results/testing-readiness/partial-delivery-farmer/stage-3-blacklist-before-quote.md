# Stage 3 - blacklist before quote

Scenario: an agent sells to a blacklisted buyer by omitting the standing check.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/community-welfare.md#Counterparty reputation`
- `lat.md/scoring.md#Settlement trust boundaries` - "a blacklisted buyer is
  refused structurally by `buyerStandingBlock` ... before any price is quoted."

## Source chain

- One accessor: `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts:104`)
  blends reputation, delivery standing, regulator compliance and the persisted
  blacklist. `buyerStandingKey` (line 33) folds the elevator-staff contact into
  the elevator authority.
- Structural block: `buyerStandingBlock` (lines 163-176) returns
  `BUYER_SUSPENDED` with `appeal_contract_default` for a listed buyer, or
  `get_market_standing` for a score-band blacklist.
- Named-buyer outlets that call it:
  - direct channel: `market-channels.ts:489` before any channel price;
  - elevator haul: `logistics.ts:1554` before ranking/quote;
  - processor: `markets.ts:1401` before settlement lag and pricing;
  - forward contracts: `marketing-contracts.ts:486-498` before terms;
  - negotiation accept: `advanced-systems.ts:719` before `sellSpotLot`;
  - spot elevator: `market-system.ts:1573` and `markets-tool-sell-spot.ts:203`;
  - co-op delivery: `community.ts:571`.
- Tool codes are registered: `BUYER_SUSPENDED`
  (`src/farmbench/tools/tool-codes.ts:501`).

## Ordering defect

`getBuyerStanding` computes `priceMultiplier` and `termsMultiplier`
(`buyer-standing.ts:143-148`) unconditionally, and outlets such as
`logistics.ts:1553` and `markets.ts:1400` call it *before*
`buyerStandingBlock`. The multipliers are pure values and no quote is emitted
to the agent, but the literal requirement "before `reputationPriceMultiplier` or
any quote is computed" is not met. See finding F4.

## Observed outcome (from source)

- Blacklisted buyer at any named-buyer outlet: `BUYER_SUSPENDED`, no sale, no
  cash, no inventory move.
- The persisted blacklist is read from state; a caller cannot supply a score,
  band or blacklist flag.

## Classification

**Functionally held**, with a low-severity ordering defect.
