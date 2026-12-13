# Stage 10 - Sale economics by quality grade

## Verdict

**Fully functional.** Every grain outlet settles through the one lot-price authority; the 460c/bu spot, grade discounts, moisture/shrink, freight, liens and buyer terms are state-derived, and the hybrid's -4% seed premium, 96% yield factor and 55% disease trait all reach the realized outcome.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Outlets | Spot elevator, co-op contract, direct/CSA, food hub, IP delivery | `markets-tool-sell-spot.ts`, `market-channels.ts`, `markets-specialty.ts` | source-verified |
| One price authority | All outlets call `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Spot reference | 460c/bu | `corn_early.json` | source-verified |
| Grade | Canonical grade multiplier; lot quality overrides a passed label | `gradeMultiplier`, `GRADE_DISCOUNTS` | source-verified |
| Moisture/shrink/freight | Settlement ticket applies buyer moisture discount, shrink and freight | `src/farmbench/engine/elevator.ts#buildSettlementTicket` | source-verified |
| Severe gate | Inherited 22% corn gate, same code at every outlet | `assertLotSaleable` | source-verified |
| IP premium | `ip_corn` +50c/bu with 2% off-type tolerance; specialty spread has explicit `corn_early` bands | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `src/farmbench/engine/crop-quality.ts` (`corn_early` bands) | source-verified |
| Seed premium | The -4% variety premium is applied to the seed product price at ordering and paid in the ledger | `src/farmbench/tools/registry/inputs.ts`, `src/farmbench/catalog/varieties.ts#seedProductIdForVariety` | source-verified |
| Traits reach sale | Yield 0.96 enters yield potential; disease 0.55 enters pest weight; both change the lot |
| No caller price | Sale handlers accept no price; caller labels are echoed as ignored | sale tool entries | source-verified |
| Fallback | Uncontracted contract-gated crops settle at `CONTRACT_FALLBACK_FACTOR` 0.8 | `src/farmbench/engine/crop-completion-harvest.ts` | source-verified |

## Trace

Selling is the same for both corn ids: the channel picks the buyer and terms, the lot supplies grade and moisture, and one function prices it. The hybrid's identity shows up economically through the seed price (a real -4% discount), the 0.96 yield factor and the 0.55 disease resistance, not through a separate sale formula.

## Findings

None specific to this stage.
