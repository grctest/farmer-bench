# Stage 6 - Standing feedback

**Status: works with a silent default.** The outcome is state-derived when a booking
exists, but a direct sale needs no delivery obligation, so every sale earns +2 standing.

`directStandingDelta` and `directDeliveryOutcome` must derive fulfilment from recorded
misses and bookings, so a caller flag cannot manufacture an on-time delivery and the next
premium.

## Probe P6 (on top of P0)

```sh
bun -e "$(cat <<'EOF'
# ...P0...
async function sellOnDay2(withBooking) {
  const state = { ...run.state,
    clock: { ...run.state.clock, ticks: run.state.clock.ticks + 4, day: 2 },
    structures: [...run.state.structures, cooler],
    inventory: [...run.state.inventory, mkLot('FL-LATE', 65000)],
    scheduled: withBooking
      ? [...run.state.scheduled, { id: 'DEL-PROBE', kind: 'delivery', dueDay: 1, dueYearIndex: 0,
          amountCents: null, productId: 'florist_direct', quantity: 10, unit: 'bu' }]
      : run.state.scheduled };
  const s = createSession({ ...run, state });
  const r = await invokeTool(s, 'sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 10, lotId: 'FL-LATE' });
  return { standing: r.data?.standing, nextStanding: r.data?.nextStanding,
    persisted: s.run.state.extendedSystems?.marketSalePaths?.counterpartyStanding };
}
console.log(JSON.stringify({ noBooking: await sellOnDay2(false), pastDueBooking: await sellOnDay2(true) }));
EOF
)"
```

## Observed (seed `1` and `2`)

```
{"noBooking":{"standing":50,"nextStanding":52,"persisted":{"florist_direct":52}},
 "pastDueBooking":{"standing":50,"nextStanding":48,"persisted":{"florist_direct":48}}}
```

The past-due booking is honoured (-2); with no booking the sale is simply on-time (+2).

Ledger delta: the sale itself posts the stage-4 pair (+5,900c cash); the standing write is
state-only (`marketSalePaths.counterpartyStanding`) and the reputation write is
`reputation.counterparties` - neither is a ledger posting.

Ratchet probe (same session, 1-bunch sales of one lot):

```
10 sales -> standing 60 -> next 62
20 sales -> standing 70 -> next 72
30 sales -> standing 80 -> next 82
40 sales -> persisted 82, reputation 80
```

Standing climbs roughly +1 per sale once the 50/50 reputation blend catches up, so it
approaches 100 in roughly 50 one-bunch sales (extrapolated from the observed trend; the
probe advances phases automatically at the round limit).

## Source symbols inspected

- `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome` (`:150-191`) -
  positive quantity means `fulfilled: true`; a `delivery_miss:<channelId>` funds marker
  means late; past-due `delivery` scheduled items give `daysLate`; otherwise on-time.
- `src/farmbench/engine/direct-channels.ts#directStandingDelta` (`:142-148`) -
  `-8` unfulfilled, `+2` on-time, `-2` late.
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` - computes the delta
  (`:1092-1098`, `:1307-1313`), persists `counterpartyStanding[channelId]`
  (`:1099-1120`, `:1314-1335`) and calls `recordBuyerSale` (`:1121-1125`, `:1336`).
- `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (`:152-214`) - reads the same
  key as `deliveryStanding`, blends it 50/50 with reputation, and
  `#recordBuyerSale`/`#buyerStandingKey` (`:27-31`, `:243-252`) write reputation under the
  same key.
- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (`:1023-1116`) - the
  Night path that docks standing for a missed `delivery` window.
- `src/farmbench/tools/registry/logistics.ts#schedule_delivery` (`:1295-1400`) - direct
  channels are bookable, but the booking is always in `bu`, uses `spot_elevator`
  receiving slots (`deliverySlotsForDest`), and falls back to `ELEVATOR_DAILY_BU_CAP`.

## Defects

1. **No delivery obligation, but standing is always awarded (silent default).** A direct
   sale never creates or requires a delivery booking, so `directDeliveryOutcome` returns
   on-time by default and each sale mints +2 standing (plus +1 reputation from
   `recordSaleReputation`). Repeated 1-bunch sales ratchet standing toward 100 (observed
   60/70/80 at 10/20/30 sales), which is what scales the direct premium. Fix: require a
   same-day delivery booking for the direct channel before awarding on-time standing, or
   award standing once per settled order in proportion to settled value.
2. **The miss-marker branch is dead.** `delivery_miss:<buyer>` has no writer anywhere in
   `src/farmbench` - only readers (`buyer-standing.ts:131`, `direct-channels.ts:171`) and
   one clear (`logistics.ts:2043-2045`); only tests seed it. The resulting
   `deliveryMissPenaltyCents` is therefore always zero, so the penalty leg of
   `settledLotPriceCents` (`market-sale-paths.ts:634-637`) never fires. Fix: write the
   marker in `applyDeliveryWindowMisses` when a window is missed, or delete the dead
   branch and its penalty field.
3. **A bunch delivery is booked in bushels.** `schedule_delivery` accepts `florist_direct`
   but the scheduled item is `unit: 'bu'`, and the miss penalty is 8c per "bushel" of
   bunches. Give the direct channel its own unit (`bunch`) and receiving slots from the
   channel catalog instead of the elevator's.
