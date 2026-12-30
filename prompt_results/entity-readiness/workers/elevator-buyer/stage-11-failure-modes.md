# Stage 11 — Failure modes

## Scope
Re-verify the named failures: wet-lot rejection, lost/double-booked slot, out-of-hours delivery, excessive dock/grade haircut, replayed ticket, missing named buyer id. Confirm each guard fails safely (no cash mint, no duplicate receipt, no silent standing reset) and recovery is actionable.

## Evidence matrix

| Failure | Guard | Result / state | Evidence class |
|---|---|---|---|
| Wet lot (> severe gate) | `assertLotSaleable` in `settle_elevator`; same in `sell_spot` | `ELEVATOR_REJECTED`, `enablingTool: manage_storage`, `action: dry_batch` | source-verified |
| Out-of-hours delivery | `schedule_delivery` → `deliveryWithinHours` | `OUT_OF_HOURS`, unchanged state, enabling `schedule_delivery` | source-verified |
| Over-booked/lost slot | `schedule_delivery` capacity check | `SLOT_FULL` + `nextAvailableDay`, unchanged state | source-verified |
| Unbooked haul | `haul_load` `booked < bushels` | `SLOT_REQUIRED`, unchanged | source-verified |
| Replayed ticket | `settle_elevator` replay guard + `assertElevatorSettlements` | `ALREADY_SETTLED`; invariant throws on duplicate id | source-verified |
| Excessive dock/grade haircut | canonical `GRADE_DISCOUNTS`, engine price, `settledLotPriceCents` | caller price ignored, haircut applied from state; tick size bounded | source-verified |
| Missing named buyer id | no catalog person record | `ELEV-M1` — buyer only addressable by id string | source-verified |
| Negotiated sale bypass | `settle_negotiated_sale` skips gates | `ELEV-H1` — a wet/pledged lot can settle at the agreed price | source-verified |
| Negotiator overruns | `expireNegotiationSession`, `maxRounds` | `EXPIRED` with `enablingTool: reopen_negotiation` | source-verified |

## Safety check per failure
- Wet lot: no ledger write, lot stays in inventory.
- Slot: capacity cannot be exceeded because the check uses farm bookings + NPC pool; `bookedDeliveryBu` is recomputed from persisted scheduled state.
- Out-of-hours: `deliveryWithinHours` runs first, before any scheduled item is written.
- Replay: `ticketId` is state-derived (`SETTLE-<order>-<year>-<day>-<lot>`); the guard matches either derived id or echoed receipt id.
- Standing reset: rejected calls return unchanged state, so standing is never silently changed; `assertStateInvariants` validates bounds.
- Missing person id: no crash; the buyer is reachable via `elevator`; but no named contact exists.

## Verdict

**Partially functional.** Six of the seven named failures fail safely with a specific code and recovery path. The exception is the negotiated-sale bypass (`ELEV-H1`) and the structural missing named buyer person (`ELEV-M1`).
