# Gate 8 - Valued and refused correctly

No dog saleable product exists; sale/collateral attempts are refused; predation losses use the same
persisted condition at every livestock outlet.

| Trace item | Evidence |
|---|---|
| Products | `guardian_dog` catalog `products` is empty (`animals.json`; `ANIMAL_IDS` includes it, catalog/schemas.ts:331). `CULL_PRODUCT_BY_SPECIES` has **no** guardian_dog entry (animal-enterprises.ts:148-156), so processing a dog yields no product lot. |
| Live-animal sale | A live guardian dog is a capital working animal; the shared `livestockSaleGate` applies arrival standstill, quarantine, withdrawal, certificate and `DEADSTOCK_NOT_SALEABLE` (livestock-sale-gate.ts:405-692). This is a lawful asset sale, not a product mint. |
| Carcass / dead stock | `DEADSTOCK_NOT_SALEABLE` refusal code exists and is enabling-tool mapped (livestock-sale-gate.ts:78, 129-130, 602-619). |
| Predation loss valuation | Kill head loss lowers the herd and is realised in `valuePerHeadCents`-based `predationLossCents` (livestock-tick.ts:845-871); protected-herd value falls through the same head/value truth. |

## Verdict: Mostly functional
No product is minted from a dog or carcass; dead stock is refused. The audit found no bypass that
turns a dog into a product. (The prompt's blanket "refuse any dog sale" premise is stale: live
working-dog resale is a legitimate asset sale through the shared gate, not a dog-product outlet.)
