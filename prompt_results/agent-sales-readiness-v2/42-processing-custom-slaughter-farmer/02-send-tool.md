# Stage 2 - Send tool

Is `send_to_processing` exposed, reachable and mutating herd and delivery state?

## What works

- The tool is registered as `send_to_processing`
  (`src/farmbench/tools/registry/markets.ts:1390`) with phase `M/A/E`.
- It resolves the herd by id or first eligible, checks inventory
  (`markets.ts:1415-1500`), runs the shared livestock sale gate
  (standstill, quarantine, certificate, withdrawal; `:1502-1539`), and requires
  weighed pens for carcass species (`:1633-1648`).
- On success it removes head and value (`removeHeadAndValue`, `:1825`), appends
  a herd movement, posts a receivable and schedules a `processing` item with
  the payout amount and due day (`:1880-1916`), and books slot usage
  (`:1898-1914`).
- Grades are state-derived; caller `grade`, `avgWeightKg`, `capacityHead` etc.
  are echoed as ignored (`:1690-1699`, `:1745-1755`).

## What is broken or missing

- **Slot capacity is booked against the send day, not the pickup day.**
  `withProcessorSlotBooking(gate.state, slotProcessorId, state.clock.yearIndex, state.clock.day, headCount)`
  (`markets.ts:1905-1911`) uses the current clock even though the delivery is
  scheduled for `slot.slotDay` (`:1860-1878`).
- **Refusals do not cite the enabling tool.** `NO_DELIVERY_SLOT`
  (`markets.ts:1578-1592`) and `DELIVERY_REJECTED` (`:1727-1740`) return
  reasons but no `enablingTool`, unlike `NOT_READY` (`:1534-1540`) or the
  missing-weight refusal (`:1638-1647`).
- **Caller `species`/`herdId` are not echoed when the first eligible herd is
  used.** The response names `species` but the caller cannot see which herd id
  was picked unless it reads the herd list.

## How to fix

1. Book the slot ledger against `slot.slotDay` (and the pickup year), not
   `state.clock`.
2. Add `enablingTool: 'get_processor_queue'` to `NO_DELIVERY_SLOT` and the
   relevant tool to `DELIVERY_REJECTED`.
3. Return `herdId` in the success payload.
