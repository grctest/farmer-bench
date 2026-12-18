# Stage 7 - Channel access: does decertification close premium channels?

**Question:** confirm decertification closes premium channels, not merely relabels them.

## What the design docs promise

`lat.md/marketing-channels.md#Direct channels`: direct/CSA and food-hub sales trade a
premium for labour and standing, with an optional certification gate.
`lat.md/compliance-trade.md#Certifications`: "a suspended claim cannot be paid by switching
market channel". `lat.md/community-welfare.md#Community standing`: standing moves local
access and terms.

## The channels

The catalog declares exactly one certification-gated channel (`food_hub` requires
`local_csa`): `src/farmbench/catalog/data/markets/markets.json:171`, read through
`catalog/markets.ts` into `state`/context. The certification definitions are the same six
(`organic`, `organic_transitional`, `welfare_certified`, `grass_fed`, `local_csa`,
`pollinator_friendly`).

## The gates

1. **Channel gate (hard).** `sell_direct` checks `channel.requires_certification` against
   `activeCertifications` before pricing (`tools/registry/market-channels.ts:558-579`). A
   suspended/expired claim is not active (`certifications.ts:246-269`), so `food_hub` returns
   `CERTIFICATION_REQUIRED` - the channel is closed, not relabelled.
2. **Premium gate.** Every outlet calls `resolveCertificationSale`, whose active list also
   excludes suspended claims, so the premium is 0 even at an ungated channel.
3. **Read gate.** `get_market_channels` computes `gateSatisfied` from the same
   `activeCertifications` (`tools/registry/quotes.ts:299-354`), so the pre-sale read agrees
   with the sale gate.

## What works

- Decertification really closes `food_hub` for `local_csa` and zeroes the premium at every
  traced outlet within the suspension window. There is no channel switch that pays a
  suspended claim (reinstatement is the only way back).
- The read, gate and premium all use one clock-derived status function.

## What is broken

- **F-08 (Medium):** outlet eligibility is enforced only for `local_csa`
  (`certifications.ts:307-315`, `1074-1083`). A channel that declared a requirement for
  organic or welfare would not check it - only the one shipped channel is gated today.
  `certificationOutletMatches` also returns true for a boolean outlet, a latent universal
  unlock (`:583-590`).
- Observation does not show channel gates; the agent must call `get_market_channels`
  (stage 1).
- The local-access/standing claim in `community-welfare.md` is not tied to certification
  status anywhere in the traced code: certification changes remove the channel gate, but
  counterparty/neighbour standing is driven by sales and complaints
  (`engine/community.ts`, `engine/buyer-standing.ts`), not by decertification.

## Fix

Compare `requires_certification` for every definition that declares an outlet scope, drop
the boolean branch, and publish channel gates in the sales observation.
