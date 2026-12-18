# Stage 9 - When to sell or cull, and price by grade

**Verdict: pass at source for cull classification and shared gating; calf hauling welfare is unproven.** No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Cull classifier | state-derived for dairy | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` dairy branch: cull on SCC x1000 ≥ 350k, mastitis ≥3, lactating yield <15 kg/day, open >120 days, age ≥2,190 days, condition ≤2 or health <70; returns `dairy_cow` vs `prime` with a reason. It converts SCC from thousands before comparing the calibrated threshold and only prices yield during active lactation. | source-verified | met |
| Sale gate on every outlet | one authority | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` is called by live product/cull/auction/processor paths; codes cover standstill, control zone, quarantine, withdrawal, deadstock, certificate, immature batch and clinical sickness (`LIVESTOCK_SALE_GATE_CODES`). | source-verified | met |
| Block reasons applied to milk too | yes | `registry-livestock-sales.ts#livestockProductGateBlock` checks `milkHoldStatus` then the same `livestockSaleGate` before any cash/inventory movement. | source-verified | met |
| Distinct prices | milk vs beef-calf vs cull-cow | milk 42¢/lb (`livestock.json`), beef-calf 150,000¢/head, cull-cow 140,000¢/head; `CULL_PRODUCT_BY_SPECIES.dairy_cow = 'cull-cow'`; `FOOD_SAFETY_PRODUCT...` maps milk→dairy_cow and cull-cow→dairy_cow/beef_cow_calf. | source-verified | met |
| No buyer overrides grade/components/price | yes | Caller price keys are echoed as ignored (`PRODUCT_PRICE_ARGS`, `ignoredCallerArgs`); the milk multiplier comes from the lot's persisted values; cull/auction bid/reserve/commission/shrink are engine-owned (`AUCTION_RESERVE_FRACTION 0.85`, `AUCTION_SHRINK_PCT 2.5`). | source-verified | met |
| Transport welfare on cull | yes | `src/farmbench/engine/livestock-processing.ts#transportWelfare` is applied to cull/processing settlement (line 1127), animal-care cull (line 1047) and livestock-depth haul paths. | source-verified | met |
| Transport welfare on calf hauling | yes | No `transportWelfare` call exists on the `beef-calf` product sale path (`registry-livestock-sales.ts`); the calf lot is sold as a product without a haul welfare stage. | source-verified | **missed** (Low) |
| Too early/too late priced | yes | Cull classifier monthsLate; `processorDeliveryAcceptance` enforces welfare ≥ `WELFARE_MINIMUM_STANDARD 50` for processors while live/cull outlets can settle below with a discount (`welfarePremiumMultiplier`); `procedureSaleMultiplier` prices procedure history. | source-verified | met |

## Trace

- Tools: `manage_livestock action=sell`, `cull_livestock`, `sell_product`, `send_to_processing`, `manage_processor_queue`, `get_livestock_status`.
- Handler: `registry-livestock.ts#sellLivestock`, `registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/registry/animal-care.ts#animalCareEntries`, `registry-livestock-depth.ts#manageLivestockDepth`.
- Engine: `livestock-sale-gate.ts#livestockSaleGate`, `livestock-cohorts.ts#cullClassForHerd`, `livestock-processing.ts#processorDeliveryAcceptance`, `#cullSettlementCents`, `#processorDailyCapacity`, `livestock-welfare.ts#transportWelfare`, `#welfarePremiumMultiplier`.
- Night: processor pickup settlement (`market-system.ts#settleDueProcessing`).
- Persisted: herd head/value, movement records, cull product lots.
- Observation: cull readiness, welfare score, gate reason/enabling tool.
- Ledger/NAV: cull and product proceeds, book-value removal via `removeHeadAndValue` (`valueRemoved + remaining == startingValue`), processor slot ledger.
- Invariants: no negative head; movement cap; product provenance prevents removing head twice.

## Notes / limits

- `animal-care.ts` and `markets.ts` both read the same cull classifier, so the readout and settlement agree.
- Calf transport welfare is the one missing leg; the cull path has it.
