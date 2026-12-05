# Findings and fixes — elevator-matrix farmer

Seed/ruleset/horizon: not re-probed / single / 365d. Prior IDs historical leads re-derived.

## V30-01 (historical) — FIXED
Reputation-priced settlement live: settle_elevator getBuyerStanding (logistics.ts:1510) + settledLotPriceCents counterpartyScore/deliveryMiss (:1738-39) + applyReputationTermsToSettlement (:1742); sell_spot/sell_direct/specialty share settledLotPriceCents+getBuyerStanding (grep-verified). No fix needed; regression guard: sale after delivery miss → price < neutral-standing price, caller score arg ignored.

## V30-02 (Low, historical) — FIXED
get_elevator_matrix registered (logistics.ts:797) exposing rankHaulDestinations. Residual edges in V30-03.

## V30-04 (Medium) Freight charged + booking consumed before haul executes
Evidence: haul_load consumes booking (logistics.ts:1109-1131), posts freight (:1192-1208) even when activationCode=PENDING_RESOURCES (no machine, :1147-48) or QUEUED; traced activation/cancel paths contain no freight refund.
Fix: defer freight posting until activation OK/active (move postLedgerEntry after activation success branch; if QUEUED/proposed keep booking reserved but uncharged), or refund on cancel_work_order for haul_grain orders (reverse marketing/cash leg keyed by order id). Positive: haul with no capable machine → proposed order, booking reserved, cash unchanged, enablingTool activate_work_order. Negative: bound+active haul → freight posted once; cancel before completion → refund once (re-cancel no-op).

## V30-05 (Medium) Partial settle replay key blocks second tranche same day/lot/order
Evidence: ticketId = SETTLE-{workOrder}-{year}-{day}-{lotId} (elevator.ts:1271), settle_elevator ALREADY_SETTLED on ticketId match (logistics.ts:1411-27) regardless of quantityBu partial (:1561-64).
Fix: include tranche sequence/quantity in persisted settlement identity: add per-lot settlement counter from state.elevator.settlements count for lot+workOrder, or include paidQuantityBu bucket; keep idempotency for exact retry (same ticketId supplied). Positive: settle 40% then 60% same lot/day → two postings, inventory zero. Negative: exact retry of first call → ALREADY_SETTLED, cash unchanged.

## V30-03 (Medium) get_elevator_matrix unit + empty-rank misleading preview
Evidence: quantityBu=lot.quantity no unit check (logistics.ts:818-820); empty ranked → destinationRealizedPriceCents premium/basis 0 (elevator.ts:1324-35) and ticket built at quote (:864-904) with dest null.
Fix: if lotId given and lot.unit!=='bu' return NON_BUSHEL_LOT with redirect sell_spot/sell_direct (reuse market-sale-redirect.ts#cropSaleRedirectFor); if ranked empty return code NO_RECEIVING_CAPACITY with destinations[]+remaining capacities (receivingDestinationCapacities) and no settlementCents. Positive: kg lot → NON_BUSHEL_LOT. Negative: bu lot qty>cap → NO_RECEIVING_CAPACITY, no ticket.

## V30-06 (Low) rankHaulDestinations overrides param is caller-capable helper surface
Evidence: overrides?: basis/premium/moistureDiscount (logistics.ts:446-463) merged last — internal callers pass none (grep: matrix/haul/settle calls pass 5 args), but exported helper would let a future caller forge terms. Fix: remove overrides param or document internal-only and assert no tool passes input-derived overrides. Positive: grep regression — no tool call site passes overrides. Negative: matrix with caller basisCentsPerBu=9999 → ignoredArgs, ranked basis unchanged.
