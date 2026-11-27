# Findings and fixes — flower seed and plug SKUs

Ranked from current `src/farmbench/**` only. No dispatcher probe was run, so every finding is
**source-verified (S)** unless marked **committed-artifact (CA)**. No runtime success is
claimed. The absent SKUs are the finding; the prompt's cited symbols are retained and paired
with the real implemented symbol that would have to carry the behavior.

| ID | Severity | One-line finding | Evidence |
|---|---|---|---|
| SEED-01 | Critical | No flower seed/plug SKU and no flower crop id in the validated catalogs. | S |
| SEED-02 | Critical | No population/variety rows for either flower crop; planting cannot create a flower stand. | S |
| SEED-03 | High | Plug SKUs fall outside `isSeedProductId`/seed-deposit category handling. | S |
| SEED-04 | High | `seedLotsForPlantOrder` trusts a caller `seedLotId` without rechecking crop identity. | S |
| SEED-05 | High | No flower seed order can become the enabling prerequisite for a flower plant order. | S |
| SEED-06 | High | No explicit guard blocks an oilseed `sunflower` lot from an ornamental order. | S |
| SEED-07 | Medium | Seed expense and enterprise indicators are null for flower crops. | S |
| SEED-08 | Medium | Saved-seed/relicensing and refuge gates have no flower enforcement. | S |
| SEED-09 | Medium | Observation omits flower seed on-order/inventory/lead/identity. | S |
| SEED-10 | Medium | Rejection codes are generic for flower-specific failure modes. | S |
| SEED-11 | Low | Design docs contain no flower SKU text (CA). | CA |

Counts: Critical 2 · High 4 · Medium 4 · Low 1.

---

## SEED-01 — Critical — No flower seed/plug SKU or target crop id

**Finding.** `src/farmbench/catalog/products.ts#loadProductCatalog:211` and
`#ProductCatalogSchema:177` validate SKUs from `catalog/data/products/`; no flower seed or
plug SKU is shipped. `catalog/economics.ts#findSeedProduct:239-244` constructs
`seed-${cropId}`; `catalog/schemas.ts#CROP_IDS:43-59` has no `cut_flowers` or
`sunflower_flowers`, so the expected ids `seed-cut_flowers` and `seed-sunflower_flowers`
cannot resolve. `catalog/crops.ts#loadCropCatalog:11-39` globs fifteen crop files; no flower
row exists. `engine/input-market.ts#isSeedProductId:453-459` recognizes `seed-*` ids but
there is no flower SKU to which that recognition can apply.

**Exact fix.** Add `seed-cut_flowers` and `seed-sunflower_flowers` rows (with distinct
price/units) and explicit plug-tray SKUs to `catalog/data/products/`, and add the two crop
ids to `CROP_IDS`/`catalog/data/crops/`. `ProductCatalogSchema` and `loadProductCatalog`
will validate them; `findSeedProduct` will then resolve them.

- Positive regression: the catalog exposes distinct seed and plug SKUs with validated cents/unit, and each resolves to its crop.
- Negative regression: unknown SKUs still fail validation; existing SKU golden hashes are unchanged.

---

## SEED-02 — Critical — No population/variety rows reach a flower stand

**Finding.** `catalog/seed-populations.ts#SEED_COUNT_ROWS:68-86` lists seed counts for the
fifteen crops (sunflower at `:84`); `#SEED_POPULATION_BANDS:105-173` lists bands (sunflower
`:163-167`). `seedPopulationForCrop:214-234` would return `accepted:false` for a flower crop
with unresolved rates. `engine/varieties.ts#varietiesForCrop:189` and `#rankVarieties:197`
have no flower varieties. `engine/phenology.ts#createCropStand:293-345` receives
`populationFactor` from `crop-completion.ts:1001` via the catalog row; with no row, no flower
population can ever be persisted.

**Exact fix.** Add flower rows to `SEED_COUNT_ROWS`, `SEED_POPULATION_BANDS` (seeds/ac or
plugs/tray) and `engine/varieties.ts#VARIETIES`, and have
`crop-completion.ts#applyCropWorkOrderCompletion:2394` pass the resolved population into
`createCropStand` so the ordered lot creates a real stand.

- Positive regression: planting a flower lot creates a stand whose persisted population matches the published band.
- Negative regression: an unresolved flower rate is rejected at catalog load rather than silently planting a zero-population stand.

---

## SEED-03 — High — Plug SKUs fall outside seed handling

**Finding.** `engine/input-market.ts#isSeedProductId:453-459` recognizes only ids starting
`seed-`, equal to `seed`, or ending `_seed`. A plug SKU such as `plug-cut_flowers` would be
classified as a non-seed input: `seedOrderDepositCents:296-300` returns `0` for any category
other than `'seed'`, and `mintOrderedSeedLot:475-529` (called at `:793` only for seed orders)
would not mint a named lot with crop identity. `cancelInputOrder:334` would refund in full
instead of forfeiting the published seed deposit. A flower plug would therefore arrive
without the lot identity the plant order must check.

