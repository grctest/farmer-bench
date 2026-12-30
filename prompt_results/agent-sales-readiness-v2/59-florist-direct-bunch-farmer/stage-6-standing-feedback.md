# Stage 6 — Standing feedback

**Status: BROKEN on the default sale path — every sale is scored late (finding F1).**

## What must happen

`directStandingDelta` and `directDeliveryOutcome` derive fulfilment from recorded
misses/bookings so a caller flag cannot manufacture an on-time delivery, and that
result feeds the next sale's premium.

## Inspected source

- `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`,
  `#directStandingDelta`, `#clampStanding`.
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
  (`sell_direct`: calls `directDeliveryOutcome(state, channelId, quantity)` and
  `clampStanding(standing + directStandingDelta(...))`).
- `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `#recordBuyerSale`.

## Caller chain

`directDeliveryOutcome` has exactly one caller: `sell_direct` (market-channels.ts:1013).
`directStandingDelta` is called from `sell_direct` (both livestock and non-livestock
branches). `clampStanding` has several live callers.

## Fixed-seed probe (`--seed 1`)

```
honest sale 100 florist_a: standing 50 -> nextStanding 48
grade 50 florist_b:        standing 51 -> nextStanding 49
final standingAfter: 49
```

## Root cause

`sell_direct` never creates a `state.scheduled` `delivery` booking for
`florist_direct`. `directDeliveryOutcome` therefore finds `channelBookings.length === 0`
and returns `{ fulfilled: true, deliveredOnTime: false }`. `directStandingDelta(true,
false)` is `-2` on every sale; the +2 on-time credit is unreachable unless an unrelated
`schedule_delivery` booking exists for that channel on that day. A caller could also
manufacture lateness by booking a past-due delivery for the channel.

`getBuyerStanding` blends the stored counterparty standing with the sale reputation
(`recordBuyerSale`), which is why the reported standing nudges 50 → 51 between sales
even though the persisted component keeps falling. The standing-to-premium link does
read the blended score, so the premium is real — but the delivery-feedback signal
itself always punishes the agent.

## Assessment

**Broken.** The no-caller-flag guarantee holds (a caller cannot claim on-time), but the
positive half is dead: standing falls monotonically on every fulfilled florist sale,
so a season agent is punished for selling.
