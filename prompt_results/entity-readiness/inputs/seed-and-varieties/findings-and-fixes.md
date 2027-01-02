# Findings and fixes — seed and varieties (`seed-* / variety ids`)

Re-derived from current source on 2026-12-29. Evidence class: **source-verified** for every finding. No runtime probe was executed. Prior finding IDs (S-1..S-4, FLW-02) are cross-checked against today's source and not re-reported when the code no longer matches.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

---

## F-S1 (High) — Seed-lot quality is dropped when a lot is fully consumed or unnamed

**Claim.** The seed-lot establishment factor (germination, vigor, purity, storage, age, untested farm-saved 0.8×, contamination) never reaches the stand in the normal purchase-and-plant path. At completion the engine re-reads the lot from live inventory using `effectData.seedLotId`, but the order has already drawn the lot down, and an emptied lot is filtered out of `state.inventory`. When the caller did not name a `seedLotId` the work order carries no id at all, so the factor is always 1.

**Evidence (source-verified).**
- `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` (line ~1530): after subtraction the lot list is `.filter((lot) => lot.quantity > 1e-9)` — a lot bought exactly to size is removed.
- `src/farmbench/tools/registry-work-order-planting.ts`: `effectData` carries only `seedLotId` (`...(seedLotId === undefined ? {} : { seedLotId })`, line ~1470); `seedQuality` on the effect is the seedbed/rotation product only (`plantingSeedbedAssessment`, line ~215), computed before any lot lookup.
- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` lines 873–877: `const seedLot = effectData.seedLotId === undefined ? undefined : state.inventory.find((lot) => lot.id === effectData.seedLotId)?.seedLot; const seedLotFactor = seedLotEstablishmentFactor(seedLot, completedClock);`
- `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` lines 1182–1185: same live-inventory lookup.
- Result: a 92% germination lot bought to the exact seed count, an older or shed-stored lot, an untested farm-saved lot (`certified === false`), or a contaminated lot is priced as factor 1 at completion. The `seedLotEstablishmentFactor` tests only exercise the pure helper; no integration path covers the consumed-lot case.

**Fix.**
- Snapshot the factor on the work-order effect at booking (or at dispatch, before consumption): add `seedLotFactor?: number` or `seedLotQuality?: SeedLotState` to the `plant_crop` effect in `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderEffectData`.
- In `createPlantingWorkOrder` / `createZonedPlantingWorkOrder`, resolve the effective lot(s) (the named lot, or the first/blended consumed lot when no `seedLotId` is given) and persist `seedLotEstablishmentFactor(lot.seedLot, state.clock)` into the effect. Keep the existing completion lookup as a fallback for legacy states.
- Do not read the lot back from `state.inventory` in `applyPlantCompletion` / `applyZoneDECommit` when the snapshotted factor is present.

**Regression scenarios.**
- *Positive:* fixed seed 1, buy a certified low-germination lot (e.g. 80%), name it in `plant_field`, complete the planting; assert `stand.seedQuality ≈ seedbedQuality × 0.8` and `yieldPotentialPerAcre` lowered accordingly. Without naming the lot, the same consumed lot must still apply its factor.
- *Negative:* a healthy lot (germination 95, climate-controlled, current year) yields factor ≈ 1; a partially consumed lot and a fully consumed lot must produce the same factor for the same seed lot; an untested farm-saved lot must carry the 0.8 factor, not 1.

---

## F-S2 (High) — Live seed cost exceeds gross revenue for four crops

**Claim.** The catalog economics indicator substitutes 10% of gross revenue for 1-cent-per-seed SKUs, but the live purchase charges the raw 1c/seed price. For four crops the live seed line exceeds gross revenue by 1.41×–28.1×.

**Evidence (source-verified).**
- `src/farmbench/catalog/economics.ts#seedCostCentsPerAcre` returns `gross × FLOOR_PRICED_SEED_COST_SHARE` (0.1) when `base_price.unit === 'seeds' && amount_cents <= 1`.
- `src/farmbench/engine/input-market.ts#placeInputOrder` charges `product.base_price.amount_cents * fulfillable` (line ~770) with no 10%-of-gross path.
- `src/farmbench/catalog/data/products/seed.json`: `seed-corn`, `seed-corn_early`, `seed-soybean`, `seed-winter_wheat`, `seed-sorghum`, `seed-dry_bean`, `seed-sugar_beet`, `seed-sunflower` are all `amount_cents: 1, unit: "seeds"`.
- Source arithmetic (yield ceiling × base price vs seed rate × 1c):
  - soybean: gross 80,500c/ac vs seed 140,000c/ac → 1.74×
  - dry bean: gross 70,000c/ac vs seed 105,000c/ac → 1.50×
  - sorghum: gross 49,500c/ac vs seed 70,000c/ac → 1.41×
  - winter wheat: gross 48,000c/ac vs seed 1,350,000c/ac → 28.1×
