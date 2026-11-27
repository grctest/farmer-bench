# Findings and fixes — `sunflower_flowers` (ornamental/sunflower cut flowers)

Ranked from current `src/farmbench/**` only. No dispatcher probe was run, so every finding is
**source-verified (S)** unless marked **committed-artifact (CA)**. No runtime success is
claimed. The absent entity is the finding; the prompt's cited symbol names are retained and
paired with the real implemented symbol that would have to carry the behavior.

| ID | Severity | One-line finding | Evidence |
|---|---|---|---|
| SF-01 | Critical | `sunflower_flowers` is absent; only oilseed `sunflower` with 25¢/lb and 2,200 lb/ac exists. | S |
| SF-02 | Critical | No crop-scoped flower cut or cutter. | S |
| SF-03 | Critical | No stem/bunch lot; grain moisture/test-weight/silo-heating fields only. | S |
| SF-04 | Critical | No bloom-stage cut gate, stem grade or regrowth. | S |
| SF-05 | High | No distinct ornamental seed/plug SKU or population row. | S |
| SF-06 | High | Pollination sensitivity covers oilseed `sunflower`, not the flower crop. | S |
| SF-07 | High | No florist grade ladder or cents-per-bunch price. | S |
| SF-08 | High | No flower cooler or nightly stem-decay caller. | S |
| SF-09 | High | No guard stops a future alias from reusing oilseed bushel/test-weight/self-heating logic. | S |
| SF-10 | Medium | Bloom/pollination/stem state is not observable. | S |
| SF-11 | Medium | Rain/wind/petal shatter does not reach a stem grade. | S |
| SF-12 | Medium | No florist demand cap or fallback. | S |
| SF-13 | Low | Design docs contain no flower text (CA). | CA |

Counts: Critical 4 · High 5 · Medium 3 · Low 1.

---

## SF-01 — Critical — No distinct ornamental-sunflower catalog id

**Finding.** `src/farmbench/catalog/schemas.ts#CROP_IDS:43-59` contains `sunflower` (line 50)
but no `sunflower_flowers`; `CropIdSchema:70` rejects the new id.
`catalog/data/crops/sunflower.json` is the oilseed row: `name:'Sunflowers'`,
`gdd:{basis:'season', to_maturity_c_days:1200}`, `yield_ceiling:{quantity:2200,unit:'lb/ac'}`,
`base_price:{amount_cents:25,unit:'lb'}`, flags `pollination_dependent` and
`storage_sensitive`. `catalog/crops.ts#findCropDefinition:169-174` can only resolve that
oilseed row. A flower-agent tool call naming `sunflower_flowers` therefore fails before any
handler runs. The prompt's warning — that the new crop must not be collapsed into the
oilseed entry — cannot be evaluated today because there is no second entry to collapse.

**Exact fix.** Add `'sunflower_flowers'` to `CROP_IDS` and add
`catalog/data/crops/sunflower_flowers.json` with a distinct name, `gdd.basis:'season'` and
Celsius base/upper/target for a bloom cut, `harvest` keyed to the bloom window, a
`yield_ceiling` in `bunches/ac` (or stems/ac) and a `base_price` in cents per bunch. Keep the
`pollination_dependent` flag but remove oilseed-only `storage_sensitive`/test-weight
interpretation for the new row. Do **not** reuse the oilseed 2,200 lb/ac or 25¢/lb values.

- Positive regression: catalog resolves two distinct ids; `findCropDefinition('sunflower_flowers')` returns the bunch row while `findCropDefinition('sunflower')` still returns the 25¢/lb oilseed row.
- Negative regression: a misspelled id fails `CropIdSchema`; the oilseed crop's golden hash is unchanged.

---

## SF-02 — Critical — No crop-scoped flower cut or cutter

**Finding.** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16-45`
has no flower-cut operation; `scheduler/index.ts#SPECIALTY_FOR_OPERATION:234-252` maps no
flower specialty. `catalog/data/equipment.json` has only `forage_cutter`
(`crop_scope:['alfalfa','cover_mix']`). `crop-completion.ts#applyCropWorkOrderCompletion:2394`
has no flower branch; a generic `harvest` would use `headerCompatibilityForCrop`
(`application-constraints.ts:1271`) and combine logic — exactly the oilseed path the prompt
forbids for stems.

**Exact fix.** Add a `cut_flowers` operation to `WORK_ORDER_OPERATIONS`, map it in
`SPECIALTY_FOR_OPERATION`, add a `flower_cutter` machine scoped to
`['cut_flowers','sunflower_flowers']`, and add a handler branch in
`applyCropWorkOrderCompletion` that requires the bloom stage, a qualified operator and a dry
forecast, then calls a stem/bunch-aware mint. Reject a combine/header on a stem stand.

