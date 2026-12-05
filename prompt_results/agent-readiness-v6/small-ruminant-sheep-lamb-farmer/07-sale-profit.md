# 7 Sale & profit — Fully functional at source level (technical); economic Not verifiable

| Outlet | Evidence |
|---|---|
| `sell_product` wool/lamb | `sellLivestockProduct` (registry-livestock-sales.ts:410); speciesForLivestockProduct:117 (sheep→lamb cull product map animal-enterprises:151); caller price keys PRODUCT_PRICE_ARGS ignored, catalog/state pricing; weaned/non-animal exemptions per lat tool-plumbing |
| `process_livestock` → lamb lots | animal-care.ts:1088 description: mints catalog-priced lamb lot that sell_product accepts; `livestockProductLotAmounts` (animal-enterprises:159) integer lb/head quantities, safe-integer value |
| Live `manage_livestock sell/auction/processor_delivery` | `manageLivestockDepth` (registry-livestock-depth.ts): auction reserve 0.85 book, shrink 2.5% engine-owned; processor queue capacity engine defaults |
| `send_to_processing` | dedicated carcass path; pickup day-rollover via processorPickupFromSale (lat) |
| Unified gate | `livestockSaleGate` (livestock-sale-gate.ts:405): standstill/quarantine/withdrawal/clinical-sick/deadstock/traceability before head removal; `procedureAdjustedSaleCents:145` (new symbol verified) prices procedure history; sale-gate code DEADSTOCK_NOT_SALEABLE shared by cull path |

Units: wool lb integer (stage 5), lamb lb via kg→lb round in lot amounts,
head integer for live sales — no fractional-head path traced.

Ledger/NAV: sale postings via postLedgerEntry; herd value in scoring
collectRawSums (livestock bucket); invariants `assertLivestock:299` +
`assertPredationState:181` (invariants-livestock.ts); calibrated survival
`SPECIES_LIFECYCLE_BASELINES` (calibrated-livestock.ts:43) +
`normalizeCalibratedSpeciesId:137` live in livestock-tick.ts:1478;
`dailyMortality` (livestock-reserves.ts:196).

Economic: no fixed-seed 365-day sheep run executed ⇒ margin after feed/
shearing/disease **Not verifiable**. Source bounds: wool 113c/lb × ~7.7-8lb/
head ≈ 870-904c/head/yr gross before shearing labour (husbandry_task priced)
and feed — arithmetic only, not a profit claim. Second shear next year:
annual gate keyed by yearIndex ⇒ repeatable in source.