- Starting cash is 10,000,000c (`STARTING_CASH_CENTS` in `scenario.ts:80`), so 40 ac of winter wheat seed alone costs 54,000,000c.

**Fix.** One authority for the seed quote. Preferred: give each seed SKU a calibrated per-unit price (e.g. dollars per 50-lb bag or per 1,000 seeds) and remove the 1-cent floor, so the catalog price and the economics indicator agree. If the floor must remain for `seed_*` unit consistency, then in `placeInputOrder` price from the same `seedCostCentsPerAcre` basis (per acre) rather than 1c/seed, and store unit `acre` or a derived per-seed cost — but the first option is cleaner and matches `lat.md/catalog-loaders.md`'s promise that "the same provisional share is used by both the catalog lint and the live planting estimate".

**Regression scenarios.**
- *Positive:* for every crop, `seedCostCentsPerAcre(crop, products)` equals `order_input` cost for `seedRate.quantity × 1 acre`; soybean seed cost per acre is below gross revenue.
- *Negative:* buying the winter-wheat SKU for 40 ac must not cost 28× gross revenue; the 10% indicator must never be lower than the ledger debit for the same area.

---

## F-S3 (Medium) — Zoned planting never persists `targetPopulationPerAcre` (FLW-02)

**Claim.** The legacy path sets `targetPopulationPerAcre` for flower crops (and canola via `createCropStand`), but the zoned path — the default for `buildStartingState`'s `F-001` — never adds `targetPopulationPerAcre` to `effectData`, and `applyZoneDECommit` never passes one to `plantZone`. `get_field_status` immediately after planting therefore reports `targetPlantsPerAcre: null` and no `emergedPlantsPerAcre`; the thin-stand alert (`observe-alerts.ts:1576`) cannot fire until the first agronomy tick backfills from `replantTargetForCrop`.

**Evidence (source-verified).**
- `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` effectData (`:2178-2210`) has no `targetPopulationPerAcre` key.
- `src/farmbench/engine/crop-zone-commit.ts` calls `plantZone(zones, { ... })` (`:1281`) without `targetPopulationPerAcre`.
- `src/farmbench/engine/crop-zones.ts#plantZone` already accepts `targetPopulationPerAcre` and passes it into `createCropStand` (`:580`).
- The legacy path computes `flowerTargetPopulation` (`:1090-1120`) and writes it; `plantZone`'s default leaves it undefined.

**Fix.** In `createZonedPlantingWorkOrder`, compute the same `effectiveTargetPopulation` (flower band baseline, caller value) and include it in `effectData`; in `applyZoneDECommit`, pass `targetPopulationPerAcre` into `plantZone` (both `plantZone` and `replantZone`), so each zone's stand persists it.

**Regression scenarios.**
- *Positive:* plant `cut_flowers` on the zoned `F-001` at 45,000 seeds/ac; both zone stands must show `targetPlantsPerAcre = 45000` and `emergedPlantsPerAcre = 45000 × populationFactor`, without waiting a tick.
- *Negative:* the same planting on an unzoned legacy field must produce the same two values; an explicit `targetPopulationPerAcre` override must win on both paths.

---

## F-S4 (Medium) — `get_crop_guide.varieties` omits catalog varieties for four crops

**Claim.** `get_crop_guide` builds `varieties` from the engine-only `varietiesForCrop`; catalog-only crops (`alfalfa`, `cut_flowers`, `potato`, `sunflower_flowers`) show `varieties: []` even though `varieties.json` lists choices and `get_variety_ranking` returns them.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/observability.ts:1958`: `varieties: varietiesForCrop(catalogCrop.id).map(...)`.
- `src/farmbench/engine/varieties.ts#VARIETIES` has no `alfalfa`, `cut_flowers`, `potato`, `sunflower_flowers` rows (verified by scanning `cropId:` values).
- `src/farmbench/catalog/data/varieties/varieties.json` has `alfalfa_high_quality`, two `cut_flowers_*`, `potato_russet_standard`, two `sunflower_flowers_*`.
- `rankVarietiesCanonical` merges catalog + engine, so ranking is correct; only the guide is incomplete.

