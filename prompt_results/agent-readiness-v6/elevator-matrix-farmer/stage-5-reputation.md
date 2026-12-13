# Stage 5 - Reputation

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tools | `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:441`), `get_reputation` (`src/farmbench/tools/registry/community.ts:417`) |
| Availability | observe-domain reads, phase per entry (`*` for the readout) |
| Standing authority | `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts:113-165`) |
| Reputation engine | `recordSaleReputation` (`src/farmbench/engine/reputation.ts`), `getReputationScore`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier` |
| Sale writers | `recordBuyerSale` (`buyer-standing.ts:183-186`) from elevator settlement (`logistics.ts:1980`), `sell_spot`, direct channels, livestock sales (`registry-livestock-sales.ts:1534`) |
| Miss writer | `applyDeliveryWindowMisses` (`market-system.ts:1026-1130`) lowers `counterpartyStanding` |
| Persisted state | `extendedSystems.marketSalePaths.counterpartyStanding`, reputation scores, `programsState.funds` |

## How standing reaches price

- `getBuyerStanding.score` blends reputation with delivery standing
  (`buyer-standing.ts:126-131`) and a regulator-compliance factor
  (`:91-110`).
- `priceMultiplier`/`termsMultiplier` are derived from the score
  (`buyer-standing.ts:151-157`).
- `settle_elevator` applies reputation terms to the floored price
  (`logistics.ts:1784-1790`, `elevator.ts:1315-1328`).
- `sell_spot` applies the destination's `priceMultiplier` once
  (`markets-tool-sell-spot.ts:445-470`).
- `settledLotPriceCents` applies `deliveryMissPenaltyCents` per unit
  (`market-sale-paths.ts:619-629`).

## Does a missed window change later settlement?

Yes, via the standing delta: `applyDeliveryWindowMisses` lowers
`counterpartyStanding[buyer]` by `deliveryWindowStandingDelta(daysLate)`
(`market-system.ts:1056-1059`), and every later priced sale reads it through
`getBuyerStanding`. It is not only a notice. The separate miss-bushel penalty
fund, however, is cleared in the same pass (stage 6, E30-R4).

## Blacklist and recovery

`buyerStandingBlock` raises `BUYER_SUSPENDED` with `appeal_contract_default`
for a listed buyer and `get_market_standing` for a band blacklist
(`buyer-standing.ts:168-180`). The band blacklist has no appeal tool, which the
code documents honestly.

## Stage verdict

**Fully functional (source-verified).** Sale, default and miss effects flow
into one state-derived standing accessor used by every priced outlet.
