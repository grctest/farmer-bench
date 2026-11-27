# Findings and fixes — `cut_flowers` (repeat-cut bouquet flowers)

Ranked from current `src/farmbench/**` only. No dispatcher probe was run, so every finding
is **source-verified (S)** unless marked **committed-artifact (CA)**. No runtime success is
claimed. The absence of the entity is the finding; the prompt's cited symbol names are
retained verbatim and paired with the real implemented symbol that would have to carry the
behavior.

| ID | Severity | One-line finding | Evidence |
|---|---|---|---|
| CF-01 | Critical | `cut_flowers` is missing from `CROP_IDS` and from `catalog/data/crops/`; nothing resolves a crop definition. | S |
| CF-02 | Critical | No flower-cut work-order operation and no crop-scoped flower cutter; generic `harvest` uses a combine/header. | S |
| CF-03 | Critical | `harvestToInventory` has no bunch unit, integer bunch count or florist-grade stamp; grain moisture/test-weight fields are the only lot metadata. | S |
| CF-04 | Critical | `per_cut` GDD is consumed only as a perennial valuation flag; no cut counter, `flowering` cut gate or regrowth loop. | S |
| CF-05 | High | No flower cooler asset kind, no bunch capacity and no nightly warm/dry bunch-decay caller. | S |
| CF-06 | High | `GRADE_DISCOUNTS` has no `a`/`b`/`c`/`cull` florist ladder and no per-bunch base price exists. | S |
| CF-07 | High | No `PLANTING_SLOPES`/`FINAL_PLANTING_DAYS` row; `get_crop_guide` returns `window: null` and `stages: []`. | S |
| CF-08 | High | No flower seed/plug SKU and no `SEED_COUNT_ROWS`/`SEED_POPULATION_BANDS` row. | S |
| CF-09 | High | `CONTRACT_DISCOUNTED_CROPS` and demand-capacity paths have no florist membership or bunch cap. | S |
| CF-10 | Medium | `get_field_status` publishes no cut number, next bloom, bunch outlook or flower enabling tool. | S |
| CF-11 | Medium | Rain, hail, wind and flowering heat on open blooms reach no persisted flower-quality/grade variable. | S |
| CF-12 | Low | Current design docs describe the 15-crop catalog and contain no flower, bunch or florist text. | CA |

Counts: Critical 4 · High 5 · Medium 2 · Low 1.

---

## CF-01 — Critical — `cut_flowers` is not a catalog crop

**Finding.** `src/farmbench/catalog/schemas.ts#CROP_IDS:43-59` enumerates exactly fifteen
ids (`corn` … `cover_mix`); `sunflower` at line 50 is the oilseed crop. There is no
`cut_flowers`. `CropIdSchema` (`:70`) is a union of those literals, so a tool argument
naming `cut_flowers` fails closed. `src/farmbench/catalog/crops.ts#loadCropCatalog:11-39`
globs `catalog/data/crops/*.json` and enforces filename-to-`id` agreement; the directory
holds fifteen JSON files and no flower file. `findCropDefinition` (`:169-174`) therefore
returns `undefined`, and `parseCropCatalog` (`:88-127`) has no row to validate. The
prompt's intended identity ("Cut flowers — repeat-cut bouquet flowers", Celsius `per_cut`
GDD, four cuts, bunch unit, bunch price) cannot be expressed by any live catalog consumer.

**Exact fix.** Add `'cut_flowers'` to `CROP_IDS` (`catalog/schemas.ts:43-59`) and add
`catalog/data/crops/cut_flowers.json` with `id`, display name, `gdd: {base_c, upper_c,
to_maturity_c_days, basis:'per_cut', vernalization_included:false}`, a planting window that
leaves four cycles inside day 365, `harvest.kind:'months'` with four cut months (this is the
only shape that currently drives `expectedCutsPerYear` at
`crop-completion.ts:981-984`), a `yield_ceiling` in `bunches/ac` and a `base_price` in
cents per bunch. `loadCropCatalog`, `parseCropCatalog`, `assertSeedPopulations` and the
cross-reference checks will then admit and validate it. Do not alias it to `sunflower`.

