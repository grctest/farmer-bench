# 50 findings-and-fixes (severity-ranked)

## WP50-01 — High — transport welfare diverges by outlet; `processor_delivery` ignores journey entirely
Evidence: `sell` honours caller transport (`registry-livestock.ts:2727-2774`), `auction` honours it (`depth.ts:329-410`), `send_to_processing` hardcodes standard/4h ignores caller (`markets.ts:1441-1502`), `processor_delivery` never calls `transportWelfare/processorTransportSettlement` (`depth.ts:642-700`).
Fix: in `registry-livestock-depth.ts#manageLivestockDepth` processor_delivery branch, route through `engine/livestock-processing.ts#processorTransportSettlement` (honour `transportCondition/transportHours` like sell, or state-derived default standard/4 with ignoredArgs echo) and apply its mortality/effectiveHead + violation record before head removal; mirror the same fields in `markets.ts` send_to_processing instead of hardcoding (`condition:'standard',hours:4` at `:1498-1499`).
Regression positive: poor/12h via processor_delivery → DELIVERY_REJECTED or discounted payout + welfare violation recorded, equal to sell path. Negative: careful/2h → payout ≥ standard path on every outlet.

## WP50-02 — High — welfare premium multiplier absent on live `sell` and `auction`
Evidence: live sell price = procedure×transport only (`registry-livestock.ts:2645-2648,2772`); auction = book×grade×transport (`depth.ts:393-410`, `auctionSale processing.ts:747-754`). Premium exists only on sell_product (`sales.ts:962-963`), send_to_processing (`processing.ts:1138`), processor_delivery acceptance (`:1014`).
Fix: multiply both live outlets by `welfarePremiumMultiplier(herdWelfare(state,herd).score)` once (in `registry-livestock.ts` sell pricing and `registry-livestock-depth.ts` auction base), publishing `welfareMultiplier` in response like `markets.ts:1657`.
Regression positive: score 100 herd → live sell net/head > score 65 herd by the published premium share, transport held equal. Negative: score 40 → discount applies (0.9–1.0 curve), not neutral 1.0.

## WP50-03 — Medium — `farmMeetsWelfareStandard` reported, not gating, at settlement
Evidence: processor_delivery computes it (`depth.ts:568`) but gates only herd<50 (`:569-582`); certification gates on it (`certifications.ts:395`).
Fix: either document as herd-level premium (rename response field) or gate premium (not sale) on farm standard in `sellLivestockProduct`/`processorDeliveryAcceptance` callers: multiplier = farmMeets ? welfarePremium : min(multiplier,1).
Regression positive: one herd <50, other ≥65 → premium leg =1.0 (no +8%) until farm compliant. Negative: all herds ≥50 → unchanged premium.

## WP50-04 — Low — failed cold-chain vaccination still credits care ledger; repeat shear pays without wool
Evidence: care recorded before efficacy known (`animal-care.ts:528,545-572`); shear wool guarded by year (`:577-580`) but task cost/record not.
Fix: in `animal-care.ts` husbandry_task handler, when `!vaccineColdChain.effective` append a failed-efficacy flag excluding the record from `careStatus` credit (or refund spec cost); reject second same-year shear with `ALREADY_SHEARED` before `payCost`.
Regression positive: seeded failing roll → careStatus lastVaccinateDays unchanged, cost refunded/flagged. Negative: second shear same year → rejection, no charge, no duplicate wool lot.

## WP50-05 — Low — no premium-vs-care aggregate read; vacuous farm welfare on empty herd list
Evidence: `farmWelfare` empty → 100 (`livestock-welfare.ts:254-262`); no aggregate tool found.
Fix: return `averageScore:null, belowStandardCount:0` (or keep 100 but publish `herdCount:0`) in `farmWelfare`; optionally add premium/care totals to `get_welfare_report` from ledger accounts.
Regression positive: empty state report shows herdCount 0 / null average. Negative: one herd <50 → belowStandardCount 1 as today.

## Resolved / historical (not findings)
- WP-01: care feed inventory-backed + ledger + tick claim live (`animal-care.ts:456-540`).
- WP-03: no `PROCESSOR_WELFARE_MINIMUM` in source; `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` (`livestock-processing.ts:481`) — prompt note stale.
- `livestockSaleGate` parity, `settledLotPriceCents` state-derived pricing: live at outlets read.
