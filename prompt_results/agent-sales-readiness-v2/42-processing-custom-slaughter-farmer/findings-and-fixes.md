# Findings and fixes — processing / custom-slaughter farmer

Ranked Critical / High / Medium / Low. No Critical or High findings: the send → acceptance → slot → receivable → Night cash loop is wired in current source. Runtime was not probed.

---

## F42-1 (Medium) — Slot capacity is checked and booked on the send day, not the pickup day

- **Evidence class:** source-verified
- **Exact location:** `send_to_processing` in `src/farmbench/tools/registry/markets.ts:1630-1648` (reads `processorBookedHead(state, slotProcessorId, state.clock.yearIndex, state.clock.day)`) and :1817-1823 (`withProcessorSlotBooking(..., state.clock.yearIndex, state.clock.day, headCount)`), versus the slot plan at :1473-1485 which assigns `slot.slotDay = requestedPickupDay` (default today + settlement lag).
- **Why it matters:** the inbound delivery is assigned to a future pickup day, but the persisted capacity ledger is incremented on the day the order is placed. Two deliveries placed on the same day for the same future pickup day are therefore not counted against each other, while a delivery for a quiet future day can be refused because today is busy. `processorDeliveryAcceptance` likewise compares `requestedHead + bookedHead(today)` against the daily cap, not the pickup day's cap. This is a real capacity-accounting inconsistency for the documented `pickupDay` workflow.
- **Exact fix:** key `processorBookedHead`/`withProcessorSlotBooking` (and the acceptance `bookedHead` input) on `slot.slotDay` and its resolved `dueYearIndex`, and have `get_processor_queue` read the same key. Keep `processorDeliveryUsage` for same-day walk-ins only.
- **Positive regression:** with capacity N, place two deliveries of N/2+1 head for the same future pickup day; assert the second is refused with `NO_DELIVERY_SLOT`/`DELIVERY_REJECTED` citing the pickup day.
- **Negative regression:** place one delivery for a future pickup day while today is at capacity; assert it is accepted because the pickup day is free, and today's walk-in ledger is unchanged.

---

## F42-2 (Low) — Slot/acceptance rejections omit `enablingTool`

- **Evidence class:** source-verified
- **Exact location:** `NO_DELIVERY_SLOT` at `src/farmbench/tools/registry/markets.ts:1488-1500`; `DELIVERY_REJECTED` at :1649-1662.
- **Why it matters:** the brief's reaching gate requires a rejection to disclose prerequisites/next tool. The enabling read exists (`get_processor_queue`), and the capacity fix is a smaller load or another day, but the agent is not told.
- **Exact fix:** add `enablingTool: 'get_processor_queue'` (and, when `reasons` includes weight/welfare, the relevant herd-work tool) to the rejection `data`.
- **Positive regression:** request a delivery beyond slots; assert the result data has `enablingTool: 'get_processor_queue'`.
- **Negative regression:** a successful delivery has no error-only fields.

---

## F42-3 (Low) — Dressing shares are inline literals, not published constants

- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/markets.ts:1577` (0.62), :1584 (0.74), :1591 (0.72).
- **Why it matters:** dressing yield is a core economic variable in the prompt's lens, but it cannot be read, calibrated or cited by the agent or a validity band; a change is invisible to docs and tests.
- **Exact fix:** move to exported named constants in `engine/livestock-processing.ts` (e.g. `DRESSING_SHARE_BY_SPECIES`) and reference them from the tool and from the calibration band.
- **Positive regression:** the tool's `payoutBasis`/data reports the same value as the exported constant for each species.
- **Negative regression:** a caller-supplied `dressingShare`/`yieldPct` argument is ignored (added to `ignoredArgs`).

---

## F42-4 (Low) — Queue read only plans today and hides future slot bookings

- **Evidence class:** source-verified
- **Exact location:** `manageProcessorQueue` in `src/farmbench/tools/livestock/registry-livestock-depth.ts:97-137`.
- **Why it matters:** the agent books deliveries for future pickup days (F42-1) but the only queue tool reports today's plan and today's usage, so it cannot see its own future commitments or remaining capacity on the pickup day.
- **Exact fix:** include the persisted `processorSlotLedger` grouped by day (and `horizonDays` ahead) in the read data.
- **Positive regression:** after booking 10 head for day+14, `get_processor_queue` shows 10 booked and the remaining capacity for day+14.
- **Negative regression:** a read does not mutate the ledger.

---

## F42-5 (Low) — `welfareMultiplier` field is not the multiplier applied to payout

- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/markets.ts:1860` (`welfareMultiplier: deliveryAcceptance.priceMultiplier`) versus the payout at :1712-1716 (`transportOutcome.payoutMultiplier`).
- **Why it matters:** `processorDeliveryAcceptance.priceMultiplier` folds welfare premium and weight penalty; the actual payout multiplier is `welfarePremiumMultiplier * transport.payoutMultiplier`. An agent reading `welfareMultiplier` to predict proceeds will be wrong.
- **Exact fix:** rename to `acceptancePriceMultiplier` and add `payoutMultiplier: transportOutcome.payoutMultiplier` (already present at :1871) as the settlement figure, with the composite (`payoutMultiplier * processorStanding.priceMultiplier`) reported explicitly.
- **Positive regression:** for a herd with a transport penalty, assert `welfareMultiplier !== transportPayoutMultiplier` and that the composite times base equals `payoutCents`.
- **Negative regression:** with neutral welfare/transport, all multipliers equal 1.
