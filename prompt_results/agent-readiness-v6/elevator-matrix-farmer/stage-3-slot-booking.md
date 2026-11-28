# Stage 3 — Slot booking (elevator-matrix farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

`schedule_delivery` (M/A/E) books receiving capacity, then `haul_load` (M/A/E) moves the booked bushels/field/lot/destination; `sell_spot` (`E`, scheduleHaul) exposes the helper-driven path. Bookings are consumed without orphan/double-booking.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `schedule_delivery` (M/A/E) | `logistics.ts:1184` | source-verified |
| `haul_load` (M/A/E) | `logistics.ts#logisticsToolEntries` | source-verified |
| `sell_spot` (E) | `markets-tool-sell-spot.ts:103` | source-verified |
| Booking helpers | `logistics.ts#scheduleHaulBooking:598/#bookedDeliveryBu:530` | source-verified |
| Result codes | `tool-codes.ts#TOOL_RESULT_CODES` | source-verified |

## Complete trace

- **Public tool/action & schema:** three tools, phases M/A/E / E; `SLOT_REQUIRED`/`SLOT_FULL` codes in `tool-codes.ts`.
- **Registration & availability:** `logistics.ts`/`markets-tool-sell-spot.ts` entries; gated by lot inventory and capacity.
- **Handler:** `scheduleHaulBooking` consumes booked bushels; `bookedDeliveryBu` checks capacity and competitor bookings.
- **Engine mutation:** delivery record persists; freight cash posts on execution.
- **Scheduler/Night caller:** booked deliveries feed delivery-window checks at Night (stage 6).
- **Persisted state/invariants:** unique delivery IDs; no double-booking.
- **Observation/alert:** `SLOT_FULL` lists alternatives via `rankHaulDestinations`.
- **Ledger/NAV settlement:** freight posts once; lien guard at `lender.ts#lienSaleGuard:661`.
- **Exact source symbols:** `logistics.ts#schedule_delivery/#scheduleHaulBooking/#bookedDeliveryBu`, `markets-tool-sell-spot.ts#sell_spot`.

**No finding.** Booking consumption, activation and `SLOT_FULL` alternatives are source-supported.
