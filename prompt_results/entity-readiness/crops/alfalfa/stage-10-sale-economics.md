# Stage 10 - Sale economics by quality grade

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The reference is 20,000¢/t (catalog: 15,000) and alfalfa is in `SPECIALTY_CROP_IDS`. `GRADE_DISCOUNTS`, `settledLotPriceCents` and `buildSettlementTicket` must be applied by every outlet; US No.2/sample must earn less than US No.1; no caller price; freight/shrink charged; `contractSettlementMode` and 0.8 fallback must handle an unsold lot without minting money.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Reference price | `catalog/data/crops/alfalfa.json` (`15000`, `t`, `spot_reference`) vs documented 20,000 | source-verified (ALF-08) |
| Grade table | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (`US No. 1: 0`, `US No. 2: 0.02`, `sample: 0.15`) | source-verified |
| Shared settlement | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Outlets call it | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `market-channels.ts`, `markets-specialty.ts`, `logistics.ts`, `lease-engine.ts`, `flower-enterprise.ts`, `animal-enterprises.ts`, `registry-livestock-sales.ts` | source-verified |
| Caller price ignored | `settledLotPriceCents`; `sellSpotLot` | source-verified |
| Contract fallback | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes `alfalfa`, `#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR` 0.8; `crop-completion-harvest.ts` | source-verified |
| Specialty programme | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`premium_alfalfa`, 800 cents), `#maltingContractClaimStatus` analogue for the hay programme gates | source-verified |
| Elevator ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket` | source-verified |

## End-to-end trace

- **Public tool/action:** `sell_spot`, `sell_direct`, specialty delivery, `sign_marketing_contract`, `settle_elevator`.
- **Schema/registration/availability:** `marketsToolEntries`, `marketChannelsToolEntries`, `specialtyMarketToolEntries`, `logisticsToolEntries`.
- **Handler:** channel price -> `settledLotPriceCents`; specialty handler -> programme gates.
- **Engine mutation:** lot consumed; cash/receivable posted.
- **Scheduler/Night caller:** `market-system` delivery windows; `settleDueCollections`.
- **Persisted state/invariants:** inventory, ledger, contracts.
- **Observation/alert:** elevator matrix, named contract deadlines.
- **Ledger/NAV settlement:** once per ticket; ticket replay guard.

## Discrepancies

- **ALF-08 (Low):** catalog price is 25% below the documented reference.
- **ALF-10 (Low):** the alfalfa premium is per-tonne in text but a per-bushel field and cap.
- No caller-controlled price was found.
