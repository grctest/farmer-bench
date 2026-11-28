# Stage 9 — Specific duties: haul booking queues and contested slots

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Slot report capacity/booked/available | `src/farmbench/engine/competitor-arena.ts:245-287` | source-verified |
| Booking queue with capacity ceiling | `src/farmbench/tools/registry/logistics.ts:1185-1210` | source-verified |
| NPC contention aggregate via `competitors[0]` | `src/farmbench/engine/competitor-arena.ts:110-113` | source-verified |
| Farm reservation persisted | `src/farmbench/engine/competitor-arena.ts:130-133,218-223` | source-verified |
| Slot reaches ledger via ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `logistics.ts:1325-1351` | source-verified |

## Complete trace

- `elevatorSlots` builds day slots with `ownerId` from the lead competitor and aggregate `bookedUnits`; farm bookings mirror `state.scheduled` and survive refresh/year boundary.
- `schedule_delivery` gives `SLOT_FULL` with next availability; `settle_elevator` uses the ticket id replay guard.
- Per-NPC reservations are not published — EL-02.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Real queue/fair ordering/capacity — yes. NPC competition — aggregate only (EL-02). Actionable activation path — yes (`schedule_delivery`).

## Findings raised here

- EL-02 (Medium).
