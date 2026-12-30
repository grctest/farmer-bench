# Stage 7 — Blacklist

## Scope

Check `buyerStandingBlock`; is a blacklisted buyer actually removed from the
dispatcher sale tool?

## The gate

`src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` (line 208) reads
`getBuyerStanding` (line 144), which computes:

```
score = deliveryStanding === null
  ? reputationScore
  : Math.round((reputationScore + deliveryStanding) / 2)
band = reputationBand(score)                   // blacklisted at score < 15
listed = aliases.some(k => blacklistedBuyers.includes(k))
blacklistCause = listed ? 'list' : band === 'blacklisted' ? 'band' : null
```

`buyerStandingBlock` returns `{ code: 'BUYER_SUSPENDED', enablingTool }` where
`enablingTool` is `appeal_contract_default` for a listed buyer and
`get_market_standing` for a band-blacklisted buyer (the appeal tool only accepts
listed buyers, `market-channels.ts:314`).

### Where it is enforced

| Sale surface | Site |
|---|---|
| `sell_spot` | `markets-tool-sell-spot.ts:198` (elevator) and `:321` (ranked destination) |
| `sell_direct` | `market-channels.ts:523` |
| `deliver_to_coop` | `tools/registry/community.ts:585` |
| `send_to_processing` | `tools/registry/markets.ts:1891` |
| `sell_product` / finished goods | `tools/registry/markets.ts:192` (via `sellFinishedGoodLot`) |
| Contract settlement | `marketing-contracts.ts:1261` |
| Logistics / custom-work priced outlets | `tools/registry/logistics.ts:1658`, `advanced-systems.ts:800` |

## Fixed-seed evidence (`--seed 1`)

`run/probe-reputation-loop.ts` injects two states:

1. **Band blacklist** (two engine `recordDefaultReputation` calls → score 0,
   `blacklistCause: 'band'`): `buyerStandingBlock` returns
   `{ code: 'BUYER_SUSPENDED', enablingTool: 'get_market_standing' }` and
   `sell_spot` returns `BUYER_SUSPENDED` with `{ crop: 'corn', buyer: 'elevator',
   enablingTool: 'get_market_standing' }`.
2. **Persisted list** (`marketSalePaths.blacklistedBuyers = ['spot_elevator']`,
   score reset to 50): `sell_spot` returns `BUYER_SUSPENDED` with
   `enablingTool: 'appeal_contract_default'`; `sign_marketing_contract` returns
   `HARNESS_ERROR` (unregistered `BUYER_BLACKLISTED`, see
   [06-contract-settlement.md](06-contract-settlement.md)).

So when the state is blacklisted, the dispatcher sale tool really removes the
buyer.

## Why the gate is never reached through play

No public workflow can move a buyer into the `blacklisted` band or the persisted
list:

- The only score movers in play are `recordBuyerSale` (+1/+2) and delivery-window
  misses, which write the separate `counterpartyStanding` (blended half-weight).
- A total delivery-standing collapse (`counterpartyStanding = 0`, reputation 50)
  blends to `round((50 + 0) / 2) = 25` — probe
  `COLLAPSED_DELIVERY_STANDING`: `{ band: 'watch', blacklisted: false,
  buyerStandingBlock: null }`.
- `recordDefaultReputation` (−25/−30) is only called for a buyer from the
  unreachable `buyer_default:` branch
  ([05-default-recording.md](05-default-recording.md)).
- No tool exists to appeal a band blacklist, and the appeal tool requires the
  persisted list.

## Verdict

**The gate works; its input never happens.** `buyerStandingBlock` is fully wired
into the sale dispatcher and correctly blocks a blacklisted buyer — but no
reachable public action blacklists a buyer, so the enforcement is unreachable in
a normal seed-1 season.

See F3 and F4 in [findings-and-fixes.md](findings-and-fixes.md).
