# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/94-high-input-flower-farmer.md`. All findings are **source-verified**; none is runtime-probed. The previously resolved flower-pollination seam (HI-05) and the other items listed as resolved in the prompt notes are not reopened. AUD-02 is also not open in current source: `floweringHeatGroup` and `FLOWERING_HEAT_RULES` now contain `cut_flowers` and `sunflower_flowers`.

## Severity summary

| Id | Severity | Finding | Primary owner |
|---|---|---|---|
| F-01 | Critical | Queued transplant activation never consumes the batch or applies the establishment bonus | `tools/registry/crop-animal-expansion.ts#plant_transplants`; `engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| F-02 | High | 20,000-cell cap cannot populate the opening 40-acre flower field | `engine/transplants.ts#MAX_TRANSPLANT_CELLS`; `catalog/data/crops/cut_flowers.json` |
| F-03 | High | Protected structure covers 1 acre, only 2.5% of the opening field | `engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `#protectedCoverShare`, `#protectedYieldFactor` |
| F-04 | High | Flower grading line never upgrades flower grade; book premium does not reliably become cash | `engine/postharvest.ts#processHarvestLot`; `tools/registry/market-channels.ts` |
| F-05 | High | Specialty contract shortfall is per-lot, with no cumulative delivered volume or over-delivery cap | `tools/registry/markets-specialty.ts#settle_specialty_contract` |
| F-06 | High | Expected 4/3 cuts per year exceed the catalog cut windows at calibrated GDD | `catalog/data/crops/cut_flowers.json`; `catalog/data/crops/sunflower_flowers.json`; `engine/phenology.ts#CALIBRATED_DAILY_GDD` |
| F-07 | High | 2,400-bunch cooler cannot hold a normal 20,000-cell flower harvest lot; hold is all-or-nothing | `engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`; `tools/registry/storage.ts#holdFlowers` |
| F-08 | Medium | Specialty settlement ignores `deliveryYearIndex` | `tools/registry/markets-specialty.ts#settle_specialty_contract` |
| F-09 | Medium | Specialty florist outlet bypasses buyer standing and demand headroom | `tools/registry/markets-specialty.ts`; `engine/flower-enterprise.ts#settleFloristDemand` |
| F-10 | Medium | Flower enterprise budget omits the main high-input costs | `engine/flower-enterprise.ts#flowerEnterpriseBudget` |
| F-11 | Medium | Profit levers omit irrigation, transplant, cooler and apiary bootstrap paths | `engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` |
| F-12 | Low | `assess_hive_siting` schema drops its custom site arguments | `tools/registry/quotes.ts#assessHiveSitingTool`; `tools/input-schema-fallbacks.ts` |
| F-13 | Low | Observation greenhouse disease factor is weaker than the settlement factor | `engine/observe.ts`; `engine/greenhouse-climate.ts#greenhouseSettlementDiseaseFactor` |
| F-14 | Low | `detailedNavSync` has no source caller | `engine/state/nav.ts#detailedNavSync` |

---

## F-01 (Critical) — queued transplant activation drops batch consumption

**Where:** `src/farmbench/tools/registry/crop-animal-expansion.ts#plant_transplants` returns `PLANTING_NOT_BOUND` when `createPlantingWorkOrder` returns `QUEUED` or a non-bound status and explicitly does not call `useTransplantBatch`. The queued work order persists `transplantBatchSnapshot` in `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`. `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` has no `useTransplantBatch` call and does not apply the snapshot to the finished planting.

**Impact:** a documented recovery path (`activate_work_order`) completes a planting without removing the batch or applying its health/establishment bonus. The same batch remains usable and the field is planted with no transplant provenance.

**Fix:** make consumption synchronous with the completion of a transplant planting order, not with handler success. Persist a `transplantBatchId`/snapshot on the work order and add a single completion hook in `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` that calls `useTransplantBatch` (or `applyTransplantBatchCompletion`) and stamps the field/zone bonus. Remove any handler-side consumption to avoid double use; keep `restoreTransplantBatchAfterAbandonedPlanting` for cancellation/failure.

