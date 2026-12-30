# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, fixed seed `--seed 1`.

Run the probes from the repository root:

```sh
bun prompt_results/agent-sales-readiness-v2/40-malting-barley-settlement-farmer/probes/malting-probe.ts all
```

Case names: `orient`, `saleSlice`, `fieldReads`, `helpers`, `harvestChain`, `seedGermination`, `sellSpot`, `settle`, `callerPrice`, `missingDoc`, `missingSpec`, `noContract`, `noContractOutOfSpec`, `sampleBypass`, `elevator`, `lateSign`.

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller(s) |
|---|---|---|---|
| `src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents` | yes | yes | `markets-specialty.ts:1700`, `logistics.ts:1980` |
| `src/farmbench/engine/specialty-contracts.ts#maltingContractClaimStatus` | yes | yes | `markets-specialty.ts:1613`, `logistics.ts:1963` |
| `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` | yes | yes | `specialty-contracts.ts:495`, `crop-completion-harvest.ts:410`, `crop-quality.ts:2571` |
| `src/farmbench/engine/market-sale-paths.ts#MALTING_PREMIUM_CENTS_PER_BU` | yes | yes | `markets-specialty.ts:1687`, `logistics.ts:1982`, `quotes.ts:433` |
| `src/farmbench/engine/market-sale-paths.ts#MALTING_FEED_DISCOUNT_CENTS_PER_BU` | yes | yes | `markets-specialty.ts:1685`, `logistics.ts:1985` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `tools/registry/observe.ts:350`, `observe.ts:1079`, `:6594` |

All six anchors resolve, are exported and have live callers. `lat.md/marketing-channels.md`, `lat.md/crops.md` ("Crop quality and rotation memory") and `lat.md/catalog-domains.md` resolve.

## Probe transcripts (seed 1)

### Orientation

```
ORIENT_QUALITY_SCHEDULE {"code":"OK","maltingPremiumCentsPerBu":150,"enablingTool":"sell_spot"}
ORIENT_SPECIALTY_TERMS {"code":"OK","premiumCentsPerBu":150,"documents":["approved_seed_sku","isolation_record","cleanout_log","off_type_sample","malting_spec"],"deliveryDay":240}
ORIENT_N_GUIDANCE {"code":"VALIDATION_ERROR","data":{"tool":"get_malting_n_guidance","issues":[{"path":"","message":"must NOT have additional properties"}]}}
ORIENT_OBS_LOTS {"code":"OK","saleableCount":1,"saleableIds":["L-001"],"identityPreserved":null,"rows":[]}
SALE_SLICE {"code":"OK","saleableIds":["A-BARLEY"],"row":{"lotId":"A-BARLEY","proteinPct":11,"maltingProteinBandPct":[9,12.5],"germinationPct":96,"moisturePct":12,...},"identityPreserved":null}
FIELD_SHAPE {"fieldId":"F-001","acres":40,"zoneCount":2,"fieldCropStand":null,"soilN":95,"proteinInputs":null}
FIELD_STATUS {"code":"OK","projectedGrainProteinPct":null,"projectedGrainProteinHint":null}
N_GUIDANCE_NOARGS {"code":"OK","soilNSupplyLbAc":20,"rateBandLbAc":{"min":18,"max":176},"germinationPct":null,"enablingTool":"order_input"}
```

### Quality / claim helpers

```
HELPER_CONSTANTS {"premium":150,"feedDiscount":40}
HELPER_QUALITY {"inSpec":{"accepted":true,"grade":"malting","valueFactor":1.08},"outProtein":{"accepted":false,"grade":"feed","reason":"protein outside malting band (9-12.5%)"},"outMoisture":{...},"outGerm":{...},"donOut":{...}}
HELPER_CLAIM {"missing":{"missingSpec":true,"specsMet":null,"reason":"malting contract requires protein, moisture and germination spec"},"inSpec":{"missingSpec":false,"specsMet":true,"reason":"malting spec met"},"outProtein":{"missingSpec":false,"specsMet":false,"reason":"protein outside malting band (9-12.5%)"}}
HELPER_SETTLEMENT {"inSpec":600000,"outOfSpec":410000,"callerDiscountClamped":370000}
HARVEST_CHAIN {"label":"no_program","proteinPct":null,"grade":"feed","factor":0.7}
HARVEST_CHAIN {"label":"n_0","proteinPct":10.05,"grade":"malting","factor":1.08}
HARVEST_CHAIN {"label":"n_80_pre","proteinPct":11.81,"grade":"malting","factor":1.08}
HARVEST_CHAIN {"label":"n_110_top","proteinPct":13.92,"grade":"feed","factor":0.785}
HARVEST_CHAIN {"label":"n_200","proteinPct":14.45,"grade":"feed","factor":0.785}
```

