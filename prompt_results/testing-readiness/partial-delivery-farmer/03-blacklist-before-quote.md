# Surface 3 - blacklist before quote

Design: `lat.md/community-welfare.md#Counterparty reputation` and
`lat.md/scoring.md#Settlement trust boundaries` - "a blacklisted buyer is refused
structurally by `buyerStandingBlock` with code `BUYER_SUSPENDED` and enabling tool
`appeal_contract_default`, before any price is quoted."

## Authorities

- `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (line 153): the single
  accessor. It resolves one standing key per buyer (`standingKeyForBuyer`, line 62),
  blends reputation with delivery standing, applies the regulator compliance weight
  (`REGULATOR_COMPLIANCE_WEIGHT = 0.25`, neutral 50 -> exactly 1), charges the
  delivery-miss penalty and reports `blacklisted` with a `blacklistCause` of `list` or
  `band`.
- `#buyerStandingBlock` (line 222): returns `null` or
  `{code:'BUYER_SUSPENDED', enablingTool}`; a listed buyer points at
  `appeal_contract_default`, a score-band blacklist at `get_market_standing` (no appeal
  path exists for it).
- `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` (line 103) is called
  only from the standing accessor and pricing paths, i.e. after the block decision.

## Consumers checked

`markets.ts:176/1429`, `markets-tool-sell-spot.ts:203/326`, `logistics.ts:1560`,
`market-channels.ts:490`, `advanced-systems.ts:767`, `community.ts:577`,
`market-system.ts:1572`, `marketing-contracts.ts:1118`.

## Runtime probe (seed 1)

With `blacklistedBuyers: ['livestock_buyer']`:

- `getBuyerStanding` -> `blacklisted: true`, `blacklistCause: 'list'`, score 50,
  `priceMultiplier: 1` (neutral).
- `buyerStandingBlock` -> `{code:'BUYER_SUSPENDED', enablingTool:'appeal_contract_default'}`.
- Unmodified state -> `null`.

The neutral multiplier is the point: the block is structural, not a price haircut, so a
blacklisted buyer never receives a quote.

## Verdict

Blacklist refusal precedes pricing and is shared by the priced outlets. One accessor,
one neutral-weight rule.