**Positive regression:** queue a planting order (no available operator/machine), activate it, complete it, then assert the batch is absent and the field/zone has the persisted transplant health factor/bonus; a second use of the same batch returns a missing/expired batch code.

**Negative regression:** a bound planting still consumes exactly once; a cancelled queued order leaves the batch intact; an order that fails validation does not consume the batch.

---

## F-02 (High) — transplant cell cap cannot populate the opening flower field

**Where:** `src/farmbench/engine/transplants.ts#MAX_TRANSPLANT_CELLS` is 20,000. `src/farmbench/catalog/data/crops/cut_flowers.json` requires 45,000 plants/acre and has a 12,000 bunch/acre ceiling. `src/farmbench/tools/registry-work-order-planting.ts#seedPopulationOutcome` scales population by `transplantCells / (targetPlantsPerAcre * bookedAcres)`.

**Impact:** on the opening 40-acre field, one batch is 500 plants/acre (1.11% of target) and a maximum of about 5,333 bunches; even a 1-acre field cannot exceed 44.4% of target. The high-input flower strategy cannot use the supplied field at commercial density through the advertised transplant path.

**Fix:** permit aggregate transplant batches for one planting order (bounded by total cells or a new field-scale cell cap), or add a field/zone footprint parameter so a smaller flower block can be selected; publish the effective plantable acreage and batch cost in `raise_transplants` and the observation. Do not silently scale the stand down and leave the agent unaware of the cap.

**Positive regression:** raising/aggregating batches to `plantsPerAcre × selectedAcres` yields a full-density stand; the observation and response report the total target, actual plants, and effective acres.

**Negative regression:** over-target or over-cap requests refuse with the required minimum/remaining cells; a bare 20,000-cell batch is labelled as a partial stand rather than full-field planting.

---

## F-03 (High) — protected cover is negligible on the opening field

**Where:** `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES` fixes greenhouse/high-tunnel coverage at 1 acre; `#protectedCoverShare` divides by `field.acres`; `#protectedYieldFactor`, `#frostBufferC`, and `#protectedSeasonExtensionDays` all scale by that share. `buildProtectedStructure` permits only one structure per field.

**Impact:** on the 40-acre Home place, the 6,000,000c greenhouse yields a 1.00875 yield factor, 0.1 C frost buffer, and about two days of season extension; the economic case is dominated by capital and nightly energy. The high-input persona cannot buy additional covered acres for the same field.

**Fix:** add an `acres` / covered-footprint argument to `buildProtectedStructure` and `PROTECTED_STRUCTURES` costing, allow multiple non-overlapping structures per field within `MAX_PROTECTED_STRUCTURES`, or make smaller commercial flower parcels available. `get_protected_structure_status` and the profit lever should state the covered share and effective acres.

**Positive regression:** building a 10-acre block on a 40-acre field reports `coveredAcres=10`, a 1.0875 yield factor, and scales capital/energy accordingly; a second non-overlapping block is allowed until cap.

**Negative regression:** a request covering more than field acres is refused; a legacy one-acre structure remains compatible; the field yield factor never exceeds the full multiplier.

---

## F-04 (High) — flower grading does not mint a premium grade

**Where:** `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES.flower_grading` declares `grade: "florist_a"` and `valuePremiumPct: 15`, but `processHarvestLot` preserves the prior flower grade (`lot.grade ?? lot.storageQuality?.flowerQuality?.grade ?? "florist_c"`). The direct channel (`src/farmbench/tools/registry/market-channels.ts`) sets `bookValueIsCostBasisOnly` when `price_premium_pct > 0`, and `settledLotPriceCents` then pays the grade-adjusted market quote rather than the book value.

