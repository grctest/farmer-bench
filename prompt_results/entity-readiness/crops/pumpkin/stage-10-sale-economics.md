# Stage 10 - Sale economics by quality grade

**Verdict: Partially functional.** Every outlet prices from the same settled quote and caller prices are ignored, but the contract-status readout tells the agent a 0.8x sale is available for a crop the sale path strictly refuses without a buyer (PUM-07). The specialty oil-style quality gate issue from the other audits is not repeated here because the fresh-pumpkin programme's gates are cool-holding/grade documents, which the identity gate set does cover partially; the grade/holding gates that are not enforced are noted in stage 11.

## Claim under test

Base price 4 c/lb, contract estimate ~$600/ac, specialty and direct outlets rather than a grain elevator. `GRADE_DISCOUNTS`, `settledLotPriceCents` and `buildSettlementTicket` must apply at every outlet; a bruised/immature lot must earn less; caller price must be ignored; a lower grade or over-held lot must be docked; and the contract-gate prerequisite must be enforced before settlement with `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8` and `CONTRACT_GATED_CROPS`.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Base 4 c/lb | Present | `pumpkin.json` `base_price {4, lb}`; `MARKET_PRICE_UNITS` has no pumpkin override, so `marketPriceUnit` falls back to `bu` while the price and lots are pounds (PUM-13) | source-verified |
| One quote authority | Live | `settledLotPriceCents` at spot, direct, specialty, elevator, limit | source-verified |
| Caller price ignored | Live | `sell_spot` rejects price args; `settle_elevator` echoes; specialty ignores `priceCentsPerUnit`; `sellSpotLot` canonical quote unless state-derived | source-verified |
| Grade affects cash | Live | `GRADE_DISCOUNTS`: `C` 0.28, `B` 0.1, `immature` 0.2, `chilled` 0.25, `rotted` via grade table, `sample` 0.15 | source-verified |
| Bruised / immature lot earns less | Live | Harvest stamps the grade; `qualityAdjustedPriceCents` applies it | source-verified |
| Over-holding docked | Live | Produce holding loss reduces `valueCents` and grade at Night (stage 11) | source-verified |
| Contract gate enforced | Live | `CONTRACT_SALE_STRICT_CROPS` includes pumpkin; `settledLotPriceCents` calls `contractSaleMode('pumpkin', hasSignedBuyer)` = `no_contract` when unsigned -> `noContractRefusal` -> zero payable | source-verified |
| `contractSettlementMode` agrees | **No** | It returns `spot_fallback` for pumpkin without a contract, while `contractSaleMode` returns `no_contract`; `get_field_status.contractSettlement.note` therefore says the 0.8x fallback works and it is "not a hard gate" (PUM-07) | source-verified |
| Fresh-pumpkin programme | Present | `SPECIALTY_PROGRAMME_TERMS.fresh_pumpkin` (1 c/lb premium, cool-holding/hand-harvest/grade documents) | source-verified |
| Direct channels | Present | `direct_csa` and `food_hub` accept `pumpkin`; `channelSaleUnit` resolves the produce unit | source-verified |

## Finding

**PUM-07 (Medium) - contract-status readout contradicts the strict sale gate.** `timing-curves.ts#contractSettlementMode` always returns `contract` or `spot_fallback` (never `no_contract`), so `get_field_status.contractSettlement` reports `mode: spot_fallback`, `fallbackFactor: 0.8` and "harvest and sale still work at the 0.8x spot/feed fallback, not a hard gate" for an unsigned pumpkin contract. But `markets-tool-sell-spot`/`market-sale-paths.ts#settledLotPriceCents` uses `contractSaleMode`, which returns `no_contract` for pumpkin (strict crop) and refuses the sale with `noContractRefusal`. An agent that trusts the observation will harvest expecting a saleable 0.8x lot and then be unable to sell it.

## Trace

- Spot/direct: `sell_spot`/`sell_direct` -> `sellSpotLot`/channel handler -> `settledLotPriceCents` (contract refusal) -> ledger.
- Specialty: `sell_specialty` -> identity gates -> settlement.
- Harvest contract factor: `crop-completion-harvest.ts` `contractFactor` = 0.8 without a contract (value haircut) while the sale remains refused.
- Persisted: inventory lot value/grade, ledger, contracts.