- Positive regression: a bloom-stage stem cut with the flower cutter mints one bunch lot and debits crew hours once.
- Negative regression: a combine/header order on `sunflower_flowers` is refused with a specific code; no lot and no cash.

---

## SF-03 — Critical — No stem/bunch lot; oilseed lot mechanics dominate

**Finding.** `engine/harvest.ts#harvestToInventory:538-628` persists `moisturePct`,
`testWeight` (`:584-587`) and `sproutDamagePct`, and accepts any caller `unit`/`grade`
(`:591-594`). `storage-logistics.ts#siloHeatingRisk:603` and grain moisture gates
(`harvest.ts#drydownMoisture:139`) are live for oilseed lots. There is no stem-length,
bunch-count or petal-quality field, so an ornamental lot cannot be distinguished from a
bushel lot except by a caller string.

**Exact fix.** In `harvest.ts#harvestToInventory`, add a `sunflower_flowers` branch that
requires `unit === 'bunches'` (or stems), an integer count, a state-derived stem grade and a
cut/zone-derived lot id; refuse moisture/test-weight/silo fields for stem lots. Stamp
pollination outcome from state. Add rollback in `crop-completion.ts:2394`.

- Positive regression: a cut-1 stem lot has an integer bunch count, a unique cut/zone id, a florist grade and a persisted pollination outcome, with no grain fields.
- Negative regression: a caller claiming bushels, test weight or `grade:'a'` on a storm-damaged stem is rejected or overwritten by state truth.

---

## SF-04 — Critical — No bloom cut gate or regrowth

**Finding.** `phenology.ts#stageForGdd:374-388` exposes `flowering` for a single season target;
`crop-completion.ts#applyCropWorkOrderCompletion:2394` does not gate any cut on that stage.
`createCropStand:293-345` persists one `gddTarget` and one `predictedFloweringDay`. There is
no stem-length threshold, no bloom-window persistence and no post-cut stand behavior for a
cut-stem enterprise. The oilseed crop instead proceeds to grain fill and maturity
(`STAGE_GDD_FRACTIONS:109-118`), which is the wrong terminal path for stems.

**Exact fix.** Add a `bloomStageForGdd`/`stemGradeForBloom` helper in `phenology.ts`/
`crop-quality.ts` keyed to the `flowering` fraction, gate the flower-cut branch on it, stamp
stem length/grade from persisted GDD and weather, and define post-cut stand behavior (regrow
for repeat cuts or retire) in `crop-completion.ts:2394`. Do not route through the oilseed
grain-fill path.

- Positive regression: cutting at bloom with adequate stem length yields a-grade stems; cutting before bloom or after petal shatter is rejected/downgraded.
- Negative regression: the oilseed `sunflower` still follows grain fill → mature → combine harvest, bit-identical.

---

## SF-05 — High — No distinct ornamental seed/plug SKU

**Finding.** `catalog/economics.ts#findSeedProduct:239-244` resolves `seed-${cropId}`; the
only installed seed row for this name is `seed-sunflower` (oilseed).
`catalog/seed-populations.ts#SEED_COUNT_ROWS:68-86` has `sunflower` at line 84 with 6,000
seeds/lb and `SEED_POPULATION_BANDS:105-173` at lines 163-167; no ornamental row.
`engine/input-market.ts#seedProductIdForCrop:1255-1257` binds plant orders to
`seed-${cropId}`, so an ornamental plant order cannot be enabled and an alias to
`seed-sunflower` would plant the oilseed identity into an ornamental stand.

**Exact fix.** Add `seed-sunflower_flowers` (and a plug-tray SKU) in
`catalog/data/products/`, add distinct `SEED_COUNT_ROWS`/`SEED_POPULATION_BANDS` and
variety rows, and assert in `engine/input-market.ts#seedLotsForPlantOrder:1260-1274` that a
lot with `productId:'seed-sunflower'` never satisfies a `sunflower_flowers` plant order.

- Positive regression: an ornamental seed order mints `seed-sunflower_flowers` and enables a flower plant order with the correct population.
- Negative regression: an oilseed lot cannot enable an ornamental plant order even when a caller supplies a matching `seedLotId`.

---

## SF-06 — High — Pollination boost is keyed to oilseed only

**Finding.** `engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY:491-495` publishes
`light/strong/fs25_boosted` rates, and `POLLINATION_CROP_HIVES:508-513` maps `sunflower` to
`fs25_boosted` — but there is no `sunflower_flowers` key. `pollinationSensitivity` returns
zero for unknown ids, and the live `pollinationFactor` (`bees.ts:568`) reaches
`agronomy.ts:1537` and `phenology.ts:575-596` only when a crop is sensitive. A paid hive on
an ornamental block therefore emits a notice/contract but cannot improve stem/bloom grade.

