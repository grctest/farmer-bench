# Stage 5 — Standing

Does `directStandingDelta` change observable standing and therefore the next
premium?

## How the loop is wired

- `sell_direct` reads `standing = getBuyerStanding(state, channelId).score`
  (`src/farmbench/tools/registry/market-channels.ts:1056-1057`) and prices the
  channel premium from it (`directSalePriceCents(..., standing)` at line 1293).
- After a sale it computes `nextStanding = clampStanding(standing +
  directStandingDelta(deliveryOutcome.fulfilled, deliveryOutcome.deliveredOnTime))`
  (lines 1419-1428), writes that to
  `marketSalePaths.counterpartyStanding[channelId]` (lines 1430-1450), and calls
  `recordBuyerSale(...)` which adds +1/+2 reputation
  (`engine/reputation.ts#recordSaleReputation`).
- `getBuyerStanding` blends the two (`engine/buyer-standing.ts:157-162`):
  `score = round((reputationScore + deliveryStanding) / 2)`, with
  `deliveryStanding = clampStanding(counterpartyStanding[channel])`.
  The bundled `buyerStanding.score` is what the next premium uses.
- `directDeliveryOutcome` (`engine/direct-channels.ts:167-210`) derives
  `deliveredOnTime` from `state.scheduled` delivery rows whose
  `productId === channelId`. **If no such row exists it returns
  `{ fulfilled: true, deliveredOnTime: false }`.**

## Runtime evidence (seed 1): the first sale burns standing, later sales creep

Probe `probe-direct-channels.seed1.ts`:

```json
{"label":"sale_100bu","code":"OK","standing":50,"nextStanding":48,
 "priceCentsPerUnit":511,"revenueCents":51100}
{"label":"read_after_sale_unfiltered","soldToday":100,
 "remainingCapacity":500,"buyerStanding":50}
{"label":"day2_sale_100bu","code":"OK","priceCentsPerUnit":511,
 "standing":50,"nextStanding":48,"buyerStandingAfter":48}
```

`directDeliveryOutcome` finds no delivery booking (sell_direct creates none), so
`directStandingDelta(true, false) = -2`. That lowers the delivery component to
48, while `recordBuyerSale` adds +2 reputation (revenue ≥ $500) to 52. The
blended `getBuyerStanding` score is `round((52 + 48) / 2) = 50` — **unchanged**.
The second sale also prices at 511.

Over a run, the blended score climbs only because reputation accumulates while
the delivery component is recomputed from the blended score each time (about +1
per sale). The season probe (`probes/probe-direct-channel-season.seed1.ts`) shows
the raw delivery standing after each day: `48, 48, 49, 51, 53, 55` over six
sale days, ending at a blended `buyerStanding: 59` — a standing-scaled premium of
≈12.98% at the year end. So standing does move and does feed the next premium,
but the *on-time* +2 is never awarded: every direct sale is scored as late.

The `nextStanding` field in the response (48) is the *raw* delivery component,
not the blended score (50) the next sale will read — it misreports the value
that will drive the next premium.

## Standing can move, but only with an unrelated manual booking (seed 1)

Scheduling an explicit delivery booking for the channel makes the sale "on time":

Probe `probe-direct-channels-2.seed1.ts`:

```json
{"label":"sale_with_booking","code":"OK","standing":50,"nextStanding":52,"price":511}
{"label":"standing_after_booked_sale","buyerStanding":52,
 "effectivePremiumPct":11.44,"remainingCapacity":540}
{"label":"next_sale_after_standing_52","code":"OK","standing":52,
 "nextStanding":54,"price":513,"base":460}
```

With a `schedule_delivery { dest: 'direct_csa', bushels: 50, deliveryDay: 5 }`
in place, `directDeliveryOutcome` sees a booking due today, returns
`deliveredOnTime: true`, adds +2 instead of −2, and the blended score moves
50 → 52 (premium 11.0% → 11.44%, price 511 → 513). `schedule_delivery` is an
elevator/logistics tool (`src/farmbench/tools/registry/logistics.ts:1371`) that
the direct-channel flow never references; an agent following the documented
direct-sale loop has no reason to call it.

## What is broken or missing

### 1. Default direct-sale loop pins standing at 50, so the premium never scales (HIGH)

The sale-created `-2` delivery hit is cancelled exactly by the `+2` sale
reputation: `getBuyerStanding` blends to 50 every time. An agent cannot earn
standing through on-time fulfilment because no delivery booking exists for the
direct channel to be "on time".

**Fix (root cause).** In `directDeliveryOutcome`
(`src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`) treat a
completed direct settlement as on-time when the channel has no delivery-booking
concept, or — better — have `sell_direct` create/settle a delivery booking for
the channel (mirroring `schedule_delivery`) so the delivery outcome is real
state-derived evidence. Alternatively drop the delivery term from the direct
standing delta and make `directStandingDelta` reflect the actual fulfilment.

### 2. `nextStanding` in the response is not the blended score the next sale reads (MEDIUM)

`market-channels.ts:1423` uses the unblended `standing` plus the delta, while
`getBuyerStanding` also folds reputation and compliance. The response says
`nextStanding: 48` when the next sale actually uses 50.

**Fix.** After writing the new `counterpartyStanding`, recompute
`getBuyerStanding(nextState, channelId).score` and publish that as
`nextStanding` (optionally keep the raw component as `deliveryStanding`).

### 3. Standing readouts are split across two tools (LOW)

`get_market_channels` publishes the blended `buyerStanding`;
`get_market_standing` publishes only the raw `counterpartyStanding` map
(`market-channels.ts:475-493`). Neither exposes the reputation half, so an agent
cannot diagnose why the next premium did not move.

**Fix.** Add `buyerStandingBreakdown` (reputation, delivery, compliance factor,
blended score) to `get_market_standing`, or to the direct-channel observation
slice.

## Evidence table

| Check | Evidence class | Result |
|---|---|---|
| `directStandingDelta` has a live caller in `sell_direct` | `source-verified` (`market-channels.ts:1423`) | pass |
| Standing write is observable via `get_market_channels` | `runtime-probed` (buyerStanding 50 → 52 with booking) | pass |
| Standing changes the next premium | `runtime-probed` (511 → 513 at standing 52) | pass |
| Default sale loop moves standing (on-time fulfilment) | `runtime-probed` (every sale scores −2 late; blended creep only via reputation) | **fail** |
| Response `nextStanding` equals the next sale's standing | `runtime-probed` (says 48; next sale uses 50) | **fail** |
| On-time credit reachable without an unrelated `schedule_delivery` | `runtime-probed` (`sale_with_booking`) | **fail** |