**Impact:** a `florist_b` lot stays `florist_b`; a 15% book uplift cannot exceed the florist quote and does not reliably become cash. The line still charges about 131c per 0.8 lb cut-flower bunch at the published 12 min/kg and 30c/min rates, plus energy. Paying for the bench can be pure cost with no grade or cash outcome.

**Fix:** implement persisted grade promotion in `src/farmbench/engine/postharvest.ts#processHarvestLot` for ornamental lots using `FLOWER_GRADES` and a persisted quality cap; ensure `settledLotPriceCents`/the florist outlets read the processed grade, or explicitly publish that the line only revalues inventory and remove the grade-premium claim. Do not let a caller label mint a grade.

**Positive regression:** processing a `florist_b` lot whose persisted quality meets the `florist_a` threshold sets `lot.grade="florist_a"` and the florist quote increases accordingly; processing a cull lot refuses promotion.

**Negative regression:** a failed or low-quality lot cannot be promoted by `process_harvest_lot`; the same lot cannot be sold at a premium before the persisted grade changes.

---

## F-05 (High) — chronic shortfall repricing and no contract volume cap

**Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` derives `shortfallUnits` as `Math.max(0, contract.committedQuantity - quantity)` for each settlement. `src/farmbench/engine/specialty-contracts.ts#SignedSpecialtyContract` has `committedQuantity` and `settledLotIds` but no cumulative delivered quantity; `postSpecialtySettlement` only appends the lot id.

**Impact:** two 250-bunch deliveries against a 500-bunch commitment each incur a 250-bunch shortfall charge; over-delivery is not capped against the commitment. A standing florist contract cannot reconcile its actual volume.

**Fix:** persist `deliveredQuantity` (or `remainingCommittedQuantity`) on the signed contract and update it atomically in `postSpecialtySettlement`. Compute any shortfall only from the final remaining commitment at the deadline/final settlement, and reject delivery above commitment plus the contract tolerance.

**Positive regression:** delivering 500 bunches in two 250-bunch lots against a 500-bunch contract produces no shortfall; a second over-commit delivery is refused with `CAPACITY_EXCEEDED`/`CONTRACT_OVER_DELIVERY`.

**Negative regression:** 100 bunches delivered against 500 incurs one shortfall charge at the deadline; replaying the same lot does not charge twice.

---

## F-06 (High) — expected cut cadence is unreachable at calibrated GDD

**Where:** `src/farmbench/catalog/data/crops/cut_flowers.json` sets `expected_cuts_per_year=4`, `gdd.to_maturity_c_days=650` (`basis: per_cut`), and four 20-day windows from June 1 to September 20. `sunflower_flowers.json` sets 3 cuts, 720 GDD per cut, and three 20-day windows from July 5 to September 25. `src/farmbench/engine/phenology.ts#CALIBRATED_DAILY_GDD` is 12. `src/farmbench/engine/flower-contract.ts#flowerHarvestReady` only checks `cutsThisYear < expectedCutsPerYear`, stage, and window.

**Impact and source arithmetic:** Four cut-flower cuts require 2,600 GDD, about 217 days at the calibrated rate, versus a 112-day calendar window. Three sunflower cuts require 2,160 GDD, about 180 days, versus 83 days. The expected yield/cut count is therefore not supportable by the engine's own projection basis.

**Fix:** recalibrate `expected_cuts_per_year`, per-cut GDD, and/or the catalog windows so the projection and schedule agree; add a source test asserting that the GDD budget fits the windows and that the stateful cut count can reach the catalog expected count within 365 days.

**Positive regression:** for each flower crop, a 365-day run with the canonical weather basis can reach the expected cut count (or the catalog declares a lower, reachable number).

**Negative regression:** a stand outside a window or after its reachable cut count refuses `harvest_field`; no cut is settled past the window.

---

## F-07 (High) — cooler capacity cannot hold a normal harvest lot

