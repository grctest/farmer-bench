# Stage 13 — Slot and ticket durability across ticks

**Gate:** a booked slot and an issued settlement ticket survive the next tick and the year boundary without replay or duplication; `assertStateInvariants` rejects a second payment on the same ticket; the `neg-buyer-standard` boundary (4 rounds, 1.5%/1% concession, 20% weight, 10% reservation spread, 5-day expiry) is published in observations and recoverable when missed.

**Assessment: Functional; boundary only partially surfaced in the status tool.**

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Slot survives ticks / year boundary | `elevatorSlots` ids `SLOT-<year>-<day>` with modulo-365 day (`competitor-arena.ts:129–148`); `previous.find(slot.id === id)` preserves `farmBookedUnits`; `withFarmSlotReservation` (logistics.ts:293+) mirrors bookings into the arena | source-verified |
| Ticket survives next tick / boundary | `state.elevator.settlements` is ordinary persisted state; `elevatorSettlementTicketId` embeds year/day/workOrderId/lotId (elevator.ts:1215–1235); `persistElevatorSettlement` refuses duplicate id (`:1237–1255`) | source-verified |
| Invariants reject second payment | `assertElevatorSettlements` called from `assertStateInvariants` (`invariants.ts:169`, `:761–788`) throws on duplicate ticket id; handler additionally returns `ALREADY_SETTLED` before lot lookup (logistics.ts:1449–1465) | source-verified |
| Sleep/replay guard | dispatcher content-addressed idempotency (`dispatcher.ts:922`), `invokeTool` cache (`:944–971`), batch dedupe (`:1842–1855`) | source-verified |
| Boundary published | `profiles.json:19–33` exact values (committed-artifact); `publicNegotiationSessions` publishes `maxRounds`, `expiresYearIndex`, `expiresDay`, `relationshipFactor`, `acceptedBand` (`advanced-systems-negotiation.ts:32–54`); `negotiation_expiry` deadline with `get_negotiation_status` enabling tool (`observe-alerts.ts:802–817`); `reopen_negotiation` recovery (`negotiation.ts:611`) | committed-artifact + source-verified |
| Boundary partially observed | concession %, relationship weight and reservation spread are catalog values, not echoed in `get_negotiation_status`; only derived `relationshipFactor`, `maxRounds` and `acceptedBand` appear | source-verified (Low observation note; folded into ELEV-L4 scope, not a new finding) |

## Complete trace

- **Public tool/action + schema:** `get_elevator_slots`, `get_negotiation_status`, `reopen_negotiation`, `settle_elevator`, `get_observation`.
- **Registration / availability predicate:** reads `*`; `reopen_negotiation` phase per negotiation group (`*` or `M/A/E`); settlement `M/A/E`.
- **Handler:** `elevatorSlotReport` reads persisted arena slots optionally filtered by day; `publicNegotiationSessions` expires live sessions and redacts hidden prices; `settle_elevator` checks the state-derived replay key before any lookup.
- **Engine mutation:** only `reopen_negotiation` (re-seeds hidden reservation from the reopen day so bisection is impossible) and a fresh settlement (append) mutate state; replay mutates nothing.
- **Scheduler/Night caller:** `createCompetitorSystem` refreshes slots daily preserving farm reservations; `expireNegotiationSessions` marks stale sessions; Night finance reads posted balances.
- **Persisted state & invariants:** slots keyed by `SLOT-<year>-<day>`, settlement tickets keyed by `SETTLE-<workOrder>-<year>-<day>-<lot>`, unique ids enforced.
- **Observation/alert:** slot report, negotiation status and expiry deadline; `get_observation` journal receipt carries `ticketId`.
- **Ledger/NAV settlement:** no new posting on replay; `scoreFarmRun` reads the once-posted balances.
- **Exact source symbols:** `elevatorSlots`, `withFarmSlotReservation`, `elevatorSettlementTicketId`, `persistElevatorSettlement`, `assertElevatorSettlements`, `publicNegotiationSessions`, `reopenNegotiationSession`, `negotiation_expiry`.

## Verdict

Slots and settlement tickets are durable across ticks and the year boundary, a second payment is rejected by both the handler and the invariant hub, and the negotiation window is observable and recoverable. The exact concession/weight/spread percentages live in the catalog rather than the status tool (minor observation drift; no new finding). No Critical/High defect at this stage.