### Contract settlement, in spec vs out of spec (1,000 bu)

```
SETTLE_IN_SPEC {"code":"OK","cashDelta":600000,"navDelta":150000,"data":{"settlementCents":450000,"grade":"malting","maltingSettlementCents":600000,"maltingSpecsMet":true,"maltingPriceCentsPerBu":600,"feedPriceCentsPerBu":410,"payableCents":600000}}
SETTLE_OUT_OF_SPEC {"code":"OK","cashDelta":356000,"navDelta":-94000,"data":{"settlementCents":396000,"grade":"feed","maltingSettlementCents":356000,"maltingSpecsMet":false,"maltingPriceCentsPerBu":546,"feedPriceCentsPerBu":356,"payableCents":356000}}
CALLER_PRICE {"code":"OK","cashDelta":600000,"data":{"ignoredArgs":["priceCentsPerUnit","malting","proteinPct","moisturePct","germinationPct","feedPriceCentsPerBu","maltingPriceCentsPerBu","discountCents"],"payableCents":600000}}
MISSING_DOC {"code":"MISSING_DOCUMENT","data":{"missing":["approved_seed_sku","isolation_record","cleanout_log","off_type_sample","malting_spec"],"enablingTool":"file_specialty_document"}}
MISSING_SPEC {"code":"MALTING_SPEC_REQUIRED","data":{"settlementCents":0,"enablingTool":"get_specialty_terms"}}
```

### Bypass paths (no contract, no spec)

```
SAMPLE_BYPASS (record_isolation -> sample_lot -> settle_specialty_contract, feed 14% protein, 92% germ):
BYPASS_SAMPLE {"code":"OK","data":{"programmeId":"malting_barley","gates":{"allMet":true},"failed":[]}}
BYPASS_SETTLE {"code":"OK","cashDelta":546000,"data":{"grade":"feed","priceCentsPerUnit":396,"ipPremiumCentsPerBu":150,"ipSettlementCents":546000,"payableCents":546000}}
NO_CONTRACT_OUT_OF_SPEC {"code":"OK","cashDelta":546000,"data":{"grade":"feed","ipPremiumCentsPerBu":150}}
ELEVATOR_MALT {"code":"OK","cashDelta":600000,"maltingApplied":true,"maltingRevenueCents":600000,"price":600}
ELEVATOR_FEED {"code":"OK","cashDelta":335000,"maltingApplied":true,"maltingRevenueCents":344000,"price":344}
```

### Spot sale, seed germination, late contract

```
SELL_SPOT {"lotId":"L-SPOT-MALT","code":"OK","cashDelta":448875,"priceCentsPerUnit":450,"effectivePriceCentsPerUnit":450}
SEED_ORDER {"callerGerminationPct":null,"code":"PARTIAL_FILL","quantity":3240,"seedLotGerminationPct":92,"certified":true}
SEED_ORDER {"callerGerminationPct":99,"code":"PARTIAL_FILL","quantity":3240,"seedLotGerminationPct":99,"certified":true}
LATE_SIGN_CONTRACT {"code":"OK","contractId":"SPEC-0-250-malting_barley-1","signedDay":250,"deliveryDay":240,"deliveryYearIndex":1,"clock":{"yearIndex":0,"day":250}}
LATE_SIGN_SETTLE {"code":"OK","payableCents":600000,"data":{"maltingSpecsMet":true}}
```

## Lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md` | yes |
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/catalog-domains.md` | yes |

## Limitations

- A full 365-day dispatcher season was not run (~1.2–1.5 s/tick, ~30–37 minutes for 1,460 ticks). Accounting was verified on seed-1 staged states at day 1 and day 250.
- Staged probe lots carry a persisted `specialtyIdentity`/seed chain so the identity gates can pass without a full season; the gate logic itself is the live `specialtyIdentityGates`/`deriveIdentityRecord` path.
- No source, test, catalog, config or `lat.md/` file was modified. Only the report files under this directory were written.