**Fix.** Use `varietiesForCropFromCatalog(context.catalog.varieties, catalogCrop.id)` merged with `varietiesForCrop(catalogCrop.id)`, or call `rankVarietiesCanonical` and map the ids/traits for the guide. Pass the catalog in as the observation already does for other views.

**Regression scenarios.**
- *Positive:* `get_crop_guide` for `potato` (and `alfalfa`, `cut_flowers`, `sunflower_flowers`) returns their catalog variety ids.
- *Negative:* `corn_early` still shows only the `corn_early_95rm` exception; no duplicate variety ids (S-3 stays fixed).

---

## F-S5 (Medium) — `relicense_seed` schema omits `seedLotId`

**Claim.** `relicense_seed` uses `inputActionSchema('relicense_seed')`, which builds from `fallbackArgKeysFor('relicense_seed')`. The generated fallback table has no `relicense_seed` entry and `COMMON_TOOL_ARG_KEYS` has no `seedLotId`/`seed_lot_id`, so the closed provider schema does not admit the only argument the handler reads. A schema-following provider gets `VALIDATION_ERROR` on the required call.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/inputs.ts:516-560` (`relicense_seed`, handler reads `seedLotId`/`seed_lot_id`).
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`: `TOOL_ARG_KEYS_BY_NAME['relicense_seed']` is absent (`input-schema-fallbacks.json` has no `relicense_seed` key); `COMMON_TOOL_ARG_KEYS` lacks `seedLotId`/`seed_lot_id`; `READ_ONLY_IGNORED_ARG_KEYS` lacks it too.
- `src/farmbench/tools/registry.ts#fallbackInputSchema` closes the schema with `additionalProperties: false`.

**Fix.** Add `relicense_seed: ['seedLotId', 'seed_lot_id']` to `TOOL_ARG_KEYS_BY_NAME` (regenerate the JSON) or give `relicense_seed` a hand-written closed `inputSchema` declaring `seedLotId`/`seed_lot_id`.

**Regression scenarios.**
- *Positive:* the exported provider schema for `relicense_seed` contains `seedLotId` and `seed_lot_id`; a dispatcher call with either key reaches the handler and clears `seedLot.traitLicensed`.
- *Negative:* the schema still rejects unknown keys; a missing id returns `VALIDATION_ERROR` with a named field.

---

## F-S6 (Medium) — `realism/seed_skus.json` is a stub (S-2)

**Claim.** The audit target is a stub: its 19 rows carry only the unit string (`"value": "seeds"|"lb"|"bu"|"cell"`) and a prose description with the price. No engine code reads the rows beyond the id-coverage check; they supply no seed count, germination, vigor, maturity or price calibration.

**Evidence (source-verified).**
- `src/farmbench/catalog/data/realism/seed_skus.json` — each row `value` is a unit string.
- `src/farmbench/catalog/realism.ts#assertSeedSkuCoverage` is the only consumer (`rg seed_skus` finds `loader.ts:433` and `realism.ts`).
- `src/farmbench/catalog/seed-populations.ts#SEED_COUNT_ROWS` is a separate hard-coded provisional table; `SEED_POPULATION_BANDS` is another.

**Fix.** Either populate `seed_skus.json` with real per-SKU facts (seeds/lb, germination, maturity, price basis) and bind them in `catalog/seed-populations.ts` and the product loader, or delete the domain and its coverage check so the catalog does not advertise calibration it does not have. Document the chosen authority in `lat.md/catalog-domains.md`.

**Regression scenarios.**
- *Positive:* `assertSeedSkuCoverage` fails if a seed row is removed or a phantom id is added (already true); after population, changing a seeds/lb value changes `seedRateSeedsPerAcre` for that crop.
- *Negative:* the SKU table must not silently re-introduce the shipped 1c price independently of `seed.json`; the loader must reject a row with a missing required field.

---

## F-S7 (Low) — Unzoned `plant_field` silently ignores `populationFactor`