- Positive regression: a loaded catalog contains exactly sixteen ids, `findCropDefinition(catalog,'cut_flowers')` returns the new row, and `cropEconomicIndicators` returns a bunch-basis gross.
- Negative regression: a misspelled id (`cut_flower`) still fails `CropIdSchema`, a filename/id mismatch still throws, and all fifteen existing crop golden hashes are unchanged.

---

## CF-02 — Critical — No crop-scoped flower cut or cutter

**Finding.** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16-45`
lists `till, plant, fertilize, spray, weed, terminate_cover, irrigate_run, harvest,
unload_grain, roll, mulch, stone_pick, bale_straw, haul, transport_machine, construct,
custom_hire, winterise_irrigation, verify_field, mow_forage, rake_forage, bale_forage,
milking, store_grain, draw_grain` — no `cut_flowers`/`cut` operation.
`src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234-252` maps no flower
specialty. The only cutting implement is `forage_cutter` in
`catalog/data/equipment.json` with `capabilities:['harvest','terminate_cover','mow_forage','rake_forage']`
and `crop_scope:['alfalfa','cover_mix']`. `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394`
therefore has no flower branch; a generic `harvest` work order would apply combine/header
logic (`engine/harvest.ts#harvestToInventory:538`, `engine/application-constraints.ts#headerCompatibilityForCrop:1271`)
to a bloom stand, which is the wrong implement and the wrong unit.

**Exact fix.** Add a `'cut_flowers'` operation to `WORK_ORDER_OPERATIONS`, a
`cut_flowers: 'machine_operator'` entry to `SPECIALTY_FOR_OPERATION`, and a `flower_cutter`
machine to `catalog/data/equipment.json` with capability `cut_flowers` and
`crop_scope:['cut_flowers']`. Add a handler branch in
`crop-completion.ts#applyCropWorkOrderCompletion` that requires the flower cutter, binds a
qualified operator, checks the stand is at `flowering` and the forecast is dry, and only then
calls a bunch-aware completion. Reject a combine/header on a flower stand with a specific
code and `enablingTool`.

- Positive regression: a flower-cut work order on a `flowering` stand with a qualified operator and flower cutter mints one bunch lot for the target zone and debits per-cut labour once.
- Negative regression: the same order before `flowering`, in rain, with a combine, or with an unqualified crew returns a typed rejection, posts no cash and mints no lot.

---

## CF-03 — Critical — No bunch-denominated lot with a florist grade

**Finding.** `src/farmbench/engine/harvest.ts#harvestToInventory:538-628` takes a caller
`unit` string and a caller `grade`, validates generic `moisturePct`, `testWeight`,
`sproutDamagePct`, `donRiskPct` and header-mismatch fields (`:580-626`), and persists
`quantity`, `valueCents` and `unit`. There is no bunch concept, no integer bunch count
constraint, no per-cut/per-zone lot id derivation and no florist grade. The canonical grade
table `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:19-56` contains grain,
carcass, forage and fresh-produce (`immature`/`chilled`/`rotted`) grades but no
`a`/`b`/`c`/`cull`. A caller could hand `grade:'A'` (beef) or `grade:'US No. 1'` to a
flower lot and receive a grain haircut, or pass any `unit` string. The stock unit convention
in `src/farmbench/catalog/schemas.ts` has no `bunches/ac` consumer in
`catalog/economics.ts#grossRevenueCentsPerAcre:61-80` other than a literal unit match.

**Exact fix.** In `harvest.ts#harvestToInventory`, add a `cut_flowers` branch that requires
`unit === 'bunches'`, requires an integer `quantity`, derives the lot id
(`L-${order.id}-cut${n}-${zoneId}`) from persisted cut and zone state rather than the caller,
stamps one of `a`/`b`/`c`/`cull` from a state-derived stem/grade function, and refuses
moisture/test-weight/silo fields on a bunch lot. Extend
`engine/grade-discounts.ts#GRADE_DISCOUNTS:19` with the four florist grades so
`settledLotPriceCents` prices them. Add a rollback assertion in
`crop-completion.ts#applyCropWorkOrderCompletion` so a rejected cut mints nothing.

