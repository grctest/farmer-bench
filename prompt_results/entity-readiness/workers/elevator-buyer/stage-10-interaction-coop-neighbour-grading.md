# Stage 10 — Interaction with the co-op, neighbour and diseases of grading

**Gate:** `spot_elevator` enforces the same grade, dockage and moisture truth as the `coop_contract` channel so no outlet pays a caller-supplied premium; neighbour and NPC deliveries are graded identically; buyer standing does not let a caller bypass the player's quality gates.

**Assessment: Functional for the elevator buyer; one standing route bypasses quality gates (ELEV-H1). Co-op-side parity gaps are noted as out-of-scope leads.**

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Elevator uses canonical grade truth | `settle_elevator` uses `settledLotPriceCents` + `gradeDiscountFromPriceCents` + `CANONICAL_GRADE_DISCOUNTS`, state-derived `handlingProfile`, no caller quote (logistics.ts:1757–1794, `:2108–2113`) | source-verified |
| Moisture/dockage shared | `assertLotSaleable` is also called by `sell_spot` (`markets-tool-sell-spot.ts:505–529`), `market-channels.ts:826`, `markets-specialty.ts:928` — the player-facing outlets share the gate | source-verified |
| Neighbour/NPC graded identically | neighbour sale/donation reuse `sharedOutletLotBlock`/`lotConsumptionBlock` (`community.ts`, `food-safety.ts`); NPC arena rows are copies (`publicCompetitorRows`) and do not set sale price | source-verified |
| Standing cannot bypass player gates | `settle_elevator` applies standing only *after* quality gates; `buyerStandingBlock` can only refuse, never clear a gate | source-verified |
| Co-op parity lead (out of scope) | `community.ts#deliver_to_coop` builds a ticket with drying but does not call `assertLotSaleable`/`lienSaleStatusForLot` (`:1091–1109`); tracked in the cooperative-representative audit (COOP-M7), not re-reported here | source-verified / historical |
| **Standing-route bypass** | `settle_negotiated_sale` calls `sellSpotLot` without `assertLotSaleable`/lien, so a buyer session can settle what the elevator outlet refuses | source-verified → **ELEV-H1** |

## Complete trace

- **Public tool/action + schema:** `sell_spot`, `settle_elevator`, `get_elevator_matrix`, `sell_direct`/`deliver_to_coop` (other domain), `settle_negotiated_sale`, `get_reputation`.
- **Registration / availability predicate:** elevator/spot `M/A/E`; co-op delivery per community group; negotiation `*` for open/offer/status.
- **Handler:** each outlet resolves a state-derived price and its own gates; the canonical grade table and moisture disposition are shared engine helpers; co-op handler uses `buildSettlementTicket` with catalog-derived drying but a separate gate set.
- **Engine mutation:** sale consumes lots and posts cash; standing is credited at the canonical key.
- **Scheduler/Night caller:** none regrades at sale; NPC arena advances prices/slots from seeded state.
- **Persisted state & invariants:** settlement replay keys and reputation records shared across outlets.
- **Observation/alert:** matrix preview, standing readouts and cross-outlet `ignoredArgs` disclosures.
- **Ledger/NAV settlement:** all outlets post through `postLedgerEntry` and `scoreFarmRun`.
- **Exact source symbols:** `assertLotSaleable`, `settledLotPriceCents`, `gradeDiscountFromPriceCents`, `CANONICAL_GRADE_DISCOUNTS`, `buyerStandingBlock`, `sharedOutletLotBlock`, `publicCompetitorRows`, `settleNegotiatedSaleTool`.

## Verdict

The elevator outlet consumes the same grade/dockage/moisture truth as the other player-facing outlets, and NPC/neighbour rows cannot forge a buyer price. The exception is the negotiated-sale standing route (ELEV-H1); the co-op-side gate difference is explicitly out of this buyer's scope and left to the co-op audit. Fix and regressions: [findings-and-fixes.md#elev-h1--high](findings-and-fixes.md#elev-h1--high).