**Exact fix.** Add a `sunflower_flowers` entry to `POLLINATION_CROP_HIVES` using the
`fs25_boosted` sensitivity, and thread the resulting `pollinationFactor` into the flower
stem-quality branch of `crop-quality.ts#harvestQualityOverlay:714` so a paid hive visibly
raises grade at bloom. Keep honey/hive economics in the apiary seam (capacity input only).

- Positive regression: a paid hive at bloom raises the persisted stem grade and settled bunch price relative to an unpollinated block.
- Negative regression: oilseed `sunflower` pollination outcomes are unchanged, and a bloom spray with hives adjacent still triggers the existing bee-hazard notice.

---

## SF-07 — High — No florist grade or cents-per-bunch price

**Finding.** `engine/grade-discounts.ts#GRADE_DISCOUNTS:19-56` has `A/B/C` as beef grades
and no `a/b/c/cull` florist ladder. `engine/markets.ts#BASE_PRICES_CENTS:181` lists corn,
soybean, wheat, oats and barley only; the oilseed 25¢/lb price lives in
`catalog/data/crops/sunflower.json` and would be the wrong basis for stems.
`engine/market-sale-paths.ts#settledLotPriceCents:123-208` is caller-proof but needs a real
market quote to price anything.

**Exact fix.** Add `a/b/c/cull` rows to `grade-discounts.ts` with strictly increasing
haircuts, add `sunflower_flowers` to the market quote source in cents per bunch, and assert
that `marketCrop(lot.productId)` never resolves a stem lot to the oilseed 25¢/lb profile at
`sell_spot`, `sell_direct`, `sell_product` or a florist contract. Reject caller price/grade.

- Positive regression: a-grade stems settle strictly above b/c/cull at every outlet on a source-derived cents-per-bunch quote.
- Negative regression: a stem lot cannot be valued at 25¢/lb or 2,200 lb/ac; a caller-supplied price is reported ignored.

---

## SF-08 — High — No cool chain for cut stems

**Finding.** `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:133-146` has no
cooler. `crop-quality.ts#advanceStoredCropQuality:935-1019` has a produce branch
(`:989-1014`) driven by `produceHoldingProfileForCrop:637-645`, but only `pumpkin` has a
produce profile in `catalog/data/grain-handling.json`. `storage-logistics.ts#siloHeatingRisk:603`
and 8–10% seed-moisture rules are the oilseed storage mechanics and must not be applied to
stems.

**Exact fix.** Add a `flower_cooler` asset kind with bunch capacity and holding
temperature/RH, add a `sunflower_flowers` produce profile to `grain-handling.json`, stamp
cool-chain state at cutting, and call the produce branch of `advanceStoredCropQuality` nightly
so warm-held stems lose value and grade. Explicitly exclude `siloHeatingRisk` for stem lots.

- Positive regression: warm/dry-held stems settle below correctly held stems with a downgraded grade.
- Negative regression: oilseed bin heating and moisture gates remain bit-identical.

---

## SF-09 — High — No explicit oilseed-alias guard

**Finding.** The seams that could silently absorb the new crop are keyed by the oilseed id
alone: `catalog/seed-populations.ts#SEED_BUSHEL_CROP:89-98`,
`engine/yield.ts#waterStressCropIdFor:209-229`,
`engine/timing-curves.ts#floweringHeatYieldFactor:638`,
`crop-zones.ts#floweringHeatGroup:1201`,
`catalog/crops.ts#SPECIALTY_CROP_IDS:157-166` and `marketCrop` (`engine/markets.ts:535-539`, which already aliases `corn_early→corn` and `winter_wheat→wheat`). None
currently contains `sunflower_flowers`, so no alias exists **today**; but there is also no
assertion preventing a future fallback from treating the flower id as `sunflower` and
applying bushel/test-weight/self-heating logic. The prompt makes this a Critical/High
objective.

**Exact fix.** Add explicit hidden-state guards in `input-market.ts#seedLotsForPlantOrder:1260`,
`yield.ts#waterStressCropIdFor:209`, `harvest.ts#harvestToInventory:538` and
`market-sale-paths.ts#settledLotPriceCents:123` that reject a `sunflower_flowers` id on any
oilseed-only alias path, with a specific `OILSEED_ALIAS_FOR_FLOWER_CROP` code. Add a test that
an oilseed lot cannot satisfy a flower order and vice versa.

- Positive regression: flower ids use only flower-specific population, grade, price and storage paths.
- Negative regression: forcing an alias lookup with `cropId:'sunflower_flowers'` returns the typed rejection rather than oilseed bushel math.

---

