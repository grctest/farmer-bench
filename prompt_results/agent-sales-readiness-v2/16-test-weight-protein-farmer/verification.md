# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with fixed seed `1`.
All probes ran against the current tree with `bun`; scripts live in [probes/](probes/). No source, test, catalog, config or `lat.md/` was modified.

## Evidence classes

- `source-verified` — file/symbol existence and live-caller trace.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher/engine/helper probes with recorded output.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Live caller chain |
|---|---|---|---|---|
| `src/farmbench/engine/harvest.ts#harvestGrade` | yes | yes | yes | `harvestGradeForCrop` ([crop-quality.ts:2918](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2918)) → whole-field [crop-completion-harvest.ts:1533](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:1533) and zoned [crop-zones.ts:1455](/workspace/farmer-bench/src/farmbench/engine/crop-zones.ts:1455) |
| `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` | yes | yes | yes | `maltingBarleyHarvestSettlement` ([crop-completion-harvest.ts:410](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:410)), zone path ([crop-zone-commit.ts:700](/workspace/farmer-bench/src/farmbench/engine/crop-zone-commit.ts:700)), `cropQualityRefusal` ([crop-quality.ts:2571](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2571)), `maltingContractClaimStatus` ([specialty-contracts.ts:495](/workspace/farmer-bench/src/farmbench/engine/specialty-contracts.ts:495)) |
| `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen` | yes | yes | yes | `applyFertilizerWorkOrder` ([crop-operations.ts:655](/workspace/farmer-bench/src/farmbench/engine/crop-operations.ts:655)), `maltingBarleyHarvestSettlement` ([crop-completion-harvest.ts:400](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:400)), `get_field_status` ([observability.ts:787](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:787)), `get_malting_n_guidance` ([observability.ts:2318](/workspace/farmer-bench/src/farmbench/tools/registry/observability.ts:2318)) |
| `src/farmbench/engine/yield.ts#yieldPotential` | yes | yes | yes | `crop-completion-harvest.ts` via `biologicalYield`; not quality-calibrated by design |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `get_observation`; calls `buildSalesObservationSlices` |
| `src/farmbench/tools/registry/quotes.ts#get_quality_schedule` | yes | n/a | tool | dispatcher markets domain, phase `*` |
| `src/farmbench/tools/registry/logistics.ts#settle_elevator` | yes | n/a | tool | dispatcher logistics domain; malting premium at 1980 |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | yes | n/a | tool | dispatcher markets domain, phase `E` |
| `src/farmbench/engine/crop-zone-commit.ts:691` `zoneProteinInputs` | yes | n/a | n/a | zoned harvest only; ignores `field.proteinInputs` |
| `src/farmbench/tools/registry/observability.ts:2292` `get_malting_n_guidance` | yes | n/a | tool | **no inputSchema** → dispatcher rejects all args |

## `lat.md` references used

- `lat.md/crops.md#Crop quality and rotation memory`
- `lat.md/crops.md#Crops and soil#Yield and harvest`
- `lat.md/crops.md#Crops and soil#Engine-authoritative settlement`
- `lat.md/enterprise-economics.md#Chains and sale paths`
- `lat.md/nutrient-herd-detail.md#Uptake shapes` and `#Recommendations`
- `lat.md/crop-operations.md#Nutrient uptake and settlement`
- `lat.md/events-markets.md#Markets and prices`
- `lat.md/tool-catalog.md` (markets/logistics)
- `lat.md/tools.md#Tool contracts and perception`

## Runtime probe transcripts (fixed seed `1`)

### 1. `probes/probe-quality-chain.ts`

Pure-helper output:

```
HARVEST_GRADE {"light":"light test weight","no2":"US No. 2","no1":"US No. 1","highMoisture":"high moisture"}
BARLEY_TEST_WEIGHT_BAND {"quality095":{"testWeightLbPerBu":51.7,"minTestWeightLbPerBu":46,"topGradeFloorLbPerBu":48},"quality015":{"testWeightLbPerBu":46.9,"minTestWeightLbPerBu":46,"topGradeFloorLbPerBu":48},"realizedHigh":51.7,"realizedLow":46.9,"gradeHigh":"US No. 1","gradeLow":"US No. 2"}
BARLEY_PROTEIN {"lowN":9.06,"midN":10.38,"highN":12.58,"topDress":12.49}
MALTING_BARLEY_QUALITY {"inBand":{"accepted":true,"grade":"malting","valueFactor":1.08},"outOfBand":{"accepted":false,"grade":"feed","valueFactor":0.785,"reason":"protein outside malting band (9-12.5%)"}}
SETTLED_LOT_PRICE {"malting":{"priceCentsPerUnit":500,...},"feed":{"priceCentsPerUnit":440,...},"gap":60}
```