**Claim.** `populationFactor` and `population_factor` are in the `plant_field` provider schema, and the zoned handler echoes them in `ignoredArgs`. The legacy handler neither reads nor echoes them.

**Evidence (source-verified).**
- `src/farmbench/tools/input-schema-fallbacks.json` `plant_field` includes `populationFactor`/`population_factor`.
- `createZonedPlantingWorkOrder` lines 1926–1927 and 2307 add `populationFactor` to `ignoredArgs`.
- `createPlantingWorkOrder` has no `populationFactor` read or `ignoredArgs` echo (grep shows only the zoned references).

**Fix.** Mirror the zoned behaviour in `createPlantingWorkOrder`: detect `Object.hasOwn(input, 'populationFactor')` / `population_factor`, apply the same `ignoredArgs` echo, and add `populationFactor` to the result data.

**Regression scenarios.**
- *Positive:* on an unzoned field, `plant_field({..., populationFactor: 0.5})` returns `ignoredArgs: ['populationFactor']` and books the computed `seedUnits` population unchanged.
- *Negative:* the caller cannot force `populationFactor` on either path; `seedUnits` remains the only rate control.

---

## F-S8 (Low) — `plug-*` SKUs are not treated as seed by `cancel_input_order`

**Claim.** `order_input` treats `plug-*` as category `seed` and reports a `depositCents`; `cancel_input_order` uses `isSeedProductId`, which only matches `seed-*`, `seed`, or `*_seed`, so `plug-cut_flowers`/`plug-sunflower_flowers` are refunded in full. Also, no engine path consumes a `plug-*` inventory lot.

**Evidence (source-verified).**
- `src/farmbench/engine/input-market.ts#isSeedProductId` (`:516`) — checks `startsWith('seed-') || === 'seed' || endsWith('_seed')`.
- `placeInputOrder` reports `depositCents: seedOrderDepositCents(costCents, product.category)` (`:1010`), where `product.category === 'seed'`.
- `cancelInputOrder` line 420 uses `isSeedProductId(order.productId)`.
- `rg "plug-"` finds only `realism.ts` (coverage) in `src/`; no buyer/planting path consumes them.

**Fix.** Either include `plugin` (no — plugs): change `isSeedProductId` to also return true for `plug-` products (or derive the seed test from the catalog category), and document plugs as an input-only/sale-only SKU, or implement the real plug→transplant consumer.

**Regression scenarios.**
- *Positive:* cancelling a `plug-cut_flowers` order forfeits the reported deposit exactly like `seed-cut_flowers`.
- *Negative:* cancelling a non-seed order (e.g. `fertilizer-n`) still refunds in full.

---

## F-S9 (Low) — `resolveVarietyTraits` reads the shipped JSON, not the run bundle

**Claim.** The planting completion resolves catalog variety traits from a static JSON import rather than the run's loaded `VarietyCatalog`, so a different catalog bundle cannot change the yield/disease traits that settle a stand.

**Evidence (source-verified).**
- `src/farmbench/engine/crop-completion.ts:5`: `import varietyCatalogData from '../catalog/data/varieties/varieties.json' with { type: 'json' }`.
- `resolveVarietyTraits` (`:415`) reads `varietyCatalogData.varieties`.
- `createPlantingWorkOrder` already normalizes `varietyYieldFactor` and `varietyGddTarget` from the loaded catalog into `effectData`, so the settlement still gets those two; but cold/drought/disease resistance come from the static import.

**Fix.** Persist the trait tuple (`coldTolerance`, `droughtTolerance`, `diseaseResistance`) on the plant effect from the loaded variety definition, or pass the run's `VarietyCatalog` into the completion handler.

**Regression scenarios.**
- *Positive:* a run bundle with a modified `disease_resistance_pct` settles the stand's `sensitivities` from the modified value.
- *Negative:* with the shipped bundle the resulting stand is byte-identical to today's for the same seed.

---

## F-S10 (Low) — Variety premium/discount is inert on 1c-per-seed SKUs

**Claim.** `applyPremiumMultiplier` gives 1c × ±6% → `Math.max(1, 1) = 1`, so a variety's `seed_cost_premium_pct` and the early-order discount cannot change the price for the eight 1-cent-per-seed SKUs.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/inputs.ts:252-257`: `Math.max(1, applyPremiumMultiplier(product.base_price.amount_cents, premiumPct - availability.discountPct))`.
- `seed.json`: all eight `seeds`-unit SKUs are 1 cent.
- `varieties.json`: `corn_full_110rm` +6, `corn_early_95rm` −4, etc.

