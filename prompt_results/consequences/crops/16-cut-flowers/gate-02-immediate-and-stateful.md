# Gate 02 — Immediate and stateful

Each failure first mutates persisted stand stage, cut counter, pollination, soil/water, inventory quantity, grade, vase life, demand or liability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Off-window planting (plant days 91–140) — gate focus: stand/counter/grade mutation | source-verified — planting yield factor prices mistiming | `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor` + `#floweringHeatYieldFactor`; `phenology.ts#gddForDay` / `#stageForStandGdd` / `#STAGE_GDD_FRACTIONS` / `#predictedFloweringDayFor` |
| Cut-window gate (June–Sept 1–20, 4 cuts) | source-verified — out-of-window cuts rejected or priced; 5th cut has no window | `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows` + `#flowerHarvestReady` (`FLOWER_STEMS_PER_BUNCH`); `crop-zones.ts#flowerCutCycleForYear` (`expectedCutsPerYear: 4`) + `#createFlowerCuttingState` (`cutsThisYear`) |
| Cut completion + labour | source-verified — per-cut hours and value factor persist | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` + `#flowerCutHoursForAcres` + `#flowerCutHoursValueFactor` |
| Grading ladder | source-verified — harvest/lot grades persist; decay cascades to cull | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` + `#evaluateFlowerQuality` + `#flowerLotGrade` + `#persistedFlowerSaleGrade`; `FLOWER_GRADES` = florist_a/b/c/cull |
| Cold chain | source-verified — immediate hold required; warm/dry hold decays grade | `src/farmbench/tools/registry/storage.ts#holdFlowers` → `flower_cooler` (3.5 C / 92.5% RH); `flower-quality.ts#advanceFlowerQuality` (`NO_COOLER_TEMPERATURE_C` / `NO_COOLER_RH_PCT`); `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` + `#COOLER_FULL_CODE` + `#COOLING_REQUIRED_CODE` |
| Frost hardiness (provisional, disclosed) | source-verified — tender-annual +2 C gate, provisional status explicit | `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` (`cut_flowers: 2`) + `#FROST_HARDINESS_PROVISIONAL_CROP_IDS` (lists `cut_flowers`) |
| Disease spread (sclerotinia host) | source-verified — host membership prices succession pressure | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`cut_flowers: sclerotinia`) + `#rotationPathogenPressure` |
| Florist settlement (graded) | source-verified — each bunch prices through graded quote; cull refused | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` → `market-sale-paths.ts#settledLotPriceCents` per lot at `effectiveSaleGrade` (`persistedFlowerSaleGrade`, failed holding → cull); `QUALITY_REFUSED` (`enablingTool: sell_direct`), `CAPACITY_EXCEEDED`, `ALREADY_SETTLED`; `#floristDemandCapBunches` / `#flowerDemandHeadroom` / `FLORIST_DEMAND_MIN/MAX_BUNCHES` |
| Cull disposal (paid, once) | source-verified — disposal clears cull with no cash mint | `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` via `registry/value-added-processing.ts`, `registry/community.ts`, `registry/market-channels.ts` (all check `persistedFlowerSaleGrade === cull`) |
| Ledger / NAV + invariants | source-verified — once-only posting, dual NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `scoring.ts#computeNav` / `#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`; bunch-only unit guard `market-sale-paths.ts#NON_BUSHEL_LOT_CODE` / `#FLOWER_BUNCH_ONLY_CODE` |

Verdict: Fully functional

Evidence class: source-verified
