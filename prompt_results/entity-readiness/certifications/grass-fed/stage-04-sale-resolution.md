# Stage 4 — Sale / payment resolution (`resolveCertificationSale`)

## Verdict

**Partially functional** (source-verified; runtime not re-probed). The premium is state-derived and applies through one resolver at all four covered products' eligible outlets, but the livestock volume cap contradicts its own published basis (CER-02), one eligible outlet bypasses the cap (CER-12), the grazing gate is not re-checked at sale (CER-16), and the non-processor milk gate is unreachable through the dispatcher schema (CER-27).

## Scope

Verify `resolveCertificationSale` applies the grass-fed premium at eligible outlets on every eligible path, only with recorded certified status, and that a caller cannot forge a premium.

## Evidence matrix

| Claim | Evidence (file#symbol) | Class |
|---|---|---|
| One resolver owns every premium: `#resolveCertificationSale` | `src/farmbench/engine/certifications.ts` | source-verified |
| Only `certified` applications are eligible (suspended/expired/applying excluded) | `#activeCertifications` → `#certificationStatus` | source-verified |
| Coverage is restricted to `product_ids` (`milk`, `wool`, `cull-cow`, `lamb`); feed crops and monogastrics never pay | `#certificationCoversCrop` | source-verified |
| Livestock-product premium is withheld at non-processor outlets | `#certificationPremiumPct` (`processorOutlet === false`); `#resolveCertificationSale` filter | source-verified |
| The amount paid is the best active rate but only when records are complete | `#certificationPremiumPct({requireRecords:true})` | source-verified |
| Incomplete records withhold the premium and emit `CERTIFICATION_PREMIUM_WITHHELD` | `#resolveCertificationSale` | source-verified |
| Seeded audit on the sale path can suspend and fine (`certification_fraud`, 50,000 c) | `#certificationAuditDecision`, `#suspendCertification`, `#settleCertificationFraudFines` | source-verified |
| Caller cannot supply a premium or price: `sell_product` schema excludes price keys and the handler rejects `PRODUCT_PRICE_ARGS` | `sell_product` fallback schema; `#sellLivestockProduct` | source-verified |
| `sell_product` applies the premium to the settled unit price (milk processor; wool/lamb/cull-cow) | `registry-livestock-sales.ts#sellLivestockProduct` (`settlementStageMultiplier`) | source-verified |
| `process_livestock` applies the premium to lamb/cull-cow at the processor | `src/farmbench/tools/registry/markets.ts` `process_livestock` | source-verified |
| Crop/forage sale paths resolve the same function but grass_fed never covers those ids | `markets.ts#sell_spot`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts#settle_elevator`, `markets-specialty.ts` | source-verified |
| Milk alternate outlets (`donation`, `feed_diversion`, `custom_slaughter`, `insurance`, `salvage`, `collateral`) do not pay | `MILK_ALTERNATE_OUTLETS`; `processorOutlet: productId !== 'milk' || milkOutlet === 'processor'` | source-verified |
| Committed tests intended a full 10% for processor product sales and expect a "not acreage-prorated" basis string | `tests/unit/engine/grass-fed-certification-livestock.test.ts` | committed-artifact |

## End-to-end trace

| Link | Detail | Class |
|---|---|---|
| Tool/action | `sell_product` (order 52, markets) and `process_livestock` (markets) | source-verified |
| Schema | `sell_product`: `product`/`productId`/`crop`/`product_id`, `quantity`/`qty`, `channel` (processor schedules pickup), `outlet`; no price keys | source-verified |
| Registration | `marketsToolEntries`; `sell_product` gated by `LIVESTOCK_ONLY_TOOLS` + livestock/stock/lot presence | source-verified |
| Handler | `sell_product` → `#sellLivestockProduct`; `process_livestock` inline | source-verified |
| Engine mutation | `#resolveCertificationSale` (audit markers, suspension, fines, unit ledger, withheld notice); then sale mutation | source-verified |
| Night/scheduler | none for the premium itself; the same seeded audit also runs nightly (stage 5) | source-verified |
| Persisted state | `programsState.applications` outcome markers (`certification_audited:<id>:<year>:fired|skipped`); `programsState.funds['cert_premium_units:<appId>:<yearIndex>']` | source-verified |
| Invariants | `#assertCertifications` validates records and app fields after the tick | source-verified |
| Observation/alert | `CERTIFICATION_PREMIUM_WITHHELD` notice; `grassFedCertification.recordsComplete`; sale response `certificationPremiumPct`, `certificationProrationBasis`, withheld reason | source-verified |
| Ledger/NAV | premium rides the settled price into `cash`/`receivables` and `crop_sales`/`livestock_sales` once; no separate posting | source-verified |
| Key symbols | `#resolveCertificationSale`, `#certificationPremiumPct`, `#certificationPremiumUnitsUsed`, `#CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE` | source-verified |

## Resolution order (source)

1. `active` = certified applications covering the sale id and passing the outlet filter.
2. `eligiblePremiumPct` = best rate ignoring records (used only to phrase the withheld reason).
3. `premiumPct` = best rate requiring `#certificationRecordsComplete`.
4. For every active application with incomplete records: resolve the one seeded audit decision for the application-year; stamp once; if it fires, suspend, record the violation, and set `fraudCaught`.
5. `basePaidPct = fraudCaught ? 0 : premiumPct`; emit `CERTIFICATION_PREMIUM_WITHHELD` when an otherwise-eligible rate is withheld; settle fraud fines once per caught application.
6. If `saleUnits` was supplied, apply the cumulative unit ledger: `capUnits = maxAcreageApplication.acres × 200`, `eligibleUnits = min(saleUnits, capUnits − used)`, `paidPct = basePaidPct × eligibleUnits / saleUnits`, persist `used + eligibleUnits`.

## Outlet coverage for `grass_fed`

| Product | Outlets that pay | Outlets that withhold |
|---|---|---|
| `milk` | `sell_product` with outlet omitted/`processor` (processor; `channel: processor` enabled) | `donation`, `feed_diversion`, `custom_slaughter`, `insurance`, `salvage`, `collateral` — **gated in the handler but `outlet` is not admitted by the public schema (CER-27)** |
| `wool` | `sell_product` | — (no alternate outlet path) |
| `lamb` | `sell_product`; `process_livestock` (species `sheep`, exit `lamb`) | — |
| `cull-cow` | `sell_product` (head-denominated lot); `process_livestock` (species `beef_cow_calf`/`dairy_cow`) | — |
| feed crops (`corn`, `oats`, `barley`, `sorghum`, `alfalfa`, `cover_mix`) | none — `#certificationCoversCrop` returns false for a livestock-product definition | all crop/forage channels |

## Caller-forgery check

- No tool accepts a premium percentage or price for a certified sale; `sell_product` rejects `PRODUCT_PRICE_ARGS` with `INVALID_SALE`, and its generated schema filters those keys out.
- The premium is always derived from persisted `extendedSystems.certifications` + `clock`; a caller cannot claim without an active certified application and complete records.
- `certificationPremiumPct` accepts an unused `saleUnits` option (CER-21) but it is inert and cannot influence the rate.

## Defects in this stage

- **CER-02 (Medium):** the 200 units/acre/year ledger prorates the livestock premium, contradicting the `prorationBasis` string `"full published premium (livestock product premium is not volume-capped)"` and the committed grass-fed test's expectation (`'not acreage-prorated'`). On 40 acres it caps milk at 15,200 c of premium against a 48,000 c fee — a structurally negative dairy claim.
- **CER-12 (Medium):** `process_livestock` calls `#resolveCertificationSale` without `saleUnits`, so the ledger block is skipped and lamb/cull-cow pay the full 10% on unlimited volume, while the identical product via `sell_product` is capped. The same claim therefore has two different payout rules depending on outlet.
- **CER-16 (Medium):** `#resolveCertificationSale` never re-reads grazing/pasture state; a certified farm that later moves herds to confinement or releases pasture still pays the premium for species-matching products.
- **CER-27 (Medium):** the `outlet` argument read by `sellLivestockProduct` is absent from `sell_product`'s fallback/validation schema (`input-schema-fallbacks.json`, `ALL_TOOL_ARG_KEYS`, handler key maps), so the dispatcher rejects `outlet` and the non-processor milk gate is unreachable through the public tool (the committed donation test calls the handler directly).
- **CER-21 (Low):** `#certificationPremiumPct` declares and ignores `options.saleUnits`.