- Positive regression: a cut-2 zone lot has an integer bunch count, a unique id containing `cut2` and the zone, a persisted florist grade, and no grain moisture field.
- Negative regression: a caller-supplied bushel unit, test weight, or `grade:'cull'` on a sound lot is rejected or overwritten by state truth; a rejected work order leaves inventory and ledger unchanged.

---

## CF-04 — Critical — No per-cut GDD, cut counter, flowering gate or regrowth

**Finding.** `src/farmbench/engine/phenology.ts#STAGE_GDD_FRACTIONS:109-118` defines one
season ladder (`flowering` = 0.5, `grain_fill` = 0.7, `mature` = 0.95) and
`stageForGdd(gdd, target)` (`:374-388`) consumes a single `gddTarget`. `createCropStand`
(`:293-345`) persists one `gddTarget`, one `gddAccrued` and one
`predictedFloweringDay`; there is no `cutNumber`, no per-cut target and no per-cut cycle.
The only consumer of a `per_cut` GDD basis is
`src/farmbench/engine/crop-completion.ts:980-1023`, where
`const perennial = crop.gdd.basis === 'per_cut'` switches valuation to `kind:'perennial'`,
splits yield by `harvest.months.length` and sets `standLifeYears: 4` — an alfalfa-style
valuation flag, not a four-cut flowering loop. Regrowth exists only in the alfalfa branch
of `applyCropWorkOrderCompletion` (reset stand to `planted`, gdd/quality reset). A cut-flower
stand therefore cannot be cut four times on four Celsius GDD cycles, and nothing gates a cut
on the `flowering` stage for this crop.

**Exact fix.** Extend `CropStand` in `engine/phenology.ts` with `cutNumber: 1..4`,
`gddTargetPerCut` and `cutsCompleted`, and add a `cutStageForGdd` helper that opens a cut
window at the `flowering` fraction of each cycle. In
`crop-completion.ts#applyCropWorkOrderCompletion`, gate the flower-cut branch on
`stage === 'flowering'` (not just `gdd >= 0.95 * target`), increment `cutsCompleted` and
reset the stand for cuts 1–3, and retire/flag the stand after cut 4. Persist the cut counter
through `assertStateInvariants` (`engine/state/invariants.ts:102`) and publish it in
`buildObservation`.

- Positive regression: four consecutive flowering events yield cuts 1, 2, 3, 4 with a fresh stand after each of the first three and no cut after the fourth.
- Negative regression: a cut requested at `vegetative`, or a fifth cut request, returns a typed rejection with no lot minted and no counter advance.

---

## CF-05 — High — No bunch cooler or nightly decay caller

**Finding.** `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:133-146`
contains ditch, culvert, lane, field entrance, fence, gate, barn, silo, grain bin, well,
pump and generator — no cooler/cold-storage kind, and no `advanceInfrastructureNight`
(`:1393`) hook for one. A real cool-chain mechanic exists for produce:
`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:935-1019` handles a
`handlingClass:'produce'` branch (`:989-1014`) that reads persisted `holdingTempC`/
`holdingRhPct` and calls `produceHoldingLoss` (`:671`); but
`produceHoldingProfileForCrop` (`:637-645`) finds a produce profile only for crops whose
`catalog/data/grain-handling.json` row has `handling_class:'produce'` — today only `pumpkin`.
`storageCapacityAvailable` (`engine/storage-logistics.ts:371-376`) is a neutral
`capacity - used` helper with no bunch-denominated caller. Nothing stamps a cooling time on
a cut lot, and nothing feeds storage loss into `settledLotPriceCents`.