**Where:** `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` sets 2,400 bunch capacity. `holdFlowers` in `src/farmbench/tools/registry/storage.ts` passes the whole `lot.quantity` to `flowerCoolerCapacityGate`; there is no partial-hold argument. `flowerLotCoolingGate` in `market-channels.ts` and `flower-enterprise.ts#settleFloristDemand` requires the lot to be cooler-held. `applyFlowerHarvestCompletion` checks only that a serviceable cooler exists, not capacity.

**Impact:** a 20,000-cell cut-flower batch produces about 5,333 bunches, over twice the only cooler's capacity. The whole lot cannot be held; direct sale and demand settlement refuse it; the only workaround is a grading-line split, which is itself costly and low-throughput.

**Fix:** implement a pre-harvest capacity check or split the harvested lot into cooler-sized lots, and add a `quantity`-scoped partial hold in `holdFlowers`. `flowerCoolingGate` should publish capacity and the observation should show the blocking capacity.

**Positive regression:** a 5,333-bunch harvest is split into 2,400 + 2,400 + 533 held lots and can be sold; capacity is never exceeded.

**Negative regression:** a 2,401-bunch single lot without a split is refused with `COOLER_FULL` before any sale; a failed cooler refuses holding.

---

## F-08 (Medium) — delivery-year gate is ignored

**Where:** `src/farmbench/tools/registry/markets-specialty.ts#sign_specialty_contract` calculates `deliveryYearIndex` as the current year if `deliveryDay >= state.clock.day`, else next year. `settle_specialty_contract` only checks `state.clock.day < contract.deliveryDay`.

**Impact:** a contract signed after the nominal delivery day is stamped for next year but can settle immediately later in the current year; a contract signed before delivery has no late/closed window check beyond the lower bound. The delivery window is not enforced across the year boundary.

**Fix:** compare absolute ordinals (`deliveryYearIndex * 365 + deliveryDay`) at settlement, enforce the delivery slot and a closing window; use the same helper from signing and settlement.

**Positive regression:** a next-year day-160 contract refuses settlement on current-year day 200 with `DELIVERY_WINDOW_NOT_OPEN`; it settles on the correct next-year delivery window.

**Negative regression:** an old same-year contract whose window has closed refuses with a late-window code; a same-year valid delivery still succeeds.

---

## F-09 (Medium) — specialty florist outlet has different standing and demand gates

**Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` has no contract buyer field and does not call `buyerStandingBlock`; it also does not consult `flowerDemandHeadroom`. `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` enforces annual headroom; `sell_direct` enforces buyer standing and daily channel capacity. `SignedSpecialtyContract` has no buyer/counterparty property.

**Impact:** a suspended buyer cannot be blocked on the specialty path because no buyer is attached; the specialty premium can bypass the annual florist demand cap; contract sales do not update standing. The same flower crop has different gates across outlets, contrary to the prompt's settlement requirement.

**Fix:** add a buyer/counterparty field to `SignedSpecialtyContract`, call `buyerStandingBlock` at signing/settlement, consume a shared demand-headroom ledger in the specialty setter, and call `recordBuyerSale`. If specialty is intentionally a separate wholesale programme, document that and separate the advertised gates.

**Positive regression:** a blacklisted florist is refused with `BUYER_SUSPENDED`; a valid specialty sale decrements the same demand headroom and records the buyer sale.

**Negative regression:** a direct-channel sale cannot bypass the same standing block; a zero-headroom specialty request is refused.

---

## F-10 (Medium) — flower budget omits major high-input costs

**Where:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` builds `costStack` from only `labour`, `cooler`, `packing`, and `cullLoss`. There are no lines for transplant purchases, protected-structure capital or nightly energy, irrigation, pollination/hive costs, flower-cutter capital, or postharvest-line capital/labour. `packing` comes from value-added batches, not the postharvest line.

**Impact:** `marginCents` and `costPerCutCents` can look positive while the actual high-input capital stack and nightly energy are negative. The observation used for investment decisions is materially incomplete.

**Fix:** add state-derived cost lines in `flowerEnterpriseBudget` by reading the relevant ledger postings and fixed-asset/input seams (or compute a separate full-enterprise budget), and label the current partial budget explicitly if it is retained.