Dispatcher orientation and sale:

```
ORIENTATION {"code":"OK", "fieldCount":1, "fields":[{"id":"F-001","acres":40,"soilClass":"B","cropStand":null}], "clock":{"yearIndex":0,"day":1,"phase":"morning","ticks":0}}
QUALITY_SCHEDULE {"code":"OK","testWeight":{"testWeightLbPerBu":50.2,"minTestWeightLbPerBu":46,"topGradeFloorLbPerBu":48},"maltingPremiumCentsPerBu":150,"gradeDiscounts":{"malting":0,"feed":0.12,...},"enablingTool":"sell_spot"}
SPOT_QUOTES {"good":{"code":"OK","price":450,"grade":"malting"},"feed":{"code":"OK","price":396,"grade":"feed"}}
SELL_SPOT_MALTING {"code":"OK","cashDelta":448875,"data":{"effectivePriceCentsPerUnit":450,"grossRevenueCents":450000,"frictionCents":1125,...}}
SELL_SPOT_FEED {"code":"OK","cashDelta":396007,"data":{"priceCentsPerUnit":451,"effectivePriceCentsPerUnit":397,"grossRevenueCents":397000,...}}
SELL_SPOT_CALLER_PRICE {"code":"INVALID_SALE","rejectionCode":"CALLER_PRICING_IGNORED","ignoredArgs":["priceCentsPerUnit"]}
SETTLE_ELEVATOR_MALTING {"code":"OK","cashDelta":602000,"data":{"priceCentsPerUnit":602,"maltingApplied":true,"maltingRevenueCents":602000,"grade":"malting","gradeDiscountCents":0}}
SETTLE_ELEVATOR_FEED {"code":"OK","cashDelta":358000,"data":{"priceCentsPerUnit":358,"maltingApplied":true,"grade":"feed","gradeDiscountCents":54000,"maltingRevenueCents":358000}}
```

### 2. `probes/probe-default-seed-and-guidance.ts`

```
DEFAULT_SEED_ORDER {"code":"PARTIAL_FILL","germinationPct":92,"storageCondition":"climate_controlled","quantity":3240}
CALLER_GERMINATION_ORDER {"code":"PARTIAL_FILL","germinationPct":100}
MALTING_N_GUIDANCE {"code":"VALIDATION_ERROR"}
HARVEST_NO_N_PROGRAM {"factor":0.7,"grade":"feed","germinationPct":96}
MALTING_DEFAULT_GERM_92 {"accepted":false,"grade":"feed","valueFactor":0.785,"reason":"germination energy below malting standard"}
```

`get_malting_n_guidance` argument acceptance matrix:

```
{}                                  OK, soilNSupplyLbAc 20
{"fieldId":"F-001"}                 VALIDATION_ERROR (must NOT have additional properties)
{"soilNSupplyLbAc":85}              VALIDATION_ERROR
```

### 3. `probes/probe-barley-season.ts`

Fixed-seed 365-day barley season, driven through the public dispatcher tool surface (`order_input`, `plant_field`, `fertilise_field`, `harvest_field`, `sell_spot`/`settle_elevator`). Spatial grid disabled for runtime only; the engine system set is unchanged.

### Fixed-seed season transcript (condensed)

