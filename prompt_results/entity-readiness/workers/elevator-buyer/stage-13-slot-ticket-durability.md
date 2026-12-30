# Stage 13 — Slot and ticket durability across ticks

## Scope
Verify a booked slot and an issued settlement ticket survive the next tick and the year boundary without replay/duplication; `assertStateInvariants` rejects a second payment on the same ticket; `neg-buyer-standard` boundary (4 rounds, 1.5%/1%, 20%, 10%, 5 days) is published and recoverable.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Ticket id includes year+day and is unique | `elevator.ts#elevatorSettlementTicketId` | source-verified |
| Persisted settlement dedupes on ticket id | `elevator.ts#persistElevatorSettlement` | source-verified |
| Invariant rejects duplicate ticket payment | `invariants.ts#assertElevatorSettlements` | source-verified |
| Slots refresh across the year boundary with unique ids | `competitor-arena.ts#elevatorSlots`; EB-12 committed test | source-verified; committed-artifact |
| Farm reservation mirror survives refresh | `withFarmSlotReservation`, `farmBookedBySlot` | source-verified |
| 4-round cap enforced | `negotiation.ts` `round > session.maxRounds` | source-verified |
| 5-day expiry recoverable | `expireNegotiationSession`, `reopen_negotiation` tool; `observe-alerts` negotiation_expiry | source-verified |
| 1.5%/1% concession, 20% weight, 10% spread published | `publicNegotiationSessions` publishes only relationshipFactor/maxRounds/expiry/band | source-verified (partial — `ELEV-M3`) |

## Gate trace

- **Exposed:** `reopen_negotiation` (`leases.ts`), `get_negotiation_status`, `assertStateInvariants`.
- **Reachable:** expired session → `EXPIRED` with `enablingTool: reopen_negotiation`.
- **Executed:** `runTick`/`advanceCompetitorArenaState` refresh the arena; `assertStateInvariants` runs at the phase boundary.
- **Effective:** a duplicate ticket id cannot persist (invariant throws); the year boundary wraps slots with unique ids and carries farm bookings.
- **Observable:** `observe-alerts.ts#namedDeadlines` publishes a `negotiation_expiry` deadline pointing at `get_negotiation_status`; `slices.elevator` publishes slots.
- **Settled/durable:** settlement record survives ticks in `state.elevator.settlements`; slots refresh keeps the reservation.
- **Repeatable:** second cycle works; replayed ticket refused.

## Verdict

**Partially functional.** Slot and ticket durability are enforced in source. One Medium gap: three of the five `neg-buyer-standard` terms are hidden from observations (`ELEV-M3`). Expiry and round cap are published and recoverable.
