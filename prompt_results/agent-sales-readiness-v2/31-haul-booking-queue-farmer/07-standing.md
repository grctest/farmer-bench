# 07 — Standing

**Stage question:** does `deliveryWindowStandingDelta` feed buyer terms the
agent can observe next season?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed`, seed `1` (`run/probe-miss.ts`,
  `run/probe-standing-price.ts`, `run/probe-year.ts`)

## What the design intends

`lat.md/marketing-channels.md#Direct channels` says standing adjusts a direct
sale price and is bounded by `clampStanding`; `lat.md/events-markets.md#Contracts
and futures` says a missed physical delivery window docks buyer standing once.
The agent should be able to read the standing and see it move buyer terms.

## What the code does

- `deliveryWindowStandingDelta` (`src/farmbench/engine/direct-channels.ts:205`)
  returns `+2` on time and `-min(15, 5 + ceil(daysLate))` when late.
- `applyDeliveryWindowMisses` writes it to
  `extendedSystems.marketSalePaths.counterpartyStanding[buyer]` with
  `buyer = rankedBuyerId ?? productId ?? 'elevator'`
  (`market-system.ts:1068-1090`).
- `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts:144`) resolves
  aliases through `standingKeyForBuyer` (`spot_elevator → elevator`), blends the
  delivery standing 50/50 with reputation, and returns `score`, `priceMultiplier`
  and `termsMultiplier`.
- `deriveBuyerTerms` (`logistics.ts:405`) reads the **raw**
  `counterpartyStanding[channel.id]` and prices
  `basisCentsPerBu = round((score − 70) × BUYER_BASIS_CENTS_PER_STANDING_POINT)`
  with `BUYER_BASIS_CENTS_PER_STANDING_POINT = 2` (`logistics.ts:398`).
- `settle_elevator` prices the buyer offer's `premiumCentsPerBu +
  basisCentsPerBu` through `destinationRealizedPriceCents`, and blocks a
  blacklisted buyer (`buyerStandingBlock`).

## Runtime probe (seed 1)

`run/probe-miss.ts` after a one-day miss:

```json
{
  "counterpartyStanding": { "elevator": 64, "coop_contract": 64 },
  "deriveBuyerTerms": {
    "coop_contract": { "basisCentsPerBu": -12, "premiumCentsPerBu": 10 }
  },
  "standingReads": {
    "elevator": { "score": 57, "band": "neutral", "deliveryStanding": 64 },
    "spot_elevator": { "score": 57, "band": "neutral", "deliveryStanding": 64 },
    "coop_contract": { "score": 57, "band": "neutral", "deliveryStanding": 64 }
  },
  "rankedAfterMiss": [
    { "buyerId": "coop_contract", "basisCents": -12000 },
    { "buyerId": "spot_elevator", "basisCents": 0 }
  ]
}
```

`run/probe-standing-price.ts` carries the standing into a live settlement:

| Case | coop basis | realized c/bu | settlement c | cash delta |
|---|---|---|---|---|
| no delivery standing | 0 | 469 | 225,310 | 225,310 |
| standing 64 | −6,000 (−12 c/bu × 500) | 457 | 220,930 | 220,930 |

`run/probe-year.ts` shows the standing survives the year boundary:
`standingAfterRollover: { "coop_contract": 64 }`,
`buyerStandingYear1.score: 57`, `rankedYear1` coop
`basisCents: -6000`.

## What works

- A miss moves standing once, the value is bounded 0..100, and it persists into
  year 1.
- For channels whose standing key equals their market channel id
  (`coop_contract`, `direct_csa`, `food_hub`, …) standing flows through
  `deriveBuyerTerms` into the ranked net revenue and the settled price.
- `get_market_standing` reports the blended score, band and multiplier.

## What is broken for an agent

1. **Elevator standing is written under `elevator` but read under
   `spot_elevator`.** `applyDeliveryWindowMisses` writes the miss to
   `counterpartyStanding['elevator']`; `deriveBuyerTerms` reads
   `counterpartyStanding[channel.id] = counterpartyStanding['spot_elevator']`.
   The probe shows `getBuyerStanding('spot_elevator').deliveryStanding: 64` but
   `rankedAfterMiss` `spot_elevator.basisCents: 0`. Elevator misses are
   therefore never priced into the next haul; only coop-like channels are.
2. **The elevator's delivery standing is not read through
   `standingKeyForBuyer` anywhere in `deriveBuyerTerms`**, so the alias table in
   `buyer-standing.ts:41-50` does not rescue the write.
3. Pre-existing standing is not initialized until a miss/sale writes it; the
   first miss defaults the buyer to 70 rather than reading reputation, so a
   buyer with a bad reputation can gain by a fresh miss default.

## Fixes

- In `deriveBuyerTerms`, resolve the key with
  `standingKeyForBuyer(state, channel.id)` (or read the value across
  `buyerStandingAliases`) instead of `standing[channel.id]`; also write the
  miss through `standingKeyForBuyer(state, buyer)`.
- Seed the standing default from `counterpartyReputationMultipliers(state,
  standingKey).score` rather than the literal 70 in
  `applyDeliveryWindowMisses`.
