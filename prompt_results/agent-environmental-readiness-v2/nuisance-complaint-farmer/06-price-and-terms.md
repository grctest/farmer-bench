# 6. Price and terms

## Scope

Do complaints change prices, contracts or access, beyond a standing number?

## What works (runtime-probed)

- **Neighbour trade prices move with standing, in cash.** Through the public
  `trade_with_neighbour` tool on seed 1:
  - buy 100 L diesel from Hansen: 12,600c at standing 0 → 12,000c at 50 →
    11,400c at 100 (terms multiplier 1.05 → 0.95);
  - sell 100 kg hay to Hansen: 1,700c at 0 → 1,800c at 50 → 1,900c at 100
    (standing multiplier 0.95 → 1.05).
  The multiplier applied is exactly `communityTermsMultiplier` for buys and
  `communityStandingMultiplier` for sells
  (`tools/registry/community.ts:178`), and each settled trade also adds _+1
  (buy) / +2 (sell) standing and mirrors the reputation record.
- **Co-op premium band.** `deliver_to_coop` pays the channel
  `price_premium_pct` (2% on the `coop_contract` channel) only when the
  neighbour-coop band is at or above `friendly` (standing ≥65)
  (`tools/registry/community.ts:123`, `:715`). At neutral 50 the premium is 0;
  a run must earn 15 points of co-op standing (donations or trade) to unlock it.
- **Land-auction access/price.** Neighbour lease bids scale with standing
  (`lease-engine.ts:859`: `0.88 + standing/100 × 0.2`), so a docked neighbour
  bids less aggressively and the farm can lease land more cheaply.
- **Ancillary revenue.** Agritourism revenue multiplies by
  `communityStandingMultiplier(averageStanding)` (`diversified-enterprises.ts:680`).
- **Optional spray pricing.** The spray bill multiplier
  (`work-order-planning.ts:559`) prices spraying on the nearest sensitive
  neighbour's standing when `runConfig.sprayStandingPricingEnabled` is set;
  `get_drift_risk`/`sprayBillPricing` expose the row.
- **Terms multipliers are visible.** `get_reputation({counterpartyId:
  'neighbour:<id>'})` returns `termsMultiplier`, `band`, `complaints`.

## What is broken or missing for an AI agent

1. **No contract or access is actually revoked by a complaint.** A hostile
   neighbour will still buy/sell, still bid on leases (just lower), and the
   co-op premium is the only yes/no gate. There is no field-access denial,
   contract cancellation, or accepting-buyer loss on the neighbour rail.
2. **The acceptance gate for a sale to a neighbour is quality-only**
   (`neighbourSaleBlock`), not standing: a hostile neighbour still buys any
   conforming lot at 0.95×. So a complaint never blocks a market exit.
3. **Spray-term pricing is dormant in the default run** (`sprayStandingPricingEnabled`
   unset → `pricedSprayStandingMultiplier` returns 1 or is not applied at
   work-order creation). Only `scheduler`/`quote` read-back shows the multiplier
   even when off.
4. **The economic sign of punishment is mixed.** Complaints reduce the
   neighbour's *buy* multiplier (inputs cheaper) and their lease bids, so the
   agent is mechanically rewarded for filing complaints in some routes while the
   standing NAV book and sale multiplier punish it (~$4/point vs ~1%/point).
   The net edge is not published anywhere.
5. **Terms effects are neighbour-only** except the co-op premium (via the coop
   neighbour row). Buyers, elevator contracts, futures and input suppliers are
   driven by different `reputation` scores (`COUNTERPARTY`), not by neighbour
   standing.

## Fixes (file/symbol level)

- `src/farmbench/tools/registry/community.ts:1662` — add a hostile-neighbour
  delivery/access refusal or a standing-scaled capacity limit if complaints are
  meant to close access.
- `src/farmbench/tools/registry/community.ts:715` — expose the current premium
  eligibility result in `get_community` so the threshold is visible before a
  delivery is attempted.
- `src/farmbench/tools/registry/community.ts` (`get_community`) — publish the
  2% premium and the ≥65 band alongside `donationRules`.
- `src/farmbench/engine/run-config.ts:342` — decide whether spray standing
  pricing is part of the standard rule set.

## Evidence

- `probes/probe-price-terms.seed1.out` — buy table 0/20/50/80/100, sell table
  0/20/50/80/100, band/co-op eligibility table, channel premium 2%.