**Exact fix.** Add a `flower_cooler` kind to `INFRASTRUCTURE_ASSET_KINDS` with bunch
capacity and holding-temperature/RH fields, add `cut_flowers` and `sunflower_flowers`
produce profiles to `catalog/data/grain-handling.json`, stamp `storageQuality` with
`holdingTempC`/`holdingRhPct` at the moment of cutting, and call the produce branch of
`advanceStoredCropQuality` from the Night agronomy pass so `valueCents` and `grade` visibly
decay. Feed the persisted `storageLossPct` into `settledLotPriceCents` via the lot book
value. Do not route bunches through `siloHeatingRisk` (`storage-logistics.ts:603`) or grain
moisture gates.

- Positive regression: a lot held warm/dry for three nights settles materially below an identical lot held at the published temperature/RH, with the grade downgraded.
- Negative regression: a lot at the published band still decays only by the catalog short-term holding curve; grain bins and silo heating remain bit-identical.

---

## CF-06 — High — No florist grade ladder or per-bunch price

**Finding.** `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:19-56` prices
`prime/choice/select/standard`, `US No. 1/2/3`, `grade_1`, `malting`, `A`, `free-range A`,
`high moisture`, `light test weight`, `feed`, `B`, `C`, `smoke_damaged`, `processing`,
`sample`, `sprout_damaged`, `heat_damaged`, `immature`, `chilled`, `rotted` — the `A/B/C`
rows are beef carcass grades, not florist grades, and there is no `cull`.
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123-208` applies the
canonical haircut to a market quote but the quote for a nonexistent crop is zero, so a
bunch lot has no payable price. `src/farmbench/engine/elevator.ts#buildSettlementTicket:842`
is grain-specific (bushels, drying, shrink), and `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries:94`
reads a caller `crop` argument but cannot mint a flower quote.

**Exact fix.** Add `a`, `b`, `c`, `cull` rows to `grade-discounts.ts#GRADE_DISCOUNTS` with
strictly increasing haircuts (e.g. 0 / 0.10 / 0.25 / 0.60), add `cut_flowers` and
`sunflower_flowers` to `engine/markets.ts#BASE_PRICES_CENTS` in cents per bunch, and make
`settledLotPriceCents` the single price authority at `sell_spot`, `sell_direct`,
`sell_product` and the florist contract path. Reject caller `priceCents`/`grade` arguments
at every outlet with an ignored-argument report.

- Positive regression: a-grade bunches settle strictly above b, c and cull on the same seed and buyer, and all four outlets return the same cents per bunch.
- Negative regression: a cull lot relabelled `a` by a caller still settles at the cull price; a caller price field is reported ignored and never enters cash.

---

## CF-07 — High — No planting row; discovery returns an empty bulletin

**Finding.** `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES:34-...` has rows for
corn, soybean, winter wheat, oats, sorghum, sunflower (oilseed), canola, barley, potato,
sugar beet, alfalfa and pumpkin-ish specialty crops; no `cut_flowers`.
`FINAL_PLANTING_DAYS` (`:908-917`) and `finalPlantingCoverage` (`:946-956`) have no flower
deadline, so a late flower planting is neither covered nor voided by a published date.
`tools/registry/observability.ts#getCropGuide:1438-1547` resolves the catalog crop and
returns `window: null`, `stages: []`, `advisoryEconomics: null` and no handling profile when
`findCropDefinition` returns `undefined` (`:1450-1457`, `:1525-1527`). Thus a flower agent
cannot read a planting window, a per-cut GDD target or a fourth-cut date from the public
observation surface.

**Exact fix.** Add a `cut_flowers` row to `PLANTING_SLOPES` whose optimum leaves at least
four per-cut GDD cycles before frost, add a final planting day to `FINAL_PLANTING_DAYS`,
and publish four-cut dates from the catalog. Once the catalog row exists,
`getCropGuide.invoke` already projects the window, stage fragments and economics; extend
its `catalogDetail` block (`:1544+`) with `basis:'per_cut'`, `cutsPerYear: 4` and the four
predicted cut dates.

