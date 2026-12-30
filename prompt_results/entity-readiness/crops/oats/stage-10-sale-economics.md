# Stage 10 — Sale economics by quality grade

## Scope checked

400¢/bu spot reference; channels `spot_elevator`, co-op contract, `direct_csa`,
`food_hub`; feed vs food grade; `specialtyCropEconomicsBand`; `settledLotPriceCents`;
`buildSettlementTicket`; contract settlement; freight/shrink/moisture dockage/liens;
buyer standing; no caller price; `sell_spot scheduleHaul` vs `sell_product` redirect;
lower grade earns less; straw sale idempotency.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Spot price | `sell_spot` | markets | engine market price 400¢/bu; `settledLotPriceCents` ignores caller price | lot consumed, cash posted | ledger `crop_sales` | `engine/market-sale-paths.ts#settledLotPriceCents`, `markets-tool-sell-spot.ts` | source-verified | Pass |
| Channels list | `sell_direct` / markets | catalog | oats in `spot_elevator` + `food_hub` only | — | redirect | `catalog/data/markets/markets.json` | source-verified | **Defect F-04** (missing `coop_contract`/`direct_csa`) |
| Grade schedule | settlement | — | `GRADE_DISCOUNTS`: US No. 1 0, US No. 2 0.02, feed 0.12, sample 0.15; `effectiveGradeForLot` | lot grade | quote/settlement | `engine/grade-discounts.ts`, `drying.ts#effectiveGradeForLot` | source-verified | Pass |
| Food vs feed oats | `file_specialty_document` / contract settlement | `food_grade_oats` | +75¢/bu premium if documents; `specialtyIdentityGates` does not check moisture/TW | contract docs | settlement | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `specialtyIdentityGates` | source-verified | **Defect F-02** |
| Contract fallback | harvest / settlement | — | `contractSettlementMode('oats', hasBuyer)` → 0.8× `CONTRACT_FALLBACK_FACTOR` when unsigned | settlement mode on lot | notice | `engine/timing-curves.ts#contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR` | source-verified | Pass |
| Moisture/severe gate | every outlet | — | `assertLotSaleable` shared 16% oats gate; `ELEVATOR_REJECTED` + `manage_storage` | — | refusal | `engine/elevator.ts#assertLotSaleable` | source-verified | Pass |
| Buyer standing | settlement | — | `reputationPriceMultiplier(counterpartyScore)`; buyer standing block | buyer reputation | quote | `engine/reputation.ts`, `settledLotPriceCents` | source-verified | Pass |
| Freight/liens | sale paths | — | haul/settlement and `lienSaleGuard` | cash, lien release | ledger | `engine/lender.ts#lienSaleGuard` | source-verified | Pass |
| `sell_product` redirect | `sell_product` | — | `cropSaleRedirectFor` routes crop lots to `sell_spot`/`sell_direct` | — | redirect payload | `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | source-verified | Pass |
| Straw double-count guard | — | — | `incomePostedStamp` check in `settledLotPriceCents`; no `straw-bedding` outlet | lot stamp | — | `market-sale-paths.ts:812`, `strawIncomeOnceKey` | source-verified | Partial — no outlet (F-06) |

## End-to-end trace

1. **Exposed** — `sell_spot`, `sell_direct`, `sign_marketing_contract` and
   `file_specialty_document` are registered.
2. **Reachable** — an oats lot with `unit='bu'` can be sold at spot; `food_hub` requires
   `local_csa` certification; the food-grade contract requires signed contract + docs.
3. **Executed** — settlement consumes the lot, posts the ledger entry and applies grade,
   moisture, standing and contract-factor logic from state.
4. **Effective** — a lower grade or wetter lot earns less (grade table, severe gate,
   effective grade); a caller price is ignored; spot scheduleHaul and `sell_product`
   redirects agree.
5. **Observable** — quotes expose lot price, grade, refusal, disposal and enabling tool.
6. **Settled/durable** — cash/receivables post once; settlement persists on the lot.
7. **Repeatable** — a second season's lot settles through the same paths.

## Assessment

The settlement engine is state-authoritative and ignores caller pricing. Two gaps:
two named outlets are missing for oats (F-04) and the food-grade premium is not gated
on the lot's actual moisture/test weight (F-02). `specialtyCropEconomicsBand` is a
read-only reference band, not a cash authority.