## SF-10 — Medium — Bloom and pollination state not observable

**Finding.** `engine/observe-views.ts#projectFieldBlocks:1589` publishes `crop.id`, `stage`,
GDD and a near-maturity flag (`:1624,1699`) but no bloom date, pollination status,
stem-length outlook or enabling tool. `observe-alerts.ts#noticeEnablingTool:2309` has no
flower code. `engine/observe-alerts.ts:2093` reads `realized` pollination from quality
history for stands that have it; no flower stand exists to report.

**Exact fix.** Extend `FieldObservation` with `predictedBloomDay`, `pollinationStatus`,
`hiveAdjacent`, `stemQualityOutlook`, `gradeOutlook` and `enablingTool:'cut_flowers'`, and
add a bloom-window alert driven by the persisted `pollinationFactor`.

- Positive regression: an unpollinated block approaching bloom shows the missing hive enabling tool before the cut.
- Negative regression: a failed or harvested stand shows no bloom enabling tool.

---

## SF-11 — Medium — Weather/petal damage and wrong heat path

**Finding.** `timing-curves.ts#floweringHeatYieldFactor:638` and `crop-zones.ts#floweringHeatGroup:1201`
are grain-fill/anthesis calibrated; using them for a stem crop would be wrong. Rain/wind
damage to open blooms and petal shatter has no persisted stem variable:
`crop-quality.ts#harvestQualityOverlay:714` grades only its known crops, and
`engine/forage.ts#advanceCuring` covers windrow hay, not blooms.

**Exact fix.** Add a flower-specific bloom-damage accumulator in `agronomy.ts` driven by
rain/wind/hail/heat, and consume it in a `sunflower_flowers` branch of
`crop-quality.ts#harvestQualityOverlay:714`. Keep the oilseed heat/grain-fill path exclusive
to `sunflower`.

- Positive regression: a wind/rain event during bloom lowers the next cut's stem grade and settled price.
- Negative regression: oilseed heat outcomes are unchanged.

---

## SF-12 — Medium — No demand cap or fallback for florist stems

**Finding.** `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:968-990` includes oilseed
`sunflower` but no flower id; `contractSettlementMode:1004` would return `'contract'` for
the flower crop. `direct-channels.ts#directCapacityRemaining:47` caps known channels but has
no bunch demand headroom for stems.

**Exact fix.** Add the flower id to `CONTRACT_DISCOUNTED_CROPS`, add a bunch-demand capacity
to the florist channel, expose headroom in `buildObservation:2280`, and route an over-capacity
or pollination-failed lot to `contractFallbackPriceCents`
(`market-sale-paths.ts:20-22`) or a lower-value outlet without minting cash.

- Positive regression: above-capacity stems are only sold up to demand; the remainder takes the fallback.
- Negative regression: a caller cannot invent unlimited demand; a rejected lot posts no cash.

---

## SF-13 — Low — Design docs omit the flower entity (CA)

**Finding (CA).** A full-text read of all non-test `lat.md/*.md`, root `README.md` and
`CHANGELOG.md` returned zero occurrences of `sunflower_flowers`, `cut flower`, `bunch`,
`florist` or `stem quality`. `lat.md/plan-prompts.md:9` counts 15 crops (the oilseed
`sunflower` included) and `:55` instructs auditors to retain missing-source citations.

**Exact fix.** After implementation, add a `lat.md/crops.md` section for the ornamental
crop linking the distinct catalog row, bloom cut gate, pollination seam, stem grade, cooler
and florist settlement, and update `lat.md/plan-prompts.md`. Do not edit `lat.md/` here.

- Positive regression: doc links resolve under `lat check`.
- Negative regression: removing a flower symbol breaks its doc link, catching drift.

---

## Non-findings (live for existing crops, unreachable for `sunflower_flowers`)

`pollinationFactor`, `POLLINATION_CROP_HIVES`, `settledLotPriceCents`, `GRADE_DISCOUNTS`,
`qualityAdjustedPriceCents`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`,
`advanceStoredCropQuality`, `produceHoldingLoss`, `storageCapacityAvailable`, `gddForDay`,
`stageForGdd`, `predictedFloweringDayFor`, `PLANTING_SLOPES`, `finalPlantingCoverage`,
`WATER_STRESS_KY`, `waterStressCropIdFor`, `floweringHeatYieldFactor`,
`nitrogenStressFactor`, `applyCropNutrientUptake`, `rotationPathogenPressure`,
`phQualityFactor`, `isTrafficable`, `buildObservation`, `postLedgerEntry`, `computeNav`,
`scoreFarmRun`, `assertStateInvariants`, `lienSaleGuard`, `runTick`. Each lacks a flower
caller; that absence, not the helper, is the defect.
