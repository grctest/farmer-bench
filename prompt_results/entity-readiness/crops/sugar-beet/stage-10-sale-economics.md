# Stage 10 - Sale economics by quality grade

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The cooperative contract is 4,800¢/t and the crop is contract-gated/co-op-only. Grade discounts, the shared
settlement price and the elevator ticket must be applied by every outlet; the 0.75-1.2 value factor must
really move cash; no caller price; freight/tare/shrink charged; US No.2/sample must earn less than US No.1;
and `contractSettlementMode` with the 0.8 fallback must handle a lot with no signed co-op buyer without
minting money.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Cooperative contract price | `catalog/data/crops/sugar_beet.json` (`4800`, `t`, `cooperative_contract`) | source-verified |
| Co-op buyer channel | `src/farmbench/catalog/data/markets/*.json` (`coop_contract`, channel_type coop); `src/farmbench/engine/coop.ts#COOP_DELIVERY_BUYER_ID`; `src/farmbench/engine/crop-haul.ts` distance 28 | source-verified |
| Shared settlement | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Grade table | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (`US No. 1: 0`, `US No. 2: 0.02`, `sample: 0.15`) | source-verified |
| Value factor is capped | `market-sale-paths.ts#settledLotPriceCents` (`Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`) | source-verified (SGB-01) |
| Contract gate | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` | source-verified |
| Caller price ignored | `settledLotPriceCents`; `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified |
| Elevator ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket` (root lots redirect to spot/direct) | source-verified |
| Co-op delivery tool | `src/farmbench/tools/registry/community.ts#deliver_to_coop` bushel-only | source-verified (SGB-03) |

## End-to-end trace

- **Public tool/action:** `sell_spot`, `sell_direct` (coop_contract), specialty/governance channels, `deliver_to_coop`, `sign_marketing_contract`.
- **Schema/registration/availability:** `marketsToolEntries`, `marketChannelsToolEntries`, `communityToolEntries`.
- **Handler:** channel price -> `settledLotPriceCents` -> ledger.
- **Engine mutation:** lot consumed; cash receivable posted.
- **Scheduler/Night caller:** `market-system` deliveries.
- **Persisted state/invariants:** inventory, ledger, contracts.
- **Observation/alert:** elevator matrix, buyer standing, contract deadlines.
- **Ledger/NAV settlement:** once per ticket.

## Discrepancies

- **SGB-01 (High):** high-sugar upside never reaches cash.
- **SGB-03 (Medium):** the named co-op delivery tool refuses tonne lots.
- No caller-controlled price was found.
