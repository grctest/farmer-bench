# Stage 5 — Ticket build

The question is whether `buildSettlementTicket` is called by the settle tool with the real lot rather than a fabricated one, and whether its lines reconcile to cash. **Yes on both:** the builder receives the hauled lot's quantity, price, shrink, drying and dockage inputs, and its net equals the posted cash result; the caveat is the zero grade line and the fact that the builder is a receipt, not the pricing engine.

## What works

- `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:716-759`) is imported and called in production at `src/farmbench/tools/registry/logistics.ts:10,923-934`. Its input comes from the real lot: `quantity` is `min(lot.quantity, quantityBu)` (`:639-642`), `priceCentsPerBu` is the engine-derived `price` (`:764`), and `shrinkQuantityBu`, `dryingFeeCents`, cracked/mixing/inspection dockage and queue cost are all computed from that lot and its delivery booking (`:690-711,769-800,833-845,899-919`). [[lat.md/marketing-channels#Elevator and freight]]
- The builder is auditable: every deduction is a named `SettlementTicketLine` (`elevator.ts:683-708,726-758`), gross is `round(quantityBu * priceCentsPerBu)` (`:745`), and `netCents = max(0, gross + deductions)` is the sum of the lines (`:753-758`) with no silent re-rounding.
- The ticket is returned to the agent as both `data.settlementTicket` and `data.ticketLines` (`logistics.ts:1009-1010`), alongside `revenueCents` and `netRevenueCents` (`:1007-1008`), so the agent can recompute independently.
- `sellSpotLot` (`src/farmbench/engine/markets.ts:376-493`) prices `paidQuantityBu * price − dryingFee` (`:419-423`), and `paidQuantityBu = quantity − shrinkQuantityBu` (`logistics.ts:702-717`), so ticket `gross − moisture_shrink − drying_charge` matches posted gross revenue; subtracting the dockage adjustment and queue cost matches `finalRevenue − queueCostCents` (`logistics.ts:870-919`).

## What is broken or missing for an AI agent

- **F-02 — one line is intentionally missing.** `gradeDiscountCents: 0` (`logistics.ts:928`) means the displayed ticket cannot independently show the grade haircut that is already inside `price`; an agent reconciling `gradeDiscountCents` in `data` (`:982`) against `ticketLines` will find a gap.
- **F-05 — cracked-grain line is always zero on the live path.** `crackedPct` is read from `lot.harvestReport?.crackedGrainPct` (`logistics.ts:765-768`), but the haul-created elevator lot (`src/farmbench/engine/crop-haul.ts:62-76`) never copies `harvestReport`, so the `cracked_grain_dockage` line (`:734`, `:929`) is always 0 for hauled grain.
- **F-01 — the builder is not the published calculator.** `elevatorSettlementCents` (`elevator.ts:246-256`) is the helper [[lat.md/marketing-channels#Elevator and freight]] names for pricing a load, yet the ticket uses its own gross/deduction sum; an agent that quotes `elevatorSettlementCents(quantity, price, discount, drying)` against `ticket.netCents` is comparing two independent formulas.
- No pre-settlement ticket preview tool exists: the agent must call the mutating `settle_elevator` to obtain `ticketLines`, even though `dry_run` wrapping is limited to machinery, labor, markets and finance domains ([[lat.md/tool-domains#Dry run]]), not logistics.

## How to fix

1. Pass the engine-reported grade haircut into the ticket as described in stage 4, so `ticketLines` fully explains `netCents`.
2. Preserve `harvestReport` through `applyHaulWorkOrder` (`crop-haul.ts:62-76`) so the cracked-grain line can be non-zero.
3. Add a `preview_settlement_ticket` read-only tool (or wrap `settle_elevator` in `withDryRun`) that calls the same ticket builder against cloned state, and retire `elevatorSettlementCents` or make it delegate to `buildSettlementTicket(...).netCents`.

## Evidence

Source-verified: `engine/elevator.ts:683-759,246-256`; `tools/registry/logistics.ts:639-642,690-711,764-800,833-845,899-934,1007-1010`; `engine/markets.ts:376-493`; `engine/crop-haul.ts:62-76`; `lat.md/tool-domains#Dry run` (`DRY_RUN_DOMAINS` in `src/farmbench/tools/registry.ts`). No tool-level probe was available for this stage (F-11).
