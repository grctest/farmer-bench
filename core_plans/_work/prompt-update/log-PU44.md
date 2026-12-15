# Prompt update log - PU44

- prompts/sales-prompts/26-traceability-chain-audit-farmer.md | changed | `residueTestOutcome` lives in `src/farmbench/engine/food-safety.ts`, not `tools/livestock/registry-livestock-sales.ts`; noted the honey/neighbour gate as the known chain-audit reader.
- prompts/sales-prompts/27-buyer-reputation-farmer.md | changed | Blacklist checks point at `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`; `buyerChannelGate` is the honey band, not the general blacklist.
- prompts/sales-prompts/28-nav-forced-liquidation-farmer.md | verified | All `lat.md` and `src/farmbench/engine` paths and symbols resolve; NAV/haircut claims still match the tree.
- prompts/sales-prompts/29-spot-sale-anti-mint-farmer.md | changed | `sell_spot` is registered in `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, not `tools/registry/markets.ts`.
- prompts/sales-prompts/30-elevator-settlement-ticket-farmer.md | verified | Elevator ticket helpers (`buildSettlementTicket`, `elevatorSettlementCents`, `inspectionDefectReveal`) and `settle_elevator` all resolve.
- prompts/sales-prompts/31-haul-booking-queue-farmer.md | verified | `ELEVATOR_DAILY_BU_CAP` is still 5000 and the haul/booking/queue symbols all resolve.
- prompts/sales-prompts/32-delivery-enforcement-farmer.md | changed | `sell_spot` (and its DELIVERY_REQUIRED/DEFERRED branches) referenced `markets.ts`; corrected to `markets-tool-sell-spot.ts`.
- prompts/sales-prompts/33-elevator-buyer-ranking-farmer.md | verified | Buyer-alternative, queue, ranking and competitor symbols all resolve.
- prompts/sales-prompts/34-forward-hta-min-price-farmer.md | verified | Contract variant helpers and fee constants all resolve in `marketing-contracts.ts`.
- prompts/sales-prompts/35-contract-default-appeal-farmer.md | verified | Default haircut is still 50%, delay 30 days; collection/appeal symbols resolve.
- prompts/sales-prompts/36-roll-cancel-force-majeure-farmer.md | verified | Roll/cancel/force-majeure helpers, fee bands and registry tools all resolve.
- prompts/sales-prompts/37-coop-patronage-farmer.md | verified | `PATRONAGE_CASH_PCT` is still 0.5; patronage night, capital-call and failure symbols resolve.