```
OPENING {"clock":{"yearIndex":0,"day":1,"phase":"morning","ticks":0},"cash":10000000,"nav":22137700,"field":{"id":"F-001","acres":40,"n":95},"hasElevator":false}
ORDER_SEED {"code":"PARTIAL_FILL","quantity":3240,"seedLot":{"germinationPct":99,...}}
ORDER_N {"code":"PARTIAL_FILL","quantity":2893}
BUY_SPREADER {"code":"OK","machineId":"M-1","equipmentId":"lime_capable_spreader","purchaseCostCents":1260000,"condition":58,"delivered":true}
UNLAY x5 {"code":"OK"}  →  CONFIGURE_PLANT {"code":"OK"}  →  PLANT {"day":84,"code":"SMOKE_RESTRICTED"}  →  PLANT {"day":85,"code":"OK","id":"WO-001","zones":[{"id":"Z-01","acres":20},{"id":"Z-02","acres":20}],"zoneResults":[{"zoneId":"Z-01","ok":true},{"zoneId":"Z-02","ok":true}]}
FERTILISE {"day":86,"code":"IMPLEMENT_INCOMPATIBLE","data":{"operation":"fertilize","machineId":"row_crop_tractor_150","attachmentId":"planter_8row",...}}
FERTILISE {"day":87,"code":"INSUFFICIENT_INVENTORY","data":{"requestedQuantityLb":3200,"reservedQuantityLb":3200,"availableQuantityLb":3215}}
CONFIGURE_FERT {"code":"MACHINE_LAID_UP"}  ...  FERTILISE repeated LIMIT_REACHED / PHASE_NOT_ALLOWED (reflection)
CONFIGURE_HARVEST {"code":"OK"}
HARVEST {"day":143,"code":"PRECONDITION_FAILED","data":{"code":"WORK_WINDOW_CLOSED","reason":"SMOKE_RESTRICTED","reasons":["smoke:61"]}}
HARVEST {"day":146,...,"reasons":["lightning","smoke:41"]} ... through day 188 no harvest (smoke 61-98)
MILESTONE day 31 cash 8,219,978 / day 61 8,050,087 / day 91 7,089,038 / day 123 6,068,483 / day 154 5,047,791 / day 185 4,032,291; NAV 16,637,287
```

Stopped at day 188 (no harvest, no barley lot minted). A full 365-day run with harvest+settlement was not reached; the precise blockers are recorded in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

### 4. `probes/probe-observation-barley.ts`

```
OBS BARLEY {
 "code": "OK",
 "salesKeys": ["saleableLots","gradeDiscountLadder","assetSales","elevator"],
 "saleableLotCount": 1,
 "ids": ["L-001"],
 "barleyRow": null,
 "buyerTerms": null
}
INVENTORY BARLEY {"code":"OK","hasBarley":true}
```

The harvested barley row is absent from `get_observation.sales.saleableLots` because the 4-row cap + 900-char budget keep only the first starter consumable (`L-001` diesel); `get_inventory` still sees the lot.

### 5. `probes/probe-default-seed-and-guidance.ts` (argument matrix)

```
get_malting_n_guidance {}                  → OK (soilNSupplyLbAc 20)
get_malting_n_guidance {fieldId: "F-001"}  → VALIDATION_ERROR (additional properties)
get_malting_n_guidance {soilNSupplyLbAc:85} → VALIDATION_ERROR
```

### 6. `probes/probe-quality-chain.ts` (sale rail gap)

```
sell_spot malting   cashDelta 448875   effectivePriceCentsPerUnit 450
sell_spot feed      cashDelta 396007   effectivePriceCentsPerUnit 397
settle_elevator malting cashDelta 602000 priceCentsPerUnit 602 maltingApplied true
settle_elevator feed    cashDelta 358000 priceCentsPerUnit 358 gradeDiscountCents 54000
```

## Blockers

- A full 365-day run costs ~2 s per engine tick (~49 min for 1,460 ticks) with the spatial grid disabled. The probe above uses direct `endPhase` phase ticks for the day loop to stay within that budget; tool actions still go through `invokeTool`.
- No live model provider was called.

## Environment / configuration

- Seed: `1`.
- Spatial: `cellM 10`, `gridEnabled false`, `zonesEnabled false` for the probe only (the farm still carries its two opening zones).
- No `src/`, test, catalog, config or `lat.md/` changes were made in the 2026-12-29 audit pass.

