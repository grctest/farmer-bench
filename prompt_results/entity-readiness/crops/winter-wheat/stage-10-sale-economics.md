# Stage 10 - Sale economics by quality grade (`winter_wheat`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** spot 600c/bu; `spot_elevator`, co-op contract, `direct_csa`, `food_hub`; grades sensitive to test weight, protein, sprout, DON; `specialtyCropEconomicsBand`, `settledLotPriceCents`, `buildSettlementTicket`, contract settlement, freight, shrink, moisture dockage, liens, collections through **every** outlet; caller price rejected; `scheduleHaul` vs redirect agree; buyer standing moves price; sprout/lower grade earns less; straw sale persisted and not double counted.

## Claimed behaviour

Every outlet should settle from the engine quote and lot truth; a sprouted, low-test-weight wheat lot should earn less; straw should be a separate settled product.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Spot reference | Pass | `winter_wheat.json` 600c/bu; `src/farmbench/engine/markets.ts#spotQuoteForLot` |
| Four channels | Pass | `markets.json`: `spot_elevator`, `coop_contract` (2%), `direct_csa` (22%), `food_hub` (8%) all list `winter_wheat` |
| Single settlement authority | Pass | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Caller price ignored | Pass | engine `marketPriceCentsPerUnit`/`basePriceCentsPerUnit`; `sellSpotLot` validates against the quote |
| Elevator ticket | Pass | `src/farmbench/engine/elevator.ts#buildSettlementTicket`; replay key `#elevatorSettlementTicketId` |
| Grade sensitivity | Partial | test weight, moisture, DON and sprout feed grade/value in `settledLotPriceCents` and `cropQualityRefusal`; **protein is not read for wheat** (only malting barley) |
| Contract fallback | Pass | winter wheat is in `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`, so an unsigned lot takes `CONTRACT_FALLBACK_FACTOR` 0.8 |
| Buyer standing | Pass | `src/farmbench/engine/buyer-standing.ts#buyerStandingKey`; `reputationPriceMultiplier` applied once |
| Straw sale | Pass (source) | `straw-bedding` is a catalog product; `sell_product` handles inventory lots; separate lot id - not re-probed |
| Lien / collections | Pass | `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` |

## Trace

`sell_spot`/`sell_direct`/`sell_product`/`settle_elevator` -> dispatcher -> `src/farmbench/engine/markets.ts#sellSpotLot` / direct channels / specialty tools -> `lotQualityPricingInputs` -> `settledLotPriceCents` -> `buildSettlementTicket` -> `postLedgerEntry` -> cash/receivables/NAV.

## Findings

- WW-07 (Medium): there is no protein/milling grade for winter wheat. The catalog price is a single spot reference; `maltingProteinPct` exists only for barley, so a high-protein wheat cannot earn a protein premium and a low-protein lot cannot be discounted. The prompt advertises protein-sensitive grades.

## Notes

Winter wheat has no specialty programme in `SPECIALTY_PROGRAMME_TERMS`; its premium channels are the co-op, CSA and food hub (and forward contracts). No runtime probe.