- Positive regression: `get_crop_guide({crop:'cut_flowers'})` returns the catalog window, four stage targets, four cut dates and a bunch-basis advisory gross.
- Negative regression: an unknown crop id still returns `OK` with empty window/stages and no harness error or state mutation.

---

## CF-08 — High — No flower seed/plug SKU or population

**Finding.** `src/farmbench/catalog/products.ts#loadProductCatalog:211` and
`#ProductCatalogSchema:177` validate product SKUs; no `seed-cut_flowers`/plug SKU is
shipped. `catalog/economics.ts#findSeedProduct:239-244` constructs `seed-${cropId}`, so
`seedCostCentsPerAcre` (`:89-120`) returns `null` for the flower crop.
`catalog/seed-populations.ts#SEED_COUNT_ROWS:63-86` and `#SEED_POPULATION_BANDS:105-173`
have rows for the fifteen catalog crops only; `seedPopulationForCrop` (`:214`) would return
`accepted:false` with unresolved rates. `engine/input-market.ts#requireSeedInventoryForPlantOrder:1297-1349`
and `engine/input-market.ts#seedProductIdForCrop:1255-1257` bind a plant order to
`seed-${cropId}` — a flower plant order cannot be enabled because no such lot can be minted
or ordered.

**Exact fix.** Add distinct `seed-cut_flowers` and `seed-sunflower_flowers` product rows
(with plug-tray units where applicable) in `catalog/data/products/`, add matching rows to
`SEED_COUNT_ROWS`, `SEED_POPULATION_BANDS` and `varietiesForCrop`, and have
`crop-completion.ts#applyCropWorkOrderCompletion` pass the resolved population into
`phenology.ts#createCropStand` so the ordered lot creates a real stand rather than a catalog
claim.

- Positive regression: ordering a flower SKU mints a lot whose `productId` is `seed-cut_flowers`, and planting it creates a stand whose persisted population matches the catalog band.
- Negative regression: a generic `seed` lot or an oilseed `sunflower` lot cannot enable a `cut_flowers` plant order.

---

## CF-09 — High — No florist demand cap or unsold-lot fallback

**Finding.** `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:968-990`
lists potato, sugar beet, pumpkin, winter wheat, oats, barley, sunflower, dry bean and
alfalfa; no flower crop. `contractSettlementMode` (`:1004-1010`) returns `'contract'` for
any other id, so an unsigned florist lot is not routed to the `CONTRACT_FALLBACK_FACTOR`
(`:1013`) spot fallback. `src/farmbench/engine/direct-channels.ts#directCapacityRemaining`
caps direct/CSA volume but has no flower channel or bunch demand headroom, and
`buildObservation` (`engine/observe.ts:2280`) therefore cannot disclose demand headroom
before a cut.

**Exact fix.** Add flower ids to `CONTRACT_DISCOUNTED_CROPS`, add a bunch-denominated
florist buyer capacity to `engine/direct-channels.ts` and expose remaining bunch headroom
in `buildObservation`. Route an over-capacity or unsigned lot to
`contractFallbackPriceCents` (`market-sale-paths.ts:20-22`) or a documented lower-value
outlet; never mint cash for a rejected lot.

- Positive regression: a lot above florist demand settles only up to capacity, the remainder takes the published fallback/diversion, and headroom is visible before booking the cutter.
- Negative regression: a buyer cannot invent unlimited demand through a tool argument; a rejected lot posts no cash.

---

## CF-10 — Medium — Flower stand state is not observable

**Finding.** `src/farmbench/engine/observe-views.ts#projectFieldBlocks:1589` publishes
`crop.id`, `stage`, GDD progress (`:1624`) and a near-maturity flag (`:1699`), but no cut
number, next-bloom date, bunch outlook, grade outlook or flower enabling tool.
`tools/registry/observability.ts#getFieldStatus:399` is the registered read path.
`engine/observe-alerts.ts#noticeEnablingTool:2309` maps alert codes to tools but no flower
code exists. An agent cannot see whether the stand is lagging toward cut 3 or whether rain
threatens open blooms.

