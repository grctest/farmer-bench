# Stage 4 — Slots

**Question:** does `processorDeliverySlots` actually constrain how many deliveries can be booked?

**Short answer:** it constrains **same-day** bookings, but the persisted slot ledger is keyed by the *booking* day, not the *pickup* day. A delivery booked for tomorrow consumes today's capacity and blocks a delivery for today; the pickup day's capacity is only consumed if the booking is made on that day. This was reproduced with a fixed-seed dispatcher probe.

## How capacity and slots are built

- Capacity is derived from herd scale: `processorDailyCapacity` (`livestock-processing.ts:73-95`) = `max(largestHerd, min(500, max(1, ceil(totalHead * 0.6))))`, with `PROCESSOR_CAPACITY_HEAD_SHARE = 0.6` and `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500`.
- Persisted usage: `processorCapacityForState` (`livestock-processing.ts:144-165`) reads only the legacy `processorDeliveryUsage[<year>-<day>]`.
- Persisted per-processor ledger: `processorSlotLedgerKey` = `<processorId>:<yearIndex>-<day>` (`livestock-processing.ts:179-185`), read by `processorBookedHead` (`:192-219`) and written by `withProcessorSlotBooking` (`:227-246`).
- The planner itself is pure: `processorDeliverySlots` (`:803-880`) sorts by ready day/priority/welfare/id and fills each slot day up to `dailyCapacityHead`, queueing what does not fit in the horizon.

## What the send handler does

`send_to_processing` (`markets.ts:1583-1615`) computes:

```
usageKey   = `${state.clock.yearIndex}-${state.clock.day}`   // booking day
usedToday  = capacity.usedToday                             // booking day
slotPlan   = processorDeliverySlots({ entries: [herd], day: state.clock.day,
              dailyCapacityHead: max(0, dailyCapacityHead - usedToday) })
```

The requested `pickupDay` only affects the entry's `readyDay`; it is never used as the ledger day. After a successful send, both ledgers are written under the booking day (`markets.ts:1938-1951`), even when `slot.slotDay` is in the future. The scheduled item is then due on `slot.slotDay` (`markets.ts:1890-1901`).

`processor_delivery` behaves differently: it books usage only when `slot.slotDay === state.clock.day` (`registry-livestock-depth.ts:842-858`). So the two outlets disagree about which day owns the booking.

## Fixed-seed dispatcher probe (`--seed 1`, opening herd 60 layer)

```
future-day send (20 head, pickup day 2): OK
  usage: {"0-1":20}
  slotLedger: {"prairie_processing:0-1":20}
  scheduled: [{"id":"PROC-0-1-1","dueDay":2,"kind":"processing",...}]
same-day send (35 head, pickup day 1): NO_DELIVERY_SLOT
  data: {"dailyCapacityHead":40,"usedToday":20,
         "queued":[{"id":"H-001","head":35,"slotDay":8,...}],
         "capacityUsed":0,"dailyCapacity":20,"overflow":true,
         "overflowCode":"PROCESSOR_CAPACITY_OVERFLOW"}
```

The 20 head are due **tomorrow**, yet they consumed day 1's capacity and starved a same-day delivery. The converse also holds: because the ledger resets with the calendar, repeated bookings made on different days for the same pickup day never accumulate against that pickup day's cap.

## Secondary defects

- **Two parallel ledgers.** `processorCapacityForState` reads `processorDeliveryUsage`; acceptance and the booking writer also use `processorSlotLedger` (`markets.ts:1743-1762,1944-1950`). `processorBookedHead` falls back from one to the other only for `DEFAULT_PROCESSOR_ID` (`livestock-processing.ts:212-217`), so for a catalog processor id a legacy-only booking is invisible to the acceptance gate while still reducing the planner's capacity.
- **Unbounded ledger.** `processorSlotLedger` accumulates one key per processor per calendar day forever; the invariant validates each entry (`invariants-extra.ts:3145-3162`) but caps neither count nor age.
- **Capacity shrinks as stock is sold.** Capacity is recomputed from the *current* herd head after every delivery, so capacity is pro-cyclical and a remaining herd can have less headroom than the first booking assumed.
- **Queue plan ignores the ledger.** `manageProcessorQueue` (`registry-livestock-depth.ts:114-125`) plans future days without reading `processorSlotLedger` for those days.

## Verdict

**Partially enforced.** Same-day over-capacity is refused (good), but the slot budget is charged to the wrong day, which both blocks legitimate same-day deliveries and allows the pickup day to be overbooked across days.
