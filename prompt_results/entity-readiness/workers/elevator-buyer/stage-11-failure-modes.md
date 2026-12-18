# Stage 11 — Failure modes

**Gate:** the named failures are real and consequential: wet-lot rejection, lost/double-booked slot, out-of-hours delivery, excessive dock or grade haircut, replayed ticket, missing named buyer ID. Each guard path must fail safely — no cash mint, no duplicated receipt, no silently reset standing — and recovery must be actionable through a public tool.

**Assessment: Functional, with the negotiated gate bypass recalled.**

## Evidence matrix

| Failure | Guard and code | Recovery | Class |
|---|---|---|---|
| Wet lot | `assertLotSaleable` → `ELEVATOR_REJECTED` (logistics.ts:1477–1483); inline `sell_spot` equivalent (markets-tool-sell-spot.ts:516–529) | `manage_storage` / `dry_batch`, `targetMoisturePct` | source-verified |
| Lost / double-booked slot | `schedule_delivery` `SLOT_FULL` with `nextAvailableDay` (`:1365–1377`); `haul_load` `SLOT_REQUIRED` when no covering booking (`:1075–1087`); `withFarmSlotReservation` preserves farm bookings | re-book on `nextAvailableDay`; `get_elevator_slots` | source-verified |
| Out-of-hours | `OUT_OF_HOURS` from `schedule_delivery` (`:1313–1325`) and `scheduleHaulBooking` (`:660–675`) with `deliverySlots` and `enablingTool: schedule_delivery` | wait for a receiving slot, then book | source-verified |
| Excessive dock / grade haircut | cracked/mixing/inspection/mycotoxin dockage and grade discount all price from state; `buildSettlementTicket` sums lines and `settlementCashReconciliation` fails closed (`:2007–2026`) | dry/clean the lot, regrade via storage tools, renegotiate | source-verified |
| Replayed ticket | handler `ALREADY_SETTLED` (`:1449–1465`) plus dispatcher content-addressed idempotency (`dispatcher.ts:922`) and `assertStateInvariants` duplicate-id throw (invariants.ts:781) | read receipt via `get_observation`/journal; no retry needed | source-verified |
| Missing named buyer ID | no catalog buyer-person row; `buyerStaffView` uses a derived label | catalog fix required | source-verified → **ELEV-M1** |
| **Negotiated gate bypass** | wet/pledged lot can settle via `settle_negotiated_sale` | add gates | source-verified → **ELEV-H1** |

## Complete trace

- **Public tool/action + schema:** `settle_elevator`, `sell_spot`, `schedule_delivery`, `haul_load`, `get_elevator_slots`, `manage_storage`, `reopen_negotiation`, `get_observation`.
- **Registration / availability predicate:** each failure tool is registered once; guards execute in the handler after phase availability.
- **Handler:** all refusal branches return the pre-call `state` (no ledger, no inventory, no standing change); `SETTLEMENT_RECONCILIATION_FAILED` returns the unchanged state when the receipt disagrees with posted cash.
- **Engine mutation:** none on a failed path; the only successful mutation is the single reconciled posting.
- **Scheduler/Night caller:** none re-attempts a failed sale; work-order activation failure leaves a proposal with `activate_work_order` hint.
- **Persisted state & invariants:** settlement id uniqueness, haul receipt id uniqueness, ledger balance and once-keys.
- **Observation/alert:** specific codes + `enablingTool` on every refusal; full-slot and queued-haul alerts.
- **Ledger/NAV settlement:** no cash on failure; `scoreFarmRun` sees no change.
- **Exact source symbols:** `assertLotSaleable`, `OUT_OF_HOURS`, `SLOT_FULL`, `SLOT_REQUIRED`, `ALREADY_SETTLED`, `elevatorSettlementTicketId`, `settlementCashReconciliation`, `assertStateInvariants`, `reopenNegotiationSession`.

## Verdict

Every named failure is real and fails safely with an actionable next tool; no cash mint or duplicated receipt was found on the guarded paths. Two caveats: the missing named buyer person (ELEV-M1) and the negotiated-sale path that skips the wet/lien gates (ELEV-H1). Fixes and regressions: [findings-and-fixes.md#elev-h1--high](findings-and-fixes.md#elev-h1--high), [#elev-m1--medium](findings-and-fixes.md#elev-m1--medium).