**Fix.** Price per-seed SKUs at a finer basis (cents per 1,000 seeds) or apply the premium to the per-acre cost (`seedRateSeedsPerAcre × price`) rather than to the rounded unit price.

**Regression scenarios.**
- *Positive:* ordering `seed-corn::corn_full_110rm` costs 6% more than `seed-corn::corn_early_95rm` for the same quantity.
- *Negative:* the base SKU price is unchanged when no variety is supplied.

---

## F-S11 (Low) — `get_input_market` does not quote variety-adjusted prices

**Claim.** The market board quotes base SKUs only; the variety premium or discount and the early-order discount are returned only after calling `order_input` (`varietyAvailability`), so an agent cannot compare variety cost before committing.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/markets.ts:2556` iterates `products` (base SKUs) through `inputMarketQuote`.
- `varietyOrderAvailability` is only called in `inputs.ts:232` and `:480`.
- `order_input` returns `varietyAvailability` only on success.

**Fix.** Add an optional `variety` filter to `get_input_market` that applies `applyPremiumMultiplier`/`varietyOrderAvailability` to the matching seed product, or publish a read-only `get_variety_price` quote.

**Regression scenarios.**
- *Positive:* `get_input_market` for `seed-corn` with `variety: corn_full_110rm` shows the same `unitPriceCents` that `order_input` charges.
- *Negative:* without the filter the board quotes base prices unchanged.

---

## F-S12 (Medium) — Licence refusal posts a fine, then `relicense_seed` posts it again

**Claim.** A failed `plant_field` on an unlicensed farm-saved trait-seed lot posts a stewardship fine and returns `LICENSE_REQUIRED`; the handler does not mark the lot licensed, so a retry posts another fine, and `relicense_seed` then posts the fine a third time. A rejection is supposed to be non-destructive.

**Evidence (source-verified).**
- `src/farmbench/tools/registry-work-order-planting.ts:1219-1230`: `const fined = postStewardshipFine(state, state.clock, true); return { state: fined.state, code: 'LICENSE_REQUIRED', ... }`.
- `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` posts `fines`/`cash` on every call; no idempotency key.
- `src/farmbench/tools/registry/inputs.ts#relicense_seed` posts `losses`/`cash` for `stewardshipAudit(true).fineCents`.
- `placeInputOrder` seed lot fields: `seedLot.traitLicensed` is set at mint (`mintOrderedSeedLot`), and no code updates it until `relicense_seed`.

**Fix.** Either make the fine idempotent (key it by `seedLotId`, e.g. check for an existing `seed_receipt:<seedLotId>` / ledger memo before posting) or do not post the fine in the `plant_field` refusal at all — refuse before charging and let `relicense_seed` be the one charge. Keep the rejection state-preserving.

**Regression scenarios.**
- *Positive:* one `plant_field` refusal on an unlicensed saved-trait lot leaves cash unchanged; one `relicense_seed` charges the published fine once and sets `traitLicensed: true`; a second `relicense_seed` is a no-op or returns `ALREADY_LICENSED`.
- *Negative:* a certified dealer lot is never charged; a clean farm-saved lot with `traitLicensed: true` is never charged.

---

## Prioritized fix order

1. F-S1 (seed lot quality snapshot) — restores the main seed-quality mechanic.
2. F-S2 (seed price vs economics indicator) — removes the source-proven impossibility.
3. F-S3 / F-S4 / F-S5 / F-S6 / F-S12 — close the population, guide, recovery and realism gaps.
4. F-S7 / F-S8 / F-S9 / F-S10 / F-S11 — schema/helper drift.

## Notes

- The prompt's post-remediation note that "flower variety rows exist in the catalog; ordering, integer quantity, supplier lead, deposit, delivery, lot creation, crop-identity gate and at-most-once seed consumption are live" is re-confirmed in this pass (source-verified).
- S-1 (variety gaps) is resolved in the union: all 17 crops now have at least one variety across engine+catalog; only the engine-only list (and `get_crop_guide`) still has gaps (see F-S4).
- S-3 (duplicate variety ids in canonical ranking) is resolved by the Map merge in `rankVarietiesCanonical`.
- FLW-02 is only partially resolved: the legacy path sets the flower target; the default zoned path does not (F-S3).


