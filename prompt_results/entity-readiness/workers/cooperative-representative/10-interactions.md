# Stage 10 — Interaction with the elevator, buyer and neighbour co-op state

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify `buildSettlementTicket` and channel settlement treat the co-op consistently with the spot elevator (no bypass of grade, dockage or moisture truth); the co-op neighbour state and `coop_contract` channel share the persisted standing; the competing `npc-prairie` does not receive the member's terms.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Partial | source-verified (COOP-H1, COOP-M7) |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Partial | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `deliver_to_coop`, `sell_spot`, `settle_elevator`, `schedule_delivery`/`haul_load`, `get_elevator_matrix`, `get_market_standing`, `get_community`.
- **Registration and availability predicate.** `community.ts` 84.5; `markets.ts`/`markets-tool-sell-spot.ts`, `logistics.ts`; all admitted.
- **Handler.** `deliver_to_coop` builds its ticket with the same `elevator.ts#buildSettlementTicket` used by elevator settlement and the same `handlingProfile` shrink/drying constants; it calls the same `sellSpotLot` canonical sale path with `priceIsStateDerived = true`. The quote is co-op-specific (`spotQuoteForLot(state, lot.id, COOP_DELIVERY_BUYER_ID)`), so grade truth is shared while the channel premium is added state-side.
- **Engine mutation.** Same lot-consumption and ledger posting grammar as elevator; co-op adds patronage postings and neighbour standing mirror.
- **Scheduler/Night caller.** Shared `applyDeliveryWindowMisses` for all ranked buyers; co-op specific call/failure sweeps in `lending-night.ts`.
- **Persisted state and invariants.** Neighbour standing, reputation, `marketSalePaths.counterpartyStanding`, delivery bookings with `canonicalDeliveryDest`; `assertCoopState` and ledger invariants.
- **Observation/alert.** `get_elevator_matrix` exposes co-op receiving capacity 6,000 (`remainingReceivingBu`) while `deliver_to_coop` enforces 4,000 (`markets.json`) — COOP-M3. `get_market_standing` raw delivery standing vs `get_community` neighbour standing — COOP-H1.
- **Ledger/NAV settlement.** Same `postLedgerEntry` balanced grammar; no caller price; lien gate parity missing on co-op path (COOP-M7).
- **Exact source symbols.** `elevator.ts#buildSettlementTicket`, `#elevatorScaleShrink`, `#elevatorDryingFeeCents`; `markets.ts#sellSpotLot`, `#spotQuoteForLot`; `logistics.ts#receivingCapacityBu`, `#remainingReceivingBu`, `#canonicalDeliveryDest`, `#haulDistanceKm`; `buyer-standing.ts#getBuyerStanding`; `community.ts#deliver_to_coop`; `negotiation.ts#counterpartyKind`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Same ticket/grade/dockage/moisture truth as elevator | source-verified | shared `#buildSettlementTicket`, handling profile, `sellSpotLot` | Confirmed |
| No grade/dockage bypass | source-verified | state-derived quote, `priceIsStateDerived=true`, ignored caller price | Confirmed |
| Co-op neighbour state and channel share standing | source-verified | separate neighbour / reputation / delivery stores; no unification | Refuted (COOP-H1) |
| `npc-prairie` does not get member terms | source-verified | competitor arena row; `counterpartyKind('npc-prairie') = 'npc_farm'`; no tool routes co-op terms to it | Confirmed |
| Capacity shown at settlement matches booking | source-verified | 4,000 vs 6,000 | Refuted (COOP-M3) |

## Findings

- COOP-H1 (High) — neighbour state and `coop_contract` channel do not share one standing.
- COOP-M3 (Medium) — two published daily capacities for the same buyer.
- COOP-M7 (Medium) — lien gate parity missing.

## Verdict

**Partially functional.** Settlement-grade truth is shared, but standing and capacity are not single-sourced across the co-op/elevator surfaces.
