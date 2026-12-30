# Stage 10 — Interaction with the elevator, buyer and neighbour co-op state

**Verdict:** Partially functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify `buildSettlementTicket` and channel settlement treat the co-op consistently with the spot elevator (no bypass of grade/dockage/moisture truth); the co-op neighbour state and `coop_contract` channel share persisted standing; `npc-prairie` does not receive member terms.

## Evidence matrix

| Check | Public tool / action | Registration / schema | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Ticket parity | `deliver_to_coop` | phase `M/A/E` | `buildSettlementTicket({ quantityBu, priceCentsPerBu: quotedPrice, shrinkQuantityBu, dryingFeeCents })` (`registry/community.ts:759-766`; `elevator.ts:884-940`) | ticket returned | - | not persisted (COOP-M2) | response `settlementTicket` | settlement via `sellSpotLot` | source-verified |
| Grade parity | `deliver_to_coop` vs `settle_elevator` | - | both call `spotQuoteForLot` + `buildSettlementTicket` (`registry/logistics.ts:1486+`) | - | - | - | - | - | source-verified |
| Moisture parity | both | - | both read `handlingProfile` gates and `elevatorScaleShrink`/`elevatorDryingFeeCents` | - | - | - | - | - | source-verified |
| Shared standing | delivery / miss / default | - | delivery writes delivery store + `neighbour:neighbour-coop`; miss writes delivery store only; premium reads `neighbour-coop` (COOP-H1) | - | - | split | - | - | source-verified |
| `npc-prairie` isolation | `get_community`, `get_reputation` | - | competitor is in arena, `counterpartyKind` `npc_farm`; not written on co-op events | - | - | - | - | - | source-verified |
| Booking vs delivery queue | `schedule_delivery` vs `deliver_to_coop` | - | booking includes competitor queue; delivery capacity gate does not (COOP-M1) | - | - | - | - | - | source-verified |

## Findings

- Co-op settlement uses the same `buildSettlementTicket`, `spotQuoteForLot` grade truth and moisture shrink/drying helpers as the elevator; no grade/moisture bypass.
- The co-op neighbour store and the `coop_contract` delivery store are not a single authority (COOP-H1); `npc-prairie` never receives member terms and is correctly separated.
- The elevator matrix advertises the co-op premium unconditionally, misrepresenting the delivery gate (COOP-H4).
- The settlement receipt is not persisted (COOP-M2).
