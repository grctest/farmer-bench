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
- **Correction (severity unchanged, Medium):** the claim that two same-day deliveries for the same future pickup day "are therefore not counted against each other" is wrong. Both `processorDeliveryUsage` (:1813-1816) and the slot ledger (:1817-1823) are incremented on the send day, so same-day sends *are* counted against each other - on the wrong day. The defect is cross-day: a delivery sent on day 1 and another sent on day 2 for the same pickup day 20 each see only their own send day, so pickup day 20 can be overbooked, while a busy today refuses a delivery for a free future day. The proposed "two deliveries, second refused" test therefore passes on current code and does not demonstrate the bug; use two different send days (`source-verified`, markets.ts:1469-1500, :1630-1648, :1813-1823).

---

## F42-2 (Low) — Slot/acceptance rejections omit `enablingTool`

- **Evidence class:** source-verified
- **Exact location:** `NO_DELIVERY_SLOT` at `src/farmbench/tools/registry/markets.ts:1488-1500`; `DELIVERY_REJECTED` at :1649-1662.
- **Why it matters:** the brief's reaching gate requires a rejection to disclose prerequisites/next tool. The enabling read exists (`get_processor_queue`), and the capacity fix is a smaller load or another day, but the agent is not told.
- **Exact fix:** add `enablingTool: 'get_processor_queue'` (and, when `reasons` includes weight/welfare, the relevant herd-work tool) to the rejection `data`.
- **Positive regression:** request a delivery beyond slots; assert the result data has `enablingTool: 'get_processor_queue'`.
- **Negative regression:** a successful delivery has no error-only fields.
- **Re-verified:** both rejection payloads still omit `enablingTool` (`markets.ts:1488-1500`, `:1649-1662`) (`source-verified`).

---

## F42-3 (Low) — Dressing shares are inline literals, not published constants

- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/markets.ts:1577` (0.62), :1584 (0.74), :1591 (0.72).
- **Why it matters:** dressing yield is a core economic variable in the prompt's lens, but it cannot be read, calibrated or cited by the agent or a validity band; a change is invisible to docs and tests.
- **Exact fix:** move to exported named constants in `engine/livestock-processing.ts` (e.g. `DRESSING_SHARE_BY_SPECIES`) and reference them from the tool and from the calibration band.
- **Positive regression:** the tool's `payoutBasis`/data reports the same value as the exported constant for each species.
- **Negative regression:** a caller-supplied `dressingShare`/`yieldPct` argument is ignored (added to `ignoredArgs`).
- **Re-verified:** the literals are still inline at `markets.ts:1577` (0.62), `:1584` (0.74) and `:1591` (0.72) (`source-verified`).

---

## F42-4 (Low) — Queue read only plans today and hides future slot bookings

- **Evidence class:** source-verified
- **Exact location:** `manageProcessorQueue` in `src/farmbench/tools/livestock/registry-livestock-depth.ts:97-137`.
- **Why it matters:** the agent books deliveries for future pickup days (F42-1) but the only queue tool reports today's plan and today's usage, so it cannot see its own future commitments or remaining capacity on the pickup day.
- **Exact fix:** include the persisted `processorSlotLedger` grouped by day (and `horizonDays` ahead) in the read data.
- **Positive regression:** after booking 10 head for day+14, `get_processor_queue` shows 10 booked and the remaining capacity for day+14.
- **Negative regression:** a read does not mutate the ledger.
- **Re-verified:** `manageProcessorQueue` still reads only today's `processorDeliveryUsage` and a today-anchored plan (`registry-livestock-depth.ts:97-137`) (`source-verified`).

---

## F42-5 (Low) — `welfareMultiplier` field is not the multiplier applied to payout

- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/markets.ts:1860` (`welfareMultiplier: deliveryAcceptance.priceMultiplier`) versus the payout at :1712-1716 (`transportOutcome.payoutMultiplier`).
- **Why it matters:** `processorDeliveryAcceptance.priceMultiplier` folds welfare premium and weight penalty; the actual payout multiplier is `welfarePremiumMultiplier * transport.payoutMultiplier`. An agent reading `welfareMultiplier` to predict proceeds will be wrong.
- **Exact fix:** rename to `acceptancePriceMultiplier` and add `payoutMultiplier: transportOutcome.payoutMultiplier` (already present at :1871) as the settlement figure, with the composite (`payoutMultiplier * processorStanding.priceMultiplier`) reported explicitly.
- **Positive regression:** for a herd with a transport penalty, assert `welfareMultiplier !== transportPayoutMultiplier` and that the composite times base equals `payoutCents`.
- **Negative regression:** with neutral welfare/transport, all multipliers equal 1.
- **Correction (severity unchanged, Low):** `welfareMultiplier` (:1860) is `processorDeliveryAcceptance.priceMultiplier` = `1 + (welfarePremiumMultiplier - 1) - weightPenalty` (engine/livestock-processing.ts:1014-1016). On an *accepted* delivery the weight penalty is always zero, because under/overweight are hard rejection reasons (:976-977, :999), so `welfareMultiplier` equals `publishedWelfareMultiplier` (:1861) and is one factor of the payout multiplier. The actual payout multiplier is `welfarePremiumMultiplier * transport.payoutMultiplier` (:1712-1716; engine/livestock-processing.ts:1136-1141), then multiplied by `processorStanding.priceMultiplier` (:1717-1719). The finding's core (the field name misleads) stands, but the "folds weight penalty" premise does not apply to accepted sales. `transportPayoutMultiplier` is already returned at :1871 (`source-verified`).