**Exact fix.** Extend `FieldObservation`/`projectFieldBlocks` with `cutNumber`, `cutsRemaining`,
`gddToNextCut`, `predictedNextBloomDay`, `bunchOutlook`, `gradeOutlook` and
`enablingTool:'cut_flowers'`, and add a flower-specific alert in `observe-alerts.ts` keyed by
the new cut state.

- Positive regression: a stand approaching cut 3 shows cut 3, a predicted bloom date and the cutter enabling tool.
- Negative regression: a failed or retired stand shows no cut enabling tool and no phantom next bloom.

---

## CF-11 — Medium — Weather on open blooms does not reach flower grade

**Finding.** `src/farmbench/engine/yield.ts#WATER_STRESS_KY:190-204` has no flower group and
`waterStressCropIdFor` (`:209-229`) returns `undefined` for flower ids.
`src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor:638` is keyed by existing
crop ids. `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay:714` grades only
the specialty crops it knows; rain-on-windrow damage lives in `engine/forage.ts#advanceCuring`.
Nothing in current source models rain/hail/wind damage to open blooms or petal shatter for a
cut-flower stand, so a storm before a cut cannot visibly downgrade the lot.

**Exact fix.** Add flower groups to `WATER_STRESS_KY`/`waterStressCropIdFor`, add flower
entries to `floweringHeatYieldFactor` (`timing-curves.ts:638`) and `floweringHeatGroup` (`crop-zones.ts:1201`), and add a persisted
`bloomDamage` accumulator in `agronomy.ts` consumed by a flower branch of
`crop-quality.ts#harvestQualityOverlay` so rain/hail/wind/heat lowers the stamped florist
grade at settlement.

- Positive regression: a rain/hail event during `flowering` lowers the next cut's grade and settled bunch price.
- Negative regression: a dry, cool bloom window leaves the grade unchanged; existing crop weather outcomes are bit-identical.

---

## CF-12 — Low — Design docs contain no flower entity (CA)

**Finding (CA).** `lat.md/plan-prompts.md:9` states that the 15 crop prompts cover every
catalog crop; a full-text read of all non-test `lat.md/*.md`, root `README.md` and
`CHANGELOG.md` returned **zero** occurrences of `cut flower`, `sunflower_flowers`,
`bunch`, `florist` or `flower seed`. The current implementation map therefore documents no
flower loop, even though `lat.md/plan-prompts.md:55` explicitly instructs auditors to retain
missing-source citations and record absences as findings.

**Exact fix.** After implementation, add a `lat.md/crops.md#Flower enterprise` section
linking the new catalog row, per-cut stand, flower cutter, cooler and florist settlement
symbols, and update `lat.md/plan-prompts.md:9` to count the new crop prompts. Do not edit
`lat.md/` as part of this audit.

- Positive regression: the design map names each live flower symbol and `lat check` passes.
- Negative regression: removing an implementation symbol leaves its doc link failing validation, so drift is caught.

---

## Non-findings (verified live for generic crops; not flower loops)

These have live callers and are **not** defects in themselves, but each is **unreachable for
`cut_flowers`**: `settledLotPriceCents`, `GRADE_DISCOUNTS` (grain grades),
`qualityAdjustedPriceCents`, `CONTRACT_FALLBACK_FACTOR`, `contractSettlementMode`,
`advanceStoredCropQuality` (produce branch), `produceHoldingLoss`,
`storageCapacityAvailable`, `gddForDay`, `stageForGdd`, `predictedFloweringDayFor`,
`STAGE_GDD_FRACTIONS`, `PLANTING_SLOPES`, `finalPlantingCoverage`,
`FINAL_PLANTING_VOID_FACTOR`, `WATER_STRESS_KY`, `waterStressCropIdFor`,
`nitrogenStressFactor`, `cumulativeBetaUptake`, `applyCropNutrientUptake`,
`rotationPathogenPressure`, `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason`,
`buildObservation`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`,
`assertStateInvariants`, `lienSaleGuard`, `runTick`. The defect is the missing flower
binding, not the helper.