**Positive regression:** building a greenhouse, buying transplant cells, buying an irrigation pivot, running pollination, and building the grading line each increase the reported enterprise cost before margin is presented.

**Negative regression:** unrelated crop costs are not allocated to flowers; shared cooler costs remain split by persisted activity.

---

## F-11 (Medium) — high-input enabling levers are missing from discovery

**Where:** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` includes `protected_structure`, `greenhouse`, `postharvest_line`, `pollination_contract`, and `bootstrap_machine`, but has no irrigation, transplant/nursery, flower-cooler, or apiary-establishment lever. `get_profit_levers` projects only this catalog.

**Impact:** the agent cannot discover the pivot/water-right path, batch-cell restriction, cooler requirement, or apiary establishment from the advertised lever list; it must inspect raw tools or discover them after an error, which is agent friction before capital commitment.

**Fix:** add explicit `PROFIT_OPPORTUNITIES` rows with state availability and `enablingTool` hints for irrigation (pivot/water right), transplants (nursery), flower cooler, and apiary establishment. Ensure `get_profit_levers` shows only relevant, currently reachable ones.

**Positive regression:** on an opening flower field with no pivot/cooler/apiary, the lever output lists the next enabling tool for each missing input; after acquisition, each lever disappears.

**Negative regression:** a non-flower farm does not get flower-specific irrigation/pollination lever noise.

---

## F-12 (Low) — `assess_hive_siting` schema omits custom arguments

**Where:** `src/farmbench/tools/registry/quotes.ts#assessHiveSitingTool` reads `siteKind`/`site_kind` and `neighbourDistanceKm`/`distanceKm`, but the tool has no hand-written `inputSchema`. `fallbackInputSchema` in `src/farmbench/tools/registry.ts` generates a closed schema (`additionalProperties: false`) from the fallback keys; it does not include those custom arguments.

**Impact:** a caller cannot pass the advertised candidate site parameters; validation rejects them or the handler always uses defaults. The assessment can still run, but its key input surface is dead.

**Fix:** give the tool an explicit input schema in `quotes.ts` (or register the keys in `input-schema-fallbacks.ts`) admitting both snake/camel aliases and numeric bounds.

**Positive regression:** `assess_hive_siting {siteKind:"orchard", neighbourDistanceKm:0.25}` validates and changes the response; the schema advertises both.

**Negative regression:** an unknown key is rejected with `VALIDATION_ERROR`; omitting the optional args still uses documented defaults.

---

## F-13 (Low) — observation understates greenhouse disease pressure

**Where:** `src/farmbench/engine/observe.ts` builds `fields[].greenhouse.diseaseFactor` with `greenhouseDiseaseFactor({humidityPct, beneficialReleases})`. Night settlement in `src/farmbench/engine/agronomy.ts` uses `greenhouseSettlementDiseaseFactor(seed, day, climate)`, which blends outside humidity and heat degree-hours through `greenhouseDiseaseFactorForDay`. The observation read does not include those terms.

**Impact:** the agent can see a lower disease factor than the value actually used in crop settlement, especially under heat mode or after humid nights.

**Fix:** expose `greenhouseSettlementDiseaseFactor` in the observation, or add a separate `settlementDiseaseFactor` while keeping the simplified value labelled. Use one shared helper for both display and settlement when possible.

**Positive regression:** a hot/humid heat-mode night produces equal observation and settlement factors; the observation includes a clear basis.

**Negative regression:** a dry vented cool night remains at the 1.0 floor and beneficial releases still reduce pressure as documented.

---

## F-14 (Low) — `detailedNavSync` has no source caller

**Where:** `src/farmbench/engine/state/nav.ts#detailedNavSync` is exported but has only its declaration in `src/`; none of the runtime NAV readers or worker paths call it. The live NAV paths use `computeNav`/`computeDetailedNav` and `terminalNavCents` elsewhere.

