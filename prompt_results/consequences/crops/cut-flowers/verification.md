# Verification — `cut_flowers`

Run identity: seed `1`, ruleset `standard`, standard opening (F-001, two opening zones, $100,000 cash, no flower cooler), observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for year-boundary claims), `realism_v1` where zone/weather seams matter.

## Probe authorization and runtime status

- **No probe was authorized.** No tests, lint, typecheck, `lat check`, full checks, scripted drivers, public-dispatcher probes or live model providers were run in this audit.
- **Runtime behavior is not re-probed.** Every verdict here is source-derived or committed-artifact-derived. No runtime-probed evidence appears in this report set.
- Nothing in this folder should be read as a claim that a seed-1 dispatcher run succeeds, that a particular demand draw occurs, or that a second season terminates without harness faults.

## Evidence base

- Read in full: root `README.md`, `CHANGELOG.md`, `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` (committed-artifact).
- Remaining top-level `lat.md/**` documents were searched for flower/cooler/zone/settlement/scheduler references rather than read line by line; no status claim depends on an unread document.
- Source read directly under `src/farmbench/**`: catalog (`cut_flowers.json`, `schemas.ts`, `crops.ts`, `seed-populations.ts`, `equipment.ts`, `grain-handling.json`, `markets.json`), flower engine (`flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`), crop settlement (`crop-completion.ts`, `crop-zones.ts`, `crop-zone-commit.ts`, `crop-quality.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `harvest.ts`, `phenology.ts`, `agronomy.ts`, `yield.ts`, `timing-curves.ts`, `crop-valuation.ts`, `field-history.ts`, `value-added-processing.ts`, `storage-logistics.ts`), infrastructure (`infrastructure-assets.ts`, `infrastructure-service.ts`, `market-system.ts`, `labor-system.ts`, `bees.ts`), tools (`storage.ts`, `market-channels.ts`, `direct-channels.ts`, `market-sale-paths.ts`, `diversification.ts`, `observability.ts`, `observe-views.ts`, `observe-views-slices.ts`, `observe-alerts.ts`, `structures.ts`, `machinery-repair.ts`, `registry-work-order-harvest.ts`, `registry-work-order-planting.ts`, `field-work.ts`), state invariants and scoring.
- Prior `prompt_results/` in this folder were read only after the source trace and are labelled **historical**; they establish nothing current.

## Source-derived checks performed

| Check | Method | Result |
|---|---|---|
| `cut_flowers` is a catalog flower id | `CROP_IDS`/`FLOWER_CROP_IDS` in `catalog/schemas.ts:60,69`; catalog JSON | Present; 650 °C·d per cut, four windows, 45,000 seeds/ac, 12,000 bunch/ac, 650 ¢/bunch, 130 lb N/ac (CA) |
| Cut readiness is shared by whole-field and zoned paths | `phenology.ts#flowerStandHarvestReady:402-417`; callers `registry-work-order-harvest.ts:279-297`, `zone-fanout.ts:326`, `crop-zones.ts:896-907`, `crop-completion.ts:1402-1412` | Shared and re-checked at completion (SV) |
| Fifth cut is blocked | `flowerHarvestReady` counter test (`flower-contract.ts:137-142`); `crop-zones.ts:1286-1294`; invariants `:1146-1177` | Blocked (SV) |
| Zone agronomy quality is neutral | Single caller of `advanceAllZones` (`agronomy.ts:2124`) passes no `quality`; `advanceZoneTick` defaults to 1 (`crop-zones.ts:800-820`) | Bypass confirmed (F1) |
| Pollination reaches the whole-field stand | `agronomy.ts:1401-1412` computes it only for `field.cropStand`; `phenology.ts:818-824` applies it only to `biologicalYieldPerAcre` | Computed for whole-field, never for zones (F1/F6) |
| Whole-field harvest discards pollination | `applyFlowerHarvestCompletion` recomputes `biologicalYield(...)` at `crop-completion.ts:1562-1565` | Confirmed (F6) |
| Flower grade has no pollination input | `FlowerQualityInput`/`flowerHarvestGrade`/`evaluateFlowerQuality` (`flower-quality.ts:33-130`) | Confirmed (F6) |
| Whole-field harvest stamps cooler setpoints | `heldStorageQuality` (`crop-completion.ts:1542-1549`) with no `storageStructureId` assignment | Confirmed; only `holdFlowers` assigns the structure (`storage.ts:1830`) (F2) |
| Night decay reads lot stamps when unlinked | `crop-quality.ts:1296-1332` | Confirmed (F2) |
| Cooler failure forces cull only for linked lots | `flowerLotHoldingFailed` (`infrastructure-assets.ts:554-576`) | Confirmed (F2) |
| Zoned harvest has no cooler gate | No cooler reference in `crop-zone-commit.ts` or `crop-zones.ts`; `flowerCoolingGate` callers are only `crop-completion.ts`, `market-channels.ts`, `observe-alerts.ts`, `storage.ts` | Confirmed (F3) |
| Zoned harvest bypasses crew/PPE refusal | `settleZoneFlowerCutLabour` cash fallback (`crop-zone-commit.ts:698-752`); whole-field refusal `crop-completion.ts:1518-1541` | Confirmed (F4) |
| Nutrient export is skipped for zoned flowers | `settleZonedHarvest` skipped for `isFlowerCropId` (`crop-zone-commit.ts:1062-1064`); `settleCropNutrientsAtHarvest` only at `:633` | Confirmed (F8) |
| Delayed days are zero in zoned flower grading | `crop-zone-commit.ts:1034-1046` vs `crop-completion.ts:1446-1457` | Confirmed (F9) |
| Hours value factor is whole-field only | `crop-completion.ts:1581-1590` vs `crop-zones.ts:1384-1390` | Confirmed (F7) |
| Sale price is capped by book value | `settledLotPriceCents` (`market-sale-paths.ts:694-708`) | Confirmed (F7) |
| Partial settlement keeps value | `flower-enterprise.ts:588-613` spreads `...lot` | Confirmed (F5) |
| Cull lot value cannot decay further | `crop-quality.ts:1339-1362` with grade index at `cull` | Confirmed (F5) |
| No relabel route | Caller `grade` echoed as ignored (`storage.ts:1814-1821`, `market-channels.ts:924-932`); value-added preserves source flower grade (`value-added-processing.ts:1120-1125`) | Bypass refused (Gate 8 pass) |
| Cull exits pay disposal, no mint | `disposeFlowerLot` callers `market-channels.ts:239`, `community.ts:256`, `value-added-processing.ts:73`; cost `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` 25 | Confirmed (SV) |
| `hold_flowers` hint target rejects flowers | Alias `enabling-tool-aliases.ts:5`; `hold_produce` produce-profile gate `storage.ts:3143-3149`; `grain-handling.json` cut flowers `ornamental` | Confirmed (F11) |
| Unheld flower lots hidden from storage slice | `observe-views-slices.ts:169-173` | Confirmed (F12) |
| Provisional frost hardiness undisclosed | `frostHardinessIsProvisional` has no caller; entry `weather.ts:76`, list `water-rights.ts:1280-1288` | Confirmed (F14) |
| Rollover snapshot not wired | `flowerDemandRolloverSnapshot` has no production caller (`flower-enterprise.ts:765`) | Confirmed (F15) |
| Flower-cutter specialty unreachable | `SPECIALTY_FOR_OPERATION.cut_flowers` (`scheduler/index.ts:265`); no `cut_flowers` work-order operation is created | Confirmed (F15) |
| Cooler build/operation cost live | `buildFlowerCoolerStructure` from `structures.ts:408`; `postFlowerCoolerOperatingCost` from `market-system.ts:551` | Live (SV) |
| Only one flower cooler can exist | `structures.ts:389-396` duplicate refusal on fixed id | Confirmed (SV) |
| Repair requires a construct order | `machinery-repair.ts:522-561` vs direct build (`infrastructure-assets.ts:578-641`) | Confirmed friction (Gate 7) |

## Replay and year-boundary assertions

- **Cut-cycle replay pin.** `assertFlowerCutRolloverReplay` in `crop-zones.ts:1137-1180` recomputes `flowerCutCycleForYear` and throws `FLOWER_CUT_REPLAY_DIVERGED`, `FLOWER_CUT_DUPLICATE_RESET`, `FLOWER_CUT_ROLLOVER_INVALID`, `FLOWER_CUT_PLAN_LOST` or `FLOWER_CULL_SETTLEMENT_LOST` on divergence. It is called from `harvestZone` only (`:1276-1283`), not from the whole-field path.
- **Day-365 normalisation.** `advanceFieldCrop` (`crop-completion.ts:1880-1895`) normalises any flower stand's counter to the next crop year at the day-365 Night. Assertion to pin: for a stand with `cutsThisYear = 3`, after the day-365 Night `cutsThisYear = 0`, `cycleStartYearIndex = year + 1`, `cycleStartDay = 1`, and `expectedCutsPerYear`/`windows`/`maturityStage` are unchanged.
- **Demand settlements survive.** Records are year-keyed and never pruned; a 730-day run should show year-0 settlements unchanged when year-1 headroom is computed. `flowerDemandRolloverSnapshot` would pin this but has no caller (F15).
- **Cull grade survives.** A cull lot's `grade` and flower-quality snapshot are never raised by Night decay (`flower-quality.ts:187-208`); a 730-day replay should show the same cull grade unless the agent sells or disposes it.
- **Rotation history survives.** Zone series are deduped by `cropId:yearIndex` and bounded to four seasons (`field-history.ts:593-622`); a year-2 successor reads year-0/1 history.
- **NAV at the boundary.** `growingCropValueCents` (`crop-valuation.ts:61-66`) after the day-365 reset is the open question in F13; a 730-day assertion should compare day-365 NAV with and without a surviving stand.
- **Harvest summaries.** Whole-field cuts upsert by `fieldId:cropId:yearIndex` and retain four years (`harvest-summary.ts`); a repeated cut must not append a twin.

## Not verified (requires runtime, not authorized)

- Actual seed-1 florist demand draw in `[120, 480]` bunches, actual bunch count per cut, realised grade and NAV.
- That a complete four-cut season terminates without harness faults, and that a 730-day run replays identically.
- That a zoned cut order with no cooler is actually queued rather than rejected elsewhere in the scheduler (source shows no cooler gate; the dispatcher path was not executed).
- Whether the opening scenario provides the `flower_cutter` implement at start; acquisition through `buy_machine`/auction was not executed.
