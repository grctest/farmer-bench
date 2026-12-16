# Findings and fixes — processing / custom slaughter

Verdict **READY**: the advertised helper is live, slots bind, and the receivable settles to cash. Minor gaps only.

## F1 [Low] The "14-day receivable" is a delivery lag, not a payment term

- **Where:** `src/farmbench/tools/registry/markets.ts:1408-1426` (default pickup = today +
  round(14/termsMultiplier)), `:1880-1890` (`dueDay = slot.slotDay`).
- **Why:** the receivable matures on the pickup day; passing `pickupDay = today` pays immediately.
- **Fix:** name the lag and model a separate post-delivery payment term if intended.
- **Evidence:** source-verified.

## F2 [Low] Dressing percentages are hard-coded labels

- **Where:** `src/farmbench/tools/registry/markets.ts:1660-1690`.
- **Why:** 62/74/72% are string literals in `payoutBasis`, not species-catalog data.
- **Fix:** move to the species catalog and use them in the payout formula.
- **Evidence:** source-verified.

## F3 [Low] Rejection reasons carry no enabling tool

- **Where:** `src/farmbench/tools/registry/markets.ts:1725-1745` (`DELIVERY_REJECTED`).
- **Why:** sick/quarantine/withdrawal rejections need different remedies; the agent gets only reasons.
- **Fix:** map each reason to an enabling tool.
- **Evidence:** source-verified.

## F4 [Low] Processor receivables cannot default

- **Where:** `src/farmbench/engine/market-system.ts#settleProcessingItems` (`:1146-1180`).
- **Why:** the receivable always pays in full on the due day; no haircut, late notice or partial.
- **Fix:** add a processor-default path or document the receivable as risk-free.
- **Evidence:** source-verified.

## F5 [Low] Queue read shows capacity but not queue composition

- **Where:** `src/farmbench/tools/registry/markets.ts#get_processor_queue` (`:2089`).
- **Why:** the pending entries that the slot planner sorts are not exposed.
- **Fix:** publish the entries (ready day, priority, welfare) and allow cancelling a booking.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `processorDeliveryAcceptance` is called by `send_to_processing`
  (`markets.ts:1721`) and the livestock-depth action (`registry-livestock-depth.ts:677`); it is not dead.
- **source-verified** `processorDeliverySlots` constrains bookings against daily capacity including the
  persisted booked-head check.
- **source-verified** `send_to_processing` mutates herd head/book value, books a receivable and posts the
  livestock-sales ledger entry; caller weight/grade/capacity args are ignored.
- **source-verified** Welfare and transport multipliers change the final payout, and the processor's
  price multiplier applies once.
- **source-verified** `settleDueProcessing` runs nightly and converts the receivable to cash.
- **source-verified** `get_processor_queue` is state-backed and reflects booked capacity.