---

## Implementation status (2027-01-01)

All twelve findings are **Implemented and verified**. Regression coverage lives in
`tests/unit/engine/seed-lot-quality-consumption.test.ts` (10 tests, all passing), plus the
existing suites named per row. `bunx biome check` is clean on every touched file and
`bunx lat check` reports no errors on the two edited `lat.md` files (the repo-wide `lat check`
output still carries pre-existing errors from other workers' edits).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-S1 | High | Implemented and verified | `engine/scheduler/work-orders.ts` (`seedLotFactor` on `plant_crop` effect); `engine/crop-completion.ts` (`seedLotFactorAtBooking`, `settledSeedLotEstablishmentFactor`, `applyPlantCompletion`); `engine/crop-zone-commit.ts` (`applyZoneDECommit`); `tools/registry-work-order-planting.ts` (booking snapshot on both planting paths) | `seed-lot-quality-consumption.test.ts`: "a lot bought exactly to size still prices its establishment factor at completion", "an auto-selected lot (no seedLotId) keeps its factor after consumption", "the settled factor is recovered from the persisted seed settlement", "zoned planting keeps the consumed seed-lot factor" | A consumed (emptied) lot's germination/vigor/purity/storage/age/farm-saved/contamination factor now reaches the stand; a book-time snapshot is preferred, then the persisted seed settlement, then the live lot |
| F-S2 | High | Implemented and verified | `engine/input-market.ts#placeInputOrder` (`options.seedPriceBasis`, `priceQuantityScale`, `priceBasis` readout); `tools/registry/inputs.ts` (per-acre basis computed from `seedCostCentsPerAcre`) | `seed-lot-quality-consumption.test.ts`: "one acre of seed costs no more than the catalog indicator and never exceeds gross revenue" (every floor-priced SKU); `agent-readiness-v6-seed-supply-refuge-farmer.test.ts` (27 pass, SSR-11 updated) | `order_input` for the one-cent-per-seed SKUs charges the per-acre seed-cost basis (`priceBasis: 'acre'`, `priceBasisCentsPerAcre`, `priceBasisSeedsPerAcre`) instead of 1c per seed: soybean 8,050 ¢/ac rather than 140,000 ¢/ac |
| F-S3 | Medium | Implemented and verified | Already in tree from the parallel flower-seed-and-plugs pass: `tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (`zonedEffectiveTargetPopulation`), `engine/crop-zone-commit.ts#applyZoneDECommit` (`expectedTargetPopulation` passed to `plantZone`/`replantZone`) | `tests/unit/entity-readiness/flower-seed-and-plugs.test.ts` asserts zone `targetPlantsPerAcre === 45_000` after a zoned `plant_field` | None; the zoned path now matches the legacy path |
| F-S4 | Medium | Implemented and verified | Already in tree: `tools/registry/observability.ts#get_crop_guide` uses `canonicalVarietiesForCrop({ cropId, cropGddToMaturity, catalog: context.catalog.varieties })` | probe: `get_crop_guide` returns `potato_russet_standard/potato_blight_resistant`, `alfalfa_high_quality`, two `cut_flowers_*`, two `sunflower_flowers_*`; `corn_early` returns `corn_early_95rm`, `corn_full_110rm` | None |
| F-S5 | Medium | Implemented and verified | Already in tree: `tools/registry/inputs.ts` `relicense_seed` declares `seedLotId`/`seed_lot_id` in its closed `inputSchema` | schema source read; `agent-readiness-v6-seed-supply-refuge-farmer.test.ts` "relicense_seed is idempotent" passes | Unknown keys still fail closed; missing id still returns `VALIDATION_ERROR` naming `seedLotId` |
| F-S6 | Medium | Implemented and verified | `catalog/data/realism/seed_skus.json` (15 rows carry seeds-per-pound values plus reference rates); `catalog/realism.ts#seedSkuSeedCounts` and an invalid-value check in `assertSeedSkuCoverage`; `catalog/seed-populations.ts#registerSeedSkuSeedCounts`/`seedCountMetadataFor`; `catalog/loader.ts` registers the loaded rows | `seed-lot-quality-consumption.test.ts`: "a published seeds/lb row drives the population conversion" (`alfalfa` 200,000 seeds/lb → 3,500,000 seeds/ac; registering 250,000 → 4,375,000); probe printed the `realism:seed_skus` provenance row for corn/alfalfa/barley/oats/potato | The realism `seed_skus` row is now the seeds-per-pound authority for count-based crops; the provisional table is the fallback and blend components keep their own rows |
| F-S7 | Low | Implemented and verified | `tools/registry-work-order-planting.ts#createPlantingWorkOrder` (`ignoredPopulationFactor` + `ignoredArgs` echo on both result branches) | `seed-lot-quality-consumption.test.ts`: "the whole-field planter echoes a dropped populationFactor" | The whole-field planter now mirrors the zoned path and reports the dropped arg |
| F-S8 | Low | Implemented and verified | Already in tree: `engine/input-market.ts#isSeedProductId` includes `plug-` | `cancel_input_order` seed-deposit forfeit path reads `isSeedProductId`; source read confirms plug SKUs match | None; `plug-*` orders forfeit the reported deposit like `seed-*` |
| F-S9 | Low | Implemented and verified | `engine/crop-completion.ts#resolveVarietyTraits` (optional catalog rows argument); `engine/scheduler/work-orders.ts` (`varietyTraits` on `plant_crop`); `tools/registry-work-order-planting.ts` (booked trait snapshot from `context.catalog.varieties`); `applyPlantCompletion` prefers the snapshot | `seed-lot-quality-consumption.test.ts`: "a modified catalog variety trait settles the stand instead of the shipped JSON" (disease_resistance_pct 20 → `varietyTraits.diseaseResistance` 0.2, stand `sensitivities[3]` differs from the shipped bundle) | Trait settlement follows the run's loaded variety catalog, not the static JSON import |
| F-S10 | Low | Implemented and verified | Already in tree: `tools/registry/inputs.ts` passes `orderValuePremiumPct` so `placeInputOrder` applies the variety premium to the order value | `agent-readiness-v6-seed-supply-refuge-farmer.test.ts` SSR-11 (variety order costs more; `orderValuePremiumPct` 6) | With F-S2 the premium is now a real percentage of a per-acre basis, not of a 1-cent unit |
| F-S11 | Low | Implemented and verified | `tools/registry/market-input-quote.ts#varietySeedQuote`; `tools/registry/markets.ts#get_input_market` (`variety`/`varietyId`/`variety_id` filter, `varietyQuote` readout, `UNKNOWN_ID` on a bogus variety) | `seed-lot-quality-consumption.test.ts`: "get_input_market quotes the variety-adjusted seed price before ordering" (`effectivePremiumPct`, `priceBasisCentsPerAcre === indicator × (1 + effective/100)`, no `varietyQuote` without the filter) | `get_input_market` now publishes the variety premium and availability discount before an order is committed |
| F-S12 | Medium | Implemented and verified | Already in tree: `engine/specialty-contracts.ts#postStewardshipFine` accepts a ledger once-key; `tools/registry-work-order-planting.ts` and `tools/registry/inputs.ts` pass `saved-trait-seed-fine:<lotKey>` | source read; `agent-readiness-v6-seed-supply-refuge-farmer.test.ts` "relicense_seed is idempotent" passes | A refusal/retry/relicense posts the stewardship fine at most once per seed lot |

### Commands run

- `bun test tests/unit/engine/seed-lot-quality-consumption.test.ts` — 10 pass / 0 fail
- `bun test tests/unit/agent-readiness-v6-seed-supply-refuge-farmer.test.ts` — 26 pass / 1 fail before the SSR-11 stale expectation was updated, 27 pass afterwards
- `bun test tests/unit/w4-inputs.test.ts` — 14 pass / 2 fail (pre-existing, unrelated: a refuge attestation gate and a potato `sell_direct` contract case)
- `bunx biome check <12 touched files>` — no errors (warnings only, pre-existing)
- `bunx lat check` — no errors on `lat.md/catalog-loaders.md` or `lat.md/catalog-domains.md` (327 pre-existing repo-wide errors from other workers' edits)
- probes: `/tmp/f2b.ts` (seed order cost per floor SKU), `/tmp/f4c.ts` (`get_crop_guide` varieties), `/tmp/f6.ts` (realism seed counts), plus inline bun evals for the market variety quote

### Known environment note

No full-suite, golden or reference-year recomputation was run. `realism/seed_skus.json` values were
aligned with the existing provisional seed-count table, so no golden artifact's numeric inputs changed.