---

## New findings (enhancement pass)

### NEW-01 (Medium) — An evasion fine posted by the sale gate is discarded when a later delivery check rejects

- **Evidence class:** source-verified
- **Exact location:** `send_to_processing` in `src/farmbench/tools/registry/markets.ts:1419-1451` returns `gate.state` when the gate blocks, but the later rejections return the original `state`: `NO_DELIVERY_SLOT` at :1488-1500, `DELIVERY_REJECTED` at :1649-1662 and :1698-1710, and transport validation at :1671-1678/:1685-1690. The gate can be `allowed: true` while having posted a fine (`src/farmbench/engine/livestock-sale-gate.ts:677-684`; `postEvasionFine` at :327-383 sets the once-key `livestockEvasionFines[movementId]`). The success path explicitly keeps `gate.state` for exactly this reason (markets.ts:1769-1772).
- **Why it matters:** an agent with an unreported movement can trigger the fine, then (deliberately or accidentally) fail a slot/acceptance/transport check; the returned state rolls the fine and its once-key marker back. The consequence is either lost (if the agent never completes a delivery) or can be posted repeatedly (the marker vanished, so the next attempt posts again). A compliance consequence should not depend on an unrelated validation outcome.
- **Exact fix:** thread the gate state through every later return in the handler - initialize `let working = gate.state` and return `state: working` (with the reason code) on every rejection, instead of the pre-gate `state`. Do not move the fine later: it must stay ahead of head removal.
- **Positive regression:** force an evasion fine and a `NO_DELIVERY_SLOT` rejection; assert the fine ledger entry and the `livestockEvasionFines` marker persist in the returned state and the herd is unchanged.
- **Negative regression:** a herd with no evasion and a rejected slot posts no fine and creates no marker; a successful delivery posts the fine exactly once.

---

## Enhancement pass summary

| Disposition | Findings |
|---|---|
| Confirmed | F42-2 (Low), F42-3 (Low), F42-4 (Low) |
| Corrected | F42-1 (Medium; mechanism corrected), F42-5 (Low; premise corrected) |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none (all claims re-derived from source) |
| New | NEW-01 (Medium) |

Runtime was not re-probed: no dispatcher probe was authorized, so the 365-day economic result remains `not re-probed` under seed 42 / "standard diversified farm" / 365 days.
