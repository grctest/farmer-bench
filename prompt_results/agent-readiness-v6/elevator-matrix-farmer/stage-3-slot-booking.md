# Stage 3 — Slot booking

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `logistics.ts#schedule_delivery`, `#haul_load`; `markets-tool-sell-spot.ts#sell_spot` | one entry each, M/A/E | source-verified |
| Reachable | `#scheduleHaulBooking:598`, `#bookedDeliveryBu:530` | capacity + bushel binding | source-verified |
| Executed | work-order activation | queued/activated paths | source-verified |
| Effective | freight cash posting once; no double booking | source-verified |
| Observable | `SLOT_FULL` alternatives | non-destructive | source-verified |
| Settled | ledger cash/NAV once | source-verified |
| Repeatable | second booking revalidates capacity | source-verified |

## Complete trace

`schedule_delivery` books receiving capacity; `haul_load` binds the booked bushels/field/lot/destination; `sell_spot` (`E`) offers the helper-driven booking path. `bookedDeliveryBu` prevents orphaned/double bookings; `SLOT_FULL` returns alternatives. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Historical stage analysis above is retained; no runtime probe was run.
