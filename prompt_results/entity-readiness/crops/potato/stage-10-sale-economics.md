# Stage 10 — Sale economics by quality grade

**Verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Catalog base price 1,200¢/cwt (`contract_estimate`); `GRADE_DISCOUNTS` has `US No. 1: 0`, `US No. 2: 0.02`, `sample: 0.15`; `settledLotPriceCents` is the single query/settlement price chain; `buildSettlementTicket` builds elevator tickets from the same settled price | `src/farmbench/catalog/data/crops/potato.json`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:14`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:645`; `src/farmbench/engine/elevator.ts#buildSettlementTicket:884` | source-verified |
| Executed | Every sale path (`sell_spot`, `sell_specialty`, market channels, logistics/elevator, force-sale) calls `settledLotPriceCents`; the lot's persisted grade/quality (not caller grade) is passed via `lotQualityPricingInputs`; caller price keys are ignored | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:632`; `src/farmbench/tools/registry/markets-specialty.ts:1395`; `src/farmbench/tools/registry/market-channels.ts:1305`; `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs:215` | source-verified |
| Effective | Price is `min(lot settled value, grade-adjusted market quote)` with refusal checks (DON, germination, bruise, severe moisture, persisted refusal, contract) and storage dock (`rootStorageSettlementDock`); a caller cannot set the price or grade | `src/farmbench/engine/market-sale-paths.ts:645-900`, `#rootStorageSettlementDock:201` | source-verified |
| Effective | US No. 2 pays 2% less and sample 15% less than US No. 1; bruise caps the grade before the price; storage rot docks the payable | `src/farmbench/engine/grade-discounts.ts:14`; `src/farmbench/engine/market-sale-paths.ts:680-700` | source-verified |
| Effective | Contract gate: harvest settlement computes `contractSettlementMode` (potato → `spot_fallback`, factor 0.8) into the lot's value; **sale settlement** calls `contractSaleMode`: potato is in `CONTRACT_SALE_STRICT_CROPS`, so without a signed open buyer contract `contractSaleMode` returns `'no_contract'` and the sale refuses with `NO_CONTRACT_CODE`. With a signed forward contract or specialty contract, the full band settles | `src/farmbench/engine/timing-curves.ts:1067,1069,1082,1102,1111`; `src/farmbench/engine/market-sale-paths.ts:111,752`; `src/farmbench/engine/crop-completion-harvest.ts:1038-1045` | source-verified |
| Observable | `get_crop_guide` states "without one this crop remains harvestable and saleable at the 0.8x spot/feed fallback (no hard gate)"; `get_market_prices`, `get_elevator_matrix`, `get_specialty_terms` publish channel/outlet terms; `potatoOutletGradeDecision` maps `processor`/`food_hub`/`direct_csa` to pay/discount/refuse | `src/farmbench/tools/registry/observability.ts:2126`; `src/farmbench/engine/crop-quality.ts#potatoOutletGradeDecision:2606`, `#POTATO_GRADE_OUTLET_ROWS:2591`; `src/farmbench/tools/registry/markets-specialty.ts:1459` | source-verified |
| Settled/durable | Cash posts once through the shared ledger; the lot is removed at sale; `buildSettlementTicket` reconciles net to the settled price | `src/farmbench/engine/ledger.ts#postLedgerEntry:150`; `src/farmbench/engine/elevator.ts#buildSettlementTicket:884` | source-verified |

## Trace notes

- The shared settlement authority is genuinely shared across outlets; no outlet re-derives potato price from a caller label.
- **Contract gate inconsistency (F-01):** for potato the harvest path and guide advertise a 0.8× spot fallback, while the sale path hard-refuses an unsigned lot (`NO_CONTRACT_CODE`). The code comment in `timing-curves.ts` ("not a hard sale gate") contradicts the strict set. This is a material agent-facing mismatch: an agent that reads the guide and harvests an unsigned lot cannot sell it.
- `ware_potato` premium is 25¢/cwt on a US No. 1 lot with cleanout log, off-type sample, cure log and grade certificate; US No. 2/sample forfeits the premium (contract terms).
- `potatoOutletGradeDecision` is applied in the specialty/outlet path, not in `sell_spot`; the shared grade-discount ladder still prices spot sample lots.

## Relevant findings

- F-01 (High): potato contract settlement gate contradicts its own guide — harvest books 0.8× `spot_fallback` while every sale refuses unsigned potato lots with `NO_CONTRACT_CODE`.