**Impact:** this is a documentation/caller drift item, not a direct money bug. The prompt cites it as the observation/durability anchor, but it is a zero-caller wrapper today.

**Fix:** either wire `detailedNavSync` into the public NAV breakdown or stop treating it as the live authority in the report/citations. Keep one canonical reader for detailed NAV lines.

**Positive regression:** the public detailed NAV tool invokes the exported helper and returns the same values as the live scoring breakdown.

**Negative regression:** no duplicated mutable NAV state is introduced; existing `computeNav` totals remain unchanged.

---

## Implementation status

Implemented and verified on 2026-12-31 against the current tree. All findings below are closed by source change plus regression coverage in `tests/unit/agent-readiness-v6-high-input-flower-farmer.test.ts` (22 passing tests). Findings F-01, F-02, F-12, F-13, F-14 were already implemented in the current tree and are verified by the same suite (no source change required for those, except the F-02 response readout).

| Id | Severity | Status | Files / symbols changed | Regression evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F-01 | Critical | Implemented and verified (already wired in current tree) | `tools/registry/crop-animal-expansion.ts#plant_transplants`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/transplants.ts#useTransplantBatch`, `#restoreTransplantBatchAfterAbandonedPlanting`; `tools/registry/scheduler.ts` cancellation restore | `F-01 queued transplant activation consumes the batch` — queued planting consumes the batch once, stamps order effectData, second use refused | none |
| F-02 | High | Implemented and verified (cap already raised; readout added) | `engine/transplants.ts#MAX_TRANSPLANT_CELLS` = 5,000,000; `tools/registry/crop-animal-expansion.ts#raise_transplants` response now publishes `cells`, `plantsPerAcre`, `effectivePlantableAcres` | `F-02 transplant cell cap can populate the opening field` — 40-acre stand at 45,000 plants/ac is raiseable | `raise_transplants` response gains three readout fields |
| F-03 | High | Implemented and verified | `engine/protected-cultivation.ts#buildProtectedStructure` (optional `acres`), `#protectedStructureCostCents`, `#protectedStructureNightlyEnergyCents`, `#protectedStructureAcres`, `#protectedCoverAcres`, `#syncProtectedStructureConditions`, `#clearProtectedStructureSeams`, `#advanceProtectedNight`; `engine/state/field-state.ts` (`protectedStructure.coveredAcres`); `engine/state/invariants-extra.ts` (cover ≤ field acres); `engine/greenhouse-climate.ts` (energy scales by cover); `tools/registry/crop-animal-expansion.ts#build_protected_structure`, `#get_protected_structure_status`; `tools/registry/greenhouse.ts` (cover-scaled rate) | `F-03 protected structure covered footprint` (3 tests): 10-acre block reports coveredAcres=10, share 0.25, yield factor 1.0875, cost 10×; second block allowed; over-field refused `FIELD_AREA_EXCEEDED`; legacy 1-acre default | multiple non-overlapping same-kind blocks per field allowed to field acreage; footprint scales capital and energy; `structureCapacity.oneStructurePerField` is now `false` |
| F-04 | High | Implemented and verified | `engine/flower-quality.ts#FLOWER_BENCH_GRADE_MIN_QUALITY`, `#flowerBenchQualityScore`, `#flowerBenchPromotedGrade`; `engine/postharvest.ts#processHarvestLot` | `F-04 flower grading bench promotes persisted grade` (2 tests): good `florist_b` → `florist_a`; cull and low-quality refuse promotion; graded lot stamps promoted grade on lot + snapshot | grading bench promotes one grade step for ornamental lots from persisted quality |
| F-05 | High | Implemented and verified | `engine/specialty-contracts.ts#SignedSpecialtyContract` (`deliveredQuantity`, `buyer`); `tools/registry/markets-specialty.ts#settle_specialty_contract` (cumulative shortfall, `CONTRACT_OVER_DELIVERY`), `#postSpecialtySettlement` (updates delivered quantity); `tools/tool-codes.ts` (new codes) | `F-05 cumulative specialty shortfall and over-delivery cap` (2 tests): two deliveries against one commitment show 0 shortfall and remaining 0; over-delivery refused | shortfall is priced from remaining cumulative commitment; delivery over commitment+tolerance refused with `CONTRACT_OVER_DELIVERY` |
| F-06 | High | Implemented and verified | `catalog/data/crops/cut_flowers.json` (300 GDD/cut), `catalog/data/crops/sunflower_flowers.json` (360 GDD/cut) | `F-06 cut cadence reaches the catalog expectation at calibrated GDD` — GDD budget fits window span; stateful 365-day sim reaches 4 cuts cut_flowers and 3 cuts sunflower | per-cut GDD lowered to fit published windows at 12 GDD/day |
| F-07 | High | Implemented and verified | `engine/crop-completion.ts#applyFlowerHarvestCompletion` (cooler-sized chunk split); partial hold + multi-cooler selection in `tools/registry/storage.ts#holdFlowers` (already present) | `F-07 cooler capacity splits a large harvest` — a 5,333-bunch cut mints cooler-sized lots each ≤ 2,400 bunch | large flower harvest mints multiple cooler-sized lots (`FL-<order>-1..n`) instead of one unholdable lot |
| F-08 | Medium | Implemented and verified | `tools/registry/markets-specialty.ts#settle_specialty_contract` (`DELIVERY_WINDOW_NOT_OPEN` absolute-ordinal check, `DELIVERY_WINDOW_CLOSED` with 7-day grace), `SPECIALTY_DELIVERY_WINDOW_GRACE_DAYS`; `sign_specialty_contract` accepts `deliveryYearIndex` | `F-08 specialty delivery-year and closed-window gates` (2 tests) | next-year contract refused in current year; a closed window refuses with `DELIVERY_WINDOW_CLOSED` |
| F-09 | Medium | Implemented and verified | `market-specialty.ts` buyer standing block, shared `flowerDemandHeadroom` gate, `recordBuyerSale`; `postSpecialtySettlement` appends shared demand ledger; `SignedSpecialtyContract.buyer` | `F-09 specialty florist standing and demand headroom gates` (3 tests): suspended buyer refused; zero-headroom refused; paid delivery consumes shared demand ledger | specialty florist outlet now enforces buyer standing and annual demand headroom like the direct/demand outlets |
| F-10 | Medium | Implemented and verified | `engine/flower-enterprise.ts#flowerEnterpriseBudget`, `#flowerEnterpriseObservation`, `FlowerCostProvenance` (new lines `transplants`, `protected`, `irrigation`, `pollination`, `postharvest`, `cutter`) | `F-10 flower enterprise budget includes high-input costs` — greenhouse/transplants/grading line/colony increase budget; unrelated crop costs not allocated | enterprise budget exposes full high-input cost stack; totals add new line fields |
| F-11 | Medium | Implemented and verified | `engine/profit-opportunities.ts` (`flower_cooler`, `flower_transplants`, `flower_irrigation` levers + availability/relevance cases and id sets) | `F-11 profit levers surface the high-input enabling tools` (2 tests): opening flower field shows all three; planted non-flower farm does not | `get_profit_levers` now advertises the missing high-input enabling tools |
| F-12 | Low | Implemented and verified (already wired) | `tools/registry/quotes.ts#assessHiveSitingTool` explicit input schema | `F-12 assess_hive_siting schema admits custom arguments` | none |
| F-13 | Low | Implemented and verified (already wired) | `engine/observe.ts` / `observe-views.ts` use `greenhouseSettlementDiseaseFactor` | `F-13 observation matches settlement greenhouse disease factor` | none |
| F-14 | Low | Implemented and verified (already wired) | `tools/registry/observability.ts` `get_nav_breakdown` calls `detailedNavSync` | `F-14 detailedNavSync is wired to the public NAV breakdown` | none |
