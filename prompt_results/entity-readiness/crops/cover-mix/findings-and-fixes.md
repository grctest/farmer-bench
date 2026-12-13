# Cover-mix findings and fixes

All findings are **source-verified** in the current tree unless marked. No runtime probe was performed. Each fix names the exact file/symbol and proposes one positive and one negative regression scenario.

## CM-01 (Critical) — Cover biomass can be baled and sold as hay

- **Where:** `src/farmbench/engine/forage.ts#FORAGE_CROPS.cover_mix` (line ~95), `#forageSourceMatches`, `#beginForageCut`, `#baleForage` (inventory row `productId: 'hay'`, `valueCents`), `src/farmbench/tools/registry/markets.ts` `sell_forage`, `src/farmbench/catalog/data/products/feed.json` (`hay`, 18¢/kg).
- **Why:** The only `harvestToInventory` choke point refuses `cover_crop` (`src/farmbench/engine/harvest.ts#harvestToInventory` ~813), but the forage baler builds its own hay inventory row, so an unsellable-by-design crop can be sold for cash *and* earn the service credit.
- **Fix:** In `forage.ts`, exclude `cover_mix` from `FORAGE_CROPS` (or gate `forageSourceMatches`/`beginForageCut` on handling class `cover_crop`), and add a provenance check in `sell_forage` (`markets.ts`) refusing hay lots whose `storageQuality.cropId` is `cover_mix`. Keep `COVER_FORAGE_STANDS` for alfalfa-adjacent legume cuts only if intended.
- **Positive regression:** `manage_forage{mow_forage, cropId:'cover_mix'}` returns `NO_FORAGE_STAND`/`UNSUPPORTED_CROP`; no hay lot is created; the service credit still posts on `terminate_cover`.
- **Negative regression:** a genuine alfalfa cut still mows, bales and sells as hay with unchanged prices.

## CM-02 (High) — `terminate_intercrop` banks a flat N credit and no service credit

- **Where:** `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES.cover_mix` (`nitrogenCreditKgHa: 43`), `#terminateIntercrop` (~459); no `SOIL_SERVICE_CREDIT_MEMO` caller outside `src/farmbench/engine/crop-operations.ts`.
- **Why:** The interseed seam is the documented cover path, but it neither scales N to biomass nor posts the 5,000¢/ac service credit, so the same crop pays differently depending on which seam the agent used.
- **Fix:** Route `terminateIntercrop` through the same credit authority as `applyCoverTermination` (share a helper in `crop-operations.ts`), and derive N from `field.forageKgHa` instead of the profile constant.
- **Positive regression:** interseeding the blend then terminating 60 days later posts one service credit and a biomass-proportional N credit identical to the `terminate_cover` path.
- **Negative regression:** terminating a 31-day-old intercrop with tiny biomass still gets the service credit once (documented 5,000¢/ac ecological value) but a proportionally small N credit; a second termination in the same field-year posts nothing.

## CM-03 (High) — Service credit is granted in full regardless of biomass, stand age or failure

- **Where:** `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (~1520-1558): posting condition is `isCoverMix && COVER_MIX_SERVICE_CREDIT_CENTS_AC > 0 && !coverCreditAlreadyPosted`.
- **Why:** The prompt's contract is that failure paths (winterkill, poor biomass, late termination) reduce the service/N credit. In source, a stand terminated the day after planting, or a failed stand, still receives the full acre credit. Combined with the zero seed fallback (CM-08) this is a direct money mint.
- **Fix:** Scale or gate the service credit on `biomassFraction` (e.g. require a minimum biomass fraction or multiply by it) inside `applyCoverTermination`, and refuse the credit when `stand.stage === 'failed'` unless a documented salvage share is intended.
- **Positive regression:** terminate at full biomass → 5,000¢/ac; terminate at 5% biomass → proportionally reduced credit; failed stand → no service credit.
- **Negative regression:** a normal spring termination at ≥ 50% biomass keeps the full catalog credit and posts exactly once.

## CM-04 (High) — Zoned termination posts no service credit and loses the N credit across the year boundary

- **Where:** `src/farmbench/engine/crop-zone-commit.ts` `terminate_cover` case (~1254) → `src/farmbench/engine/crop-zones.ts#terminateZoneCover` (`yearIndex: zone.plantingYear`); `src/farmbench/engine/crop-operations.ts#zonedCoverTerminationNitrogenKgHa` (`entry.yearIndex === clock.yearIndex`); `src/farmbench/engine/scheduler/index.ts` (~2600-2650) skips whole-field completion for zoned D/E ops.
- **Why:** On a zoned field the only termination effect is removing the zone stand; neither the 5,000¢ credit nor the 38 lb/ac N is applied. The follow-up N lookup can only match if termination happens in the planting year, which a Sept-planted / spring-terminated cover never does.
- **Fix:** Have the zone-commit path call the same credit helper as `applyCoverTermination` (service credit guarded by the field-year watermark, N from zone biomass), and key `priorCropHistory` entries by termination year.
- **Positive regression:** zoned cover terminated in spring year 1 posts the service credit once and a biomass-scaled N credit to the field soil.
- **Negative regression:** terminating a second cover on the same field in the same year posts no second service credit.

## CM-05 (Medium) — `plant_intercrop` grants the full cover biomass at planting

