# Stage 3 — Slot booking

`schedule_delivery` (`M/A/E`), `haul_load` (`M/A/E`), or `sell_spot` (`E`, `scheduleHaul:true`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `logistics.ts:1262`, `:939`; `sell_spot` `markets-tool-sell-spot.ts:126` |
| Reachable | pass | phases `M/A/E` / `E`; machine and cash gates surfaced |
| Executed | pass | `scheduleHaulBooking` (`logistics.ts:607`), `bookedDeliveryBu` (`:539`) |
| Effective | pass | booking consumed only after work-order creation succeeds (`logistics.ts:1110-1118`) |
| Observable/recoverable | pass | `SLOT_REQUIRED` (`:1047`), `INSUFFICIENT_FUNDS`, `INSUFFICIENT_INVENTORY`, `PRECONDITION_FAILED` with enabling tools |
| Settled/durable | pass | reservation prevents double-booking (`haulReservedQuantity`, `:989-1007`) |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: three entries.
- Registration/availability: one each.
- Handler: `logisticsToolEntries`.
- Engine mutation: booking schedule, freight debit, work order.
- Scheduler/Night caller: work-order activation; Night miss sweep.
- Persisted state/invariants: `scheduled` delivery items, lot reservation.
- Observation/alert: queue wait/idle cost in the response.
- Ledger/NAV: freight cash posting.
- Source symbols: `scheduleHaulBooking` `logistics.ts:607`; `bookedDeliveryBu` `:539`.
- Evidence class: source-verified.

No orphaned/double-booked delivery was found: the booking is decremented after success and the lot reservation blocks overlapping hauls.

Verdict: **Fully functional** (source-verified).