**Exact fix.** Extend `isSeedProductId` to recognize `plug-*` SKUs (or introduce a
`seedLike` category predicate) and set plug SKU `category:'seed'` so
`seedOrderDepositCents`, `mintOrderedSeedLot` and the identity gate apply to plugs as well as
seed. Publish a distinct plugs-per-tray figure in `SEED_COUNT_ROWS`.

- Positive regression: a plug order pays the deposit, mints a crop-identity lot on delivery, and enables a plug plant order.
- Negative regression: a non-seed input (fertilizer) still refunds in full and mints no seed lot.

---

## SEED-04 — High — Caller-supplied lot id bypasses the crop-identity check

**Finding.** `engine/input-market.ts#seedLotsForPlantOrder:1260-1274` contains:

```ts
if (request.seedLotId !== undefined) return lot.id === request.seedLotId;
```

That early return happens **before** any `lot.productId === productId` check (`:1269-1272`).
`requireSeedInventoryForPlantOrder:1297-1349` then gates only on summed quantity. A caller
can therefore point a plant order at any inventory lot id — including an oilseed
`seed-sunflower` lot — and satisfy the "real seed" gate for a different crop. The defect is
latent for flowers today (no flower id resolves), but the prompt explicitly makes identity
binding a defining constraint.

**Exact fix.** In `seedLotsForPlantOrder`, when `request.seedLotId` is supplied, require
**both** `lot.id === request.seedLotId` and the existing productId/variety match; return a
typed `WRONG_CROP_SEED_LOT` code from `requireSeedInventoryForPlantOrder` with
`enablingTool:'order_input'` instead of treating the lot as valid.

- Positive regression: a correctly identified flower lot enables the flower plant order and is consumed once.
- Negative regression: naming an oilseed lot id on a flower plant order is rejected without consuming or mutating inventory.

---

## SEED-05 — High — No flower enabling tool

**Finding.** `engine/input-market.ts#REFUGE_ENABLING_TOOL:1084` is `'order_input'` and
`requireSeedInventoryForPlantOrder:1297` returns that enabling tool on
`INSUFFICIENT_INVENTORY` (`:1328-1335`). For flowers the gate cannot become satisfiable:
`seedProductIdForCrop:1255-1257` builds `seed-${cropId}`, and no flower SKU or crop id exists.
`tools/registry.ts#availableToolsForState:714` and `engine/observe.ts#buildObservation:2280`
therefore cannot advertise a flower plant order as the next enabling tool after a seed order.

**Exact fix.** Once the SKU and crop rows exist, add a flower-specific enabling-tool notice in
`buildObservation` that names `plant_field` with the ordered lot id and its crop identity,
and keep `requireSeedInventoryForPlantOrder` as the fail-closed gate.

- Positive regression: after delivery, the observation shows the flower lot and the `plant_field` enabling tool.
- Negative regression: before delivery, no plant tool is advertised and a plant order returns `INSUFFICIENT_INVENTORY`.

---

## SEED-06 — High — No oilseed-alias guard for flower seed

**Finding.** `engine/input-market.ts#seedProductIdForCrop:1255-1257` derives the expected SKU
mechanically from the crop id; there is no explicit assertion that `sunflower_flowers` maps
to its own SKU rather than `seed-sunflower`. `catalog/seed-populations.ts#SEED_BUSHEL_CROP:89-98`
and `engine/yield.ts#waterStressCropIdFor:209-229` are alias-capable seams keyed by known ids.
`tools/registry-work-order-planting.ts#seedSkuGateMet` is the live specialty SKU gate; it has
no flower programme rows. Without a guard, a future alias could let an oilseed lot plant an
ornamental stand and substitute bushel/test-weight logic.

**Exact fix.** Add an explicit `OILSEED_ALIAS_FOR_FLOWER_SEED` rejection in
`seedLotsForPlantOrder` and `seedSkuGateMet` when a flower crop id is paired with a
`seed-sunflower`/bushel SKU, and add flower rows to `SPECIALTY_PROGRAMME_TERMS`
(`specialty-contracts.ts:610`) if an identity programme is intended.

- Positive regression: `sunflower_flowers` resolves only its own SKU and population.
- Negative regression: pairing `sunflower_flowers` with `seed-sunflower` is rejected with a specific code and no state mutation.

---

## SEED-07 — Medium — Seed expense and enterprise indicators are null for flowers

**Finding.** `catalog/economics.ts#findSeedProduct:239-244` resolves `seed-${cropId}`;
`seedCostCentsPerAcre:89-120` returns `null` when no product matches, and
`cropEconomicIndicators:167-200` then reports `variableCostCentsPerAcre:null`,
`grossMarginCentsPerAcre:null`. `grossRevenueCentsPerAcre:61-80` would require a
`bunches/ac` yield unit and matching price unit; no flower catalog row supplies either.
`provenanceGaps:203-216` has no flower row to describe.

