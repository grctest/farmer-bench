# Stage 10 — Interaction with the co-op, neighbour and diseases of grading

## Scope
Verify `spot_elevator` enforces the same grade/dockage/moisture truth as `coop_contract`, neighbour and NPC deliveries are graded identically, and buyer standing cannot bypass the quality gates.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Co-op delivery enforces the same severe-moisture gate | `community.ts#deliver_to_coop` (`elevator_severe_moisture_pct` → `ELEVATOR_REJECTED`) | source-verified |
| Co-op settlement uses `buildSettlementTicket` with shrink/drying | `community.ts` (ticket quantity/shrink/drying) | source-verified |
| Co-op honours shared outlet guard (lien etc.) | `community.ts` → `lotSettlementGuard`, lien release refusal | source-verified |
| Neighbour sale enforces severe-moisture gate | `community.ts#neighbourSaleBlock` path (severe gate → `ELEVATOR_REJECTED`) | source-verified |
| All outlets funnel through `sellSpotLot` | `markets.ts#sellSpotLot` | source-verified |
| Player/pass `spot_elevator` wet gate uses same profile | `markets-tool-sell-spot.ts` (`elevatorMoistureDisposition`) | source-verified |
| Standing cannot bypass quality gates | `assertLotSaleable` runs before `buyerStandingBlock`; both independent | source-verified |
| NPC deliveries are graded from the same roster | `competitor-arena.ts` (capacity only, no price) | source-verified |

## Gate trace

- **Exposed:** `deliver_to_coop` (community), `sell_spot` (markets), `settle_elevator` (logistics), neighbour sale tool.
- **Reachable:** normal state.
- **Executed:** each outlet computes its own gate, then calls the shared engine settlement.
- **Effective:** severe moisture, shrink/drying and lien checks apply on the co-op, neighbour and elevator outlets; a caller on one outlet cannot pay a premium on a rejected lot.
- **Observable:** specific `ELEVATOR_REJECTED` / `SALE_REQUIRES_LIEN_RELEASE` codes with enabling tool.
- **Settled/durable:** all paths post to the ledger once.
- **Repeatable:** identical for a second cycle.

## Verdict

**Functional** for parity across co-op, neighbour and elevator paths. The single exception is the negotiated-sale path (`ELEV-H1`), which bypasses the shared gates for the same buyer.