## Post-implementation verification (2026-12-30)

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-barley-protein-sales.test.ts` | PASS — 9 pass, 0 fail |
| `bun test tests/unit/runner/malting-n-guidance.test.ts` | PASS — 1 pass, 0 fail |
| `bun test tests/unit/engine/p0-grain-quality-integrity.test.ts` | PASS — 14 pass, 0 fail |
| `bun test tests/unit/engine/enh-wave-a-explain-pest-labels.test.ts` | PASS — 8 pass, 0 fail |
| `bun test tests/unit/engine/enh-zoned-harvest-settlement.test.ts` | 11 pass, 1 unrelated failure (`storageQuality?.storability` undefined) |
| `bun test tests/unit/engine/planting-establishment.test.ts -t "seed-lot identity"` | 3 pass, 1 unrelated failure (`seedSource` response shape) |
| `bun test tests/unit/entity-readiness/crops-sunflower.test.ts` | 32 pass, 1 unrelated spoilage failure |
| `bun test tests/unit/crop-fixes-verification.test.ts` | 11 pass, 1 unrelated pumpkin holding-clock failure |
| `bun test tests/unit/entity-readiness/crops-barley.test.ts` | 18 pass, 1 unrelated soil-temp expectation (`calibratedSpringGrain` 4 vs 3) |
| `bun run types` | could not complete in this workspace: timed out at 300s/180s, and a longer run hit a V8 heap OOM after ~17m (`FATAL ERROR: Ineffective mark-compacts near heap limit`); no type errors were reported by the tests/transpiler |
| `bunx biome check <touched files>` | no errors; pre-existing warnings remain in unrelated blocks |
| `bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-sales-fixes.ts` | PASS — fixed behaviors confirmed |
| `bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-quality-chain.ts` | changed expected behavior confirmed (light test weight, malting spot premium, paid price field) |
| `bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-default-seed-and-guidance.ts` | default seed 96, caller germination refused, guidance OK |
| `bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-observation-barley.ts` | barley row + buyer terms present in `saleableLots` |
| `probe-barley-season.ts` (30s truncated re-run) | stops at day 1: its caller `germinationPct: 99` is now correctly refused; full 365-day run intentionally not repeated |

### Fresh fixed-seed probe output (`probes/probe-sales-fixes.ts`)

```
GUIDANCE_FIELD {"code":"OK","soilNSupplyLbAc":84.8,"rateBandLbAc":{"min":0,"max":111},"nitrogenEnablingTools":["buy_machine","unlay_machine","configure_machine","fertilise_field"]}
CALLER_GERMINATION {"code":"VALIDATION_ERROR","data":{"productId":"seed-barley","field":"germinationPct","reason":"certified dealer seed quality is catalog-derived; callers cannot supply germinationPct, vigor or purity","rejectedArgs":["germinationPct"]}}
DEFAULT_SEED {"code":"PARTIAL_FILL","germinationPct":96}
LIGHT_TEST_WEIGHT {"band":{"testWeightLbPerBu":45.9,"minTestWeightLbPerBu":46,"topGradeFloorLbPerBu":48},"grade":"light test weight"}
SOIL_N_FALLBACK {"factor":1.061,"grade":"malting","proteinPct":10.05,"germinationPct":96}
SELL_SPOT_L-PROBE-MALT-11 {"code":"OK","cashDelta":598500,"marketQuoteCentsPerUnit":450,"priceCentsPerUnit":600,"effectivePriceCentsPerUnit":600,"maltingApplied":true,"maltingPremiumCentsPerBu":150,"maltingFeedDiscountCentsPerBu":0}
SELL_SPOT_L-PROBE-MALT-91 {"code":"OK","cashDelta":593512,"marketQuoteCentsPerUnit":451,"priceCentsPerUnit":595,"effectivePriceCentsPerUnit":595,"maltingApplied":true,"maltingPremiumCentsPerBu":145,"maltingFeedDiscountCentsPerBu":0}
SELL_SPOT_L-PROBE-FEED {"code":"OK","cashDelta":357105,"marketQuoteCentsPerUnit":452,"priceCentsPerUnit":358,"effectivePriceCentsPerUnit":358,"maltingApplied":false,"maltingPremiumCentsPerBu":0,"maltingFeedDiscountCentsPerBu":40}
SETTLE_ELEVATOR_MALTING {"code":"OK","priceCentsPerUnit":603,"maltingApplied":true}
```

### Out-of-scope environment notes

During verification, concurrent in-progress changes elsewhere in the workspace caused unrelated failures in a few broad suites (e.g. `apiary-quality.ts` circular import `FORAGE_DEARTH_GRACE_TICKS`; `plants` tests changing season clock phases without updating ticks). Those are not caused by the F1–F12 changes in this report and were left untouched.

### Golden / reference artifacts affected (not regenerated)

Per task instructions, golden/reference artifacts were not regenerated. The correct behavior changes above make the following reference artifacts stale, and they were left untouched:

- `docs/reference/scripted-year-baseline.json` — `specialty_ip_malting_sale` (spot malting now pays the premium) and any sell-spot scenario with barley will have different cash/NAV and `finalHash`; the spot result also adds `marketQuoteCentsPerUnit` and changes `priceCentsPerUnit` to the paid price.
- `docs/reference/tools/observe-4.json` — the `get_malting_n_guidance` input schema now declares its accepted arguments; the previous permissive/empty schema reference is stale.
- `docs/reference/tools/markets-8.json` (and other `sell_spot` schema references) — unchanged in schema, but tool result-shape documentation if regenerated will reflect the new `marketQuoteCentsPerUnit`/`priceCentsPerUnit` fields.

Comparability impact: only reference scenarios that exercise malting barley spot settlement or read `get_malting_n_guidance` schemas are affected; all other scenarios remain comparable.