- **Where:** `src/farmbench/engine/intercropping.ts#plantIntercrop` (~190-200): `forageKgHa = (field.forageKgHa ?? 0) + profile.forageKgHa` with `profile.forageKgHa = COVER_MIX_FULL_BIOMASS_KG_HA (6178)`.
- **Why:** The N credit and grazeable forage appear instantly, not from grown biomass, so the 30-day termination age is the only real constraint.
- **Fix:** Seed `forageKgHa` at an establishment fraction (or 0) and grow it from stand GDD in the agronomy pass, mirroring `coverMixBiomassKgHa`.
- **Positive regression:** immediately after planting, `get_intercrop_status.forageKgHa` is small; after 60 days it approaches the full biomass.
- **Negative regression:** grazing before any growth is refused by the 800 kg/ha floor.

## CM-06 (Medium) — `serviceCreditPostedYearIndex` is written and displayed but never read by the guard

- **Where:** written at `src/farmbench/engine/crop-operations.ts` (~1552), read only for display at `src/farmbench/tools/registry/observability.ts` (~1157-1162); the guard uses `hasHistoryRecordForCropYear` on `fieldHistory`.
- **Why:** Two sources of truth for "already posted"; the watermark can drift from the ledger guard (e.g. history pruning), and the agent sees a watermark that may not reflect the guard.
- **Fix:** Make the guard read `field.serviceCreditPostedYearIndex` (or delete the watermark and expose the history-derived status), keeping one authority.
- **Positive regression:** after one termination the watermark shows the year and a second termination in that year is refused using the same field.
- **Negative regression:** a field with a pruned history but a stored watermark still cannot double-post.

## CM-07 (Medium) — Grazing seam is unreachable for a no-herd persona

- **Where:** `src/farmbench/tools/registry/intercropping.ts` (line 53): `available: state => state.livestock.length > 0`, `prerequisite: 'livestock'`; `src/farmbench/engine/intercropping.ts#grazeCoverCrop` also refuses without a herd.
- **Why:** The prompt's persona does not run livestock, so the documented grazing alternative cannot be exercised; only termination remains.
- **Fix:** Either provide a no-herd grazing alternative (e.g. custom grazier contractor that consumes forage for a fee) or document the exclusion in the catalog bulletin so the agent is not told grazing is an alternative it can use.
- **Positive regression:** a no-herd farm sees `graze_cover_crop` either available through a contractor or explicitly marked unavailable with the enabling tool `buy_livestock`.
- **Negative regression:** with livestock present, grazing still works and respects the paddock rest interval.

## CM-08 (Medium) — Planting the cover charges zero seed expense when no seed inventory exists

- **Where:** `src/farmbench/tools/registry-work-order-planting.ts` (~2035) → `src/farmbench/engine/crop-valuation.ts#provisionalCropSeedCostCents` (annual yield × reference price × acres × population × 10%). Both yield and price are null for cover_mix, so the fallback is 0¢.
- **Why:** The agent can plant the blend for free unless it voluntarily buys `seed-cover_mix`, which biases every economics comparison.
- **Fix:** Fall back to the catalog seed rate × seed SKU price (93 lb/ac × 95¢/lb) for crops whose yield/price are null but whose seed SKU exists, in `registry-work-order-planting.ts` / `crop-valuation.ts`.
- **Positive regression:** planting 40 ac without seed inventory posts 40 × 93 × 95¢ seed expense.
- **Negative regression:** with bought seed inventory the lot value is consumed exactly once (no double charge).

## CM-09 (Low) — Soil-temperature gate is 4 °C, not the 0 °C GDD base

- **Where:** `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.cover_mix` (`minSoilTempC: 4`, lines 142-149) vs `cover_mix.json` `gdd.base_c: 0`.
- **Why:** Documentation says the establishment gate is the 0 °C base; source uses a 4 °C practical gate.
- **Fix:** Either set `minSoilTempC: 0` or document the 4 °C establishment gate in the catalog/guide. Prefer documenting, since 4 °C is agronomically sensible.

## CM-10 (Low) — Termination window is a duplicated literal and is not enforced

- **Where:** `src/farmbench/tools/registry/observability.ts` (~1145-1150), `src/farmbench/engine/observe-views.ts` (~2855-2861), guide bulletin; no gate in `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder`.
- **Why:** Three copies of `{season:'spring', startDay:60, endDay:151}` can drift, and the published window does not constrain the action.
- **Fix:** Derive the window from one exported constant (or catalog `harvest.season`) and, if the window is meant to be binding, gate the work order with an advisory warning at minimum.

## CM-11 (Medium) — Rotation +2% / weed −0.05 carry is a flat flag, not biomass-attributable

- **Where:** `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (line 666, `last === 'cover_mix'`), `#rotationWeedPressure` (line 1727, `legumeBefore`).
- **Why:** A 3-day cover and a full season earn the same successor credit, so the agent's biomass decisions do not change the carry.
- **Fix:** Read the stored cover history row's N-credit/yield figure (already written as `yieldPerAcre`) and scale the credit by biomass fraction.
- **Positive regression:** full stand → +2% / −0.05; 10% stand → ~+0.2% / −0.005.
- **Negative regression:** a cover followed by canola still gets no +2% (canola is ineligible).

## CM-12 (Medium) — Residue-fate helpers have no caller

- **Where:** `src/farmbench/engine/soil.ts#ResidueFate`, `#residueFateNitrogenCreditKgHa`, `#residueFateWeedSeedbankFactor`, consumed by `#residueFateCreditForBiomass`; `src/farmbench/engine/crop-operations.ts#applyCoverTermination` accepts an optional `residueFate` but no tool threads it.
- **Why:** "Removed residue forfeits the N credit and suppression" is documented but not exercisable.
- **Fix:** Add a `residueFate` argument to the terminate work-order tool schema and pass it through `applyFieldOperationCompletion`.
- **Positive regression:** `residueFate:'removed'` → zero N credit and no seedbank suppression, residue mass not added.
- **Negative regression:** default `returned` keeps today's credit bit-identical.
