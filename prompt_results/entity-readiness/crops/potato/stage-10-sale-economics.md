# Stage 10 - Sale economics by quality grade

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The contract estimate is 1,200¢/cwt. Potato is contract-gated and specialty, so channels are
contract/specialty rather than an open elevator. Grade discounts, the shared settlement price and the
elevator ticket must be applied by every outlet; no caller price; US No.2/sample must earn less than US
No.1; the contract gate must be enforced before settlement through `contractSettlementMode`, the 0.8
fallback and `CONTRACT_GATED_CROPS`.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Contract estimate | `catalog/data/crops/potato.json` (`1200`, unit `cwt`, basis `contract_estimate`) | source-verified |
| Shared price | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; outlets listed in the barley stage-10 matrix (spot, specialty, direct, elevator, lease, flower, livestock sales) | source-verified |
| Grade table | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (`US No. 1: 0`, `US No. 2: 0.02`, `sample: 0.15`, `rotted: 0.4`, `immature: 0.2`, `chilled: 0.25`) | source-verified |
| Contract gate before settlement | `market-sale-paths.ts#settledLotPriceCents` (`contractSaleMode` -> `no_contract` refusal for strict crops); `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS`, `#CONTRACT_DISCOUNTED_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` | source-verified |
| Harvest fallback | `src/farmbench/engine/crop-completion-harvest.ts` (`contractFactor` 0.8 when unsigned) | source-verified |
| Caller price cannot override | `settledLotPriceCents`; `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified |
| Elevator ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket` (grain/bu path; root lots redirect to spot/direct) | source-verified |
| Outlet grade matrix | `crop-quality.ts#POTATO_GRADE_OUTLET_ROWS`, `#potatoOutletGradeDecision`; `markets-specialty.ts` advisory only | source-verified (POT-03) |
| Co-op delivery | `src/farmbench/tools/registry/community.ts#deliver_to_coop` bushel-only | source-verified (POT-05) |

## End-to-end trace

- **Public tool/action:** `sell_spot`, `sell_direct`, specialty delivery, `sign_marketing_contract`, `deliver_to_coop`.
- **Schema/registration/availability:** `marketsToolEntries`, `marketChannelsToolEntries`, `specialtyMarketToolEntries`, `communityToolEntries`.
- **Handler:** spot -> `sellSpotLot`; direct -> channel price -> `settledLotPriceCents`; specialty -> `postSpecialtySettlement`.
- **Engine mutation:** lot consumed; cash/receivable posted.
- **Scheduler/Night caller:** `market-system` delivery windows.
- **Persisted state/invariants:** inventory, ledger, contracts.
- **Observation/alert:** elevator matrix, contract deadlines, grade advisory.
- **Ledger/NAV settlement:** one posting per ticket.

## Discrepancies

- **POT-03 (Medium):** the processor refusal for sample lots is disclosed but not enforced.
- **POT-05 (Medium):** co-op delivery refuses root lots.
- **POT-10 (Low):** the harvest 0.8 fallback has no cash outlet for a strict-contract crop.
- No caller-controlled price was found.