**Exact fix.** After adding the SKU and crop rows, assert that `cropEconomicIndicators` for
each flower crop returns a finite seed cost and a bunch-basis gross, and that
`postLedgerEntry` (`engine/ledger.ts:141`) posts the expense once on delivery through
`deliverDueInputOrders:976`.

- Positive regression: a flower enterprise shows a source-derived seed cost/acre and a bunch gross.
- Negative regression: changing a caller-supplied price argument leaves the catalog-derived cost unchanged.

---

## SEED-08 — Medium — Saved-seed/relicensing and refuge gates unenforced for flowers

**Finding.** `engine/input-market.ts#SAVED_SEED_PRICE_SHARE:285`, `#relicenseSeedLot:465-467`,
`#REFUGE_ENABLING_TOOL:1084` and `#refugeOrderGate:1178-1229` are live for trait seed
programmes. There is no flower programme row, so no saved-seed or refuge identity requirement
applies to a flower hybrid. A future `savedSeed:true` order could bypass certified identity
and expense without a licence breach.

**Exact fix.** Add flower programme terms in `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:610`
with `traitLicensed` requirements, and assert that `relicenseSeedLot` is required before a
saved flower hybrid lot can satisfy `requireSeedInventoryForPlantOrder`.

- Positive regression: a saved flower-hybrid lot is blocked until relicensed and pays the published cleaning share.
- Negative regression: certified dealer seed remains unaffected.

---

## SEED-09 — Medium — Flower seed is not observable

**Finding.** `engine/observe.ts#buildObservation:2280` and
`tools/registry.ts#availableToolsForState:714` disclose on-order/in-transit inputs for known
SKUs (`inputOrdersInTransitCents:1068`); no flower SKU is present. `mintOrderedSeedLot:475-529`
stores germination/vigor/purity/certified/trait-licensed on the lot but no flower lot is
minted, so crop identity and lead time cannot be shown to the agent.

**Exact fix.** Extend `buildObservation` with `flowerSeedOnOrder`, `flowerSeedInventory`,
`cropIdentity` and `nextEnablingTool:'plant_field'` for flower lot ids, sourced from
`state.scheduled`/`state.inventory` rather than caller arguments.

- Positive regression: an ordered flower lot is visible with its ETA and identity before delivery.
- Negative regression: an unknown lot id remains absent from the observation.

---

## SEED-10 — Medium — No flower-specific rejection codes

**Finding.** Generic guards are live and specific — unknown product, `STOCK_OUT`
(`input-market.ts:626`), `INSUFFICIENT_INVENTORY` (`:1328`), `REFUGE_REQUIRED`/`REFUGE_SHORTFALL`
(`:1217`), deposit-forfeit on cancel (`:359`), duplicate-lot throw on delivery (`:971-980`) —
but none names a flower failure. A wrong-crop flower lot or plug/seed mismatch cannot return a
flower-specific, non-destructive rejection with a next enabling tool.

**Exact fix.** Add `WRONG_CROP_SEED_LOT`, `FLOWER_SEED_REQUIRED` and
`PLUG_SKU_MISCLASSIFIED` codes at the corresponding guards, each with `enablingTool` and no
state mutation.

- Positive regression: a wrong-crop lot rejection leaves inventory, cash and ledger unchanged and names `order_input`.
- Negative regression: a valid order still posts the deposit and delivers once.

---

## SEED-11 — Low — Design docs omit flower SKUs (CA)

**Finding (CA).** A full-text read of all non-test `lat.md/*.md`, root `README.md` and
`CHANGELOG.md` returned zero occurrences of flower seed/plug SKU terms.
`lat.md/plan-prompts.md:43` lists eight input prompts (N/P/K, lime, compost, biochar,
biologicals, seed and varieties, crop protection) and `:55` instructs auditors to retain
missing-source citations.

**Exact fix.** After implementation, add a `lat.md/catalog.md`/`lat.md/catalog-domains.md`
entry for the flower seed/plug SKUs and their population/identity gates. Do not edit
`lat.md/` in this audit.

- Positive regression: doc links to the new SKU symbols pass `lat check`.
- Negative regression: removing an SKU symbol breaks its doc link.

---

## Non-findings (live generically, unreachable for flowers)

`supplierQuotedUnitPriceCents:191`, `macroAdjustedUnitPriceCents:101`,
`supplierRequiresCashOnDelivery:216`, `bulkDiscountCents:241`, `INPUT_STOCK_CAPS:256`,
`supplierConstrainedQuantity:168`, `inputAvailability:158`, `placeInputOrder:532`,
`inputDeliveryEtaTick:954`, `deliverDueInputOrders:976`, `mintOrderedSeedLot:475`,
`cancelInputOrder:334`, `inputOrdersInTransitCents:1068`, `relicenseSeedLot:465`,
`refugeOrderGate:1178`, `requireSeedInventoryForPlantOrder:1297`, `postLedgerEntry:141`,
`scoreFarmRun:968`, `assertStateInvariants:102`, `availableToolsForState:714`,
`buildObservation:2280`. The defect is the missing flower binding, not these helpers.
