# Verification record

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: beef cow-calf + alfalfa/cover forage · source-only, runtime **not re-probed**.

## What was read

- **Design docs:** every non-test Markdown page directly under `lat.md/` (including
  `web-client.md`, `operator-dashboard.md` and the 60-odd domain pages), plus root `README.md` and
  `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded. `plans/` and `deferred/`
  were **not** read.
- **Source:** the seam files named by the prompt and their call sites (see the checklist below),
  including `active-domains.ts`, `tick.ts`, `systems.ts`, `forage.ts`, `forage-constants.ts`,
  `registry-work-order-forage.ts`, `livestock-ration.ts`, `livestock-nutrition.ts`,
  `livestock-tick.ts`, `registry-livestock.ts`, `intercropping.ts`, `grazing.ts`, `soil.ts`,
  `manure-application.ts`, `manure-storage.ts`, `registry/manure.ts`,
  `registry/manure-storage.ts`, `soil-amendments.ts`, `crop-nutrients.ts`, `bees.ts`,
  `apiary-quality.ts`, `registry-apiary-harvest.ts`, `registry-livestock-sales.ts`,
  `scheduler/index.ts`, `scheduler/capacity.ts`, `scheduler/carry-over.ts`,
  `registry/scheduler.ts`, `registry/markets.ts`, `markets.ts`, `storage-logistics.ts`,
  `scoring.ts`, `scenario.ts`, `state/invariants-extra.ts`, `housing.ts`, `registry/housing.ts`,
  `registry-work-orders.ts`, `crop-operations.ts` and the opening catalog rows.
- **Commands:** read-only inspection only - `ls`, `wc -l`, `grep`, `sed`, `read`. No `bun`, no
  build, no test, no provider, no dispatcher probe was run.

## Prompt section-4 symbol checklist

`V` = source-verified in current code. `D` = verified against committed docs only. `P` = verified
and part of the cattle+forage persona. `X` = verified but outside the chosen persona (apiary/bees).

| # | Symbol | Status | Note |
| --- | --- | --- | --- |
| 1 | `engine/active-domains.ts#activeDomains` | V P | farm + herd/apiary/machinery/storage/manure/aquaculture presence rules |
| 2 | `engine/state/types.ts#FarmState` | V P | `FarmCore & Partial<ExtendedFarmSystems>` (line 584) |
| 3 | `engine/systems.ts#createStandardSystems` | V P | assembles the frozen system set |
| 4 | `engine/tick.ts#runTick` | V P | order validation, clock first, summary invariants |
| 5 | `engine/state/invariants.ts#assertStateInvariants` | V P | hub order read; per-domain delegates |
| 6 | `engine/forage.ts#FORAGE_CROPS` | V P | only `alfalfa` and `cover_mix` |
| 7 | `engine/forage.ts#applyForageWorkOrderCompletion` | V P | mow/rake/bale settlement |
| 8 | `tools/registry-work-order-forage.ts#forageToolEntries` | V P | one `manage_forage` entry |
| 9 | `engine/livestock-ration.ts#evaluateRation` | V P | species ration completeness |
| 10 | `tools/registry/inputs.ts#inputsToolEntries` | V P | `order_input`, `mix_tmr`, ... |
| 11 | `engine/intercropping.ts#grazeCoverCrop` | V P | **F-01** |
| 12 | `engine/grazing.ts#grazePaddock` | V P | shared paddock take |
| 13 | `engine/soil.ts#applyNutrients` | V P | delegates to `applyNutrientFlux` |
| 14 | `engine/bees.ts#pollinationFactor` | V X | coverage from effective hives × required |
| 15 | `engine/bees.ts#effectiveHives` | V X | health × `placementFactor` |
| 16 | `tools/livestock/registry-livestock-bees.ts#manageBees` | V X | wrapper; harvest routed |
| 17 | `tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace` | V X | persists `placementFactor`/`placementConfigured` |
| 18 | `engine/agronomy.ts#fieldPestQuality` | V P | called from the agronomy tick |
| 19 | `engine/manure-application.ts#calculateManureNutrients` | V P | profile → lb → kg/ha |
| 20 | `engine/manure-storage.ts#advanceManureStorageNight` | V P | fill/draw/cure/mass ledger |
| 21 | `engine/manure-storage.ts#applyFinishedCompost` | V P | **F-02** |
| 22 | `tools/registry/manure-storage.ts#manureStorageToolEntries` | V P | one `manage_manure` |
| 23 | `tools/registry/manure.ts#manureToolEntries` | V P | one `apply_manure`, one `sell_bulk_lot` |
| 24 | `engine/soil-amendments.ts#applySoilAmendment` | V P | paid amendment records |
| 25 | `tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | V X | lot mint, grade, hold |
| 26 | `engine/apiary-quality.ts#honeyGrade` | V X | A/B/C/processing |
| 27 | `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | V P | livestock sale gate |
| 28 | `engine/scheduler/index.ts#runScheduler` | V P | dispatch, preempt, Night carry-over |
| 29 | `engine/scheduler/capacity.ts#capacityResourcesForState` | V P | crew/fleet/wellbeing-derived |
| 30 | `engine/scheduler/carry-over.ts#autoResumeDecision` | V P | fixed-order re-validation |
| 31 | `tools/registry/scheduler.ts#schedulerToolEntries` | V P | lifecycle verbs + capacity |
| 32 | `tools/registry/markets.ts#marketsToolEntries` | V P | `sell_forage`, `sell_product`, `sell_spot`, ... |
| 33 | `engine/markets.ts#sellSpotLot` | V P | one settlement choke |
| 34 | `engine/storage-logistics.ts#consumeInventoryQuantity` | V P | lot consume, value pro-rata |
| 35 | `engine/scoring.ts#scoreFarmRun` | V P | dual-basis NAV, profit |
| 36 | `engine/observe.ts#buildObservation` | D P | exported at line 4013; 4,826-line owner not read end to end |

## What was not verified

- **No runtime behaviour.** Nothing was dispatched, ticked or scored. Claims that an order
  activates, that a 365-day run reaches terminal state, or that a persona profits remain open.
- **No tests.** The prompt and the operator both forbid `bun test` and the check chain.
- **No live provider or dispatcher probe** (not authorized).
- The full 4,826-line observation builder, the full scheduler (2,711 lines) and the full markets
  registry (2,096 lines) were inspected at their relevant symbols only, not line by line.
- Prior `agent-readiness*` / `code-quality*` reports were not consulted before findings were formed
  (the prompt allows them only as leads); the prompt's own implementation notes were treated as
  historical.

## Proposed minimal probe if authorization is later granted

A fixed-seed (`--seed 1`), provider-free dispatcher probe over the canonical opening:

1. `plant_field` a cover-mix or alfalfa stand on F-001; buy a mower and baler;
2. mow → rake → bale; assert one `hay` lot and `FORAGE-L-...` record exists;
3. feed the hay to a bought beef herd; assert reserve rises and inventory falls;
4. apply manure to F-001; assert soil N/P/K rise and the herd pool falls by the same kg;
5. call `graze_cover_crop` on the 40-acre field and on a 1-acre field; assert the *total* manure
   and soil-N credits are equal (this fails today by the area factor - F-01);
6. apply a cured windrow; sum the amendment per-tick N over 365 days plus the manure N and compare
   with the windrow's published N (F-02);
7. set a forage budget with cash 0 and assert no ledger purchase is posted (F-04).

Until such a probe runs, the honest verdict for runtime gates is **not verifiable**.
