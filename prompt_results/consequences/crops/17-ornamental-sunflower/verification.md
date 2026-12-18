# Verification — ornamental sunflower (`sunflower_flowers`)

## 1. Evidence contract compliance (source-derived)

Read in this audit:

- Every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and
  `lat.md/.cache/**`), with flower, tool-catalog, tool-plumbing, tools, market, finance, scoring,
  state and persistence docs read in full; root `README.md` and `CHANGELOG.md` read.
- Implementation-map docs `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `flowers.md` used as
  callers map, then every claim re-checked in source.
- Source read before any prior report: `catalog/data/crops/sunflower_flowers.json`,
  `catalog/crops.ts#loadCropCatalog`/`#findCropDefinition`/`#assertFlowerCropContract`,
  `catalog/schemas.ts#CROP_IDS`/`#FLOWER_CROP_IDS`, `catalog/seed-populations.ts`,
  `engine/varieties.ts`, `engine/flower-contract.ts`, `engine/flower-quality.ts`,
  `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/crop-zones.ts`,
  `engine/crop-zone-commit.ts`, `engine/phenology.ts`, `engine/bees.ts`,
  `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`, `engine/crop-quality.ts`,
  `engine/yield.ts`, `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`,
  `engine/water-rights.ts`, `engine/weather.ts`, `engine/crop-kill-gates.ts`,
  `engine/timing-curves.ts`, `engine/greenhouse-climate.ts`,
  `engine/infrastructure-assets.ts`, `engine/flower-enterprise.ts`,
  `engine/market-sale-paths.ts`, `engine/grade-discounts.ts`, `engine/observe-alerts.ts`,
  `engine/ledger.ts` (via callers), `engine/scoring.ts`, `engine/scoring-nav-helpers.ts`,
  `engine/labor.ts`, `engine/scheduler/capacity.ts`, `engine/field-history.ts`,
  `engine/value-added-processing.ts` (via callers), `engine/enabling-tool-aliases.ts`,
  `tools/registry/storage.ts`, `tools/registry/diversification.ts`,
  `tools/registry/market-channels.ts`, `tools/registry/work-order-harvest.ts`,
  `tools/registry/observability.ts`, `tools/registry/structures.ts`,
  `tools/registry/markets.ts`/`market-channels`/`community`/`value-added-processing`.
- Prior reports under `prompt_results/consequences/crops/ornamental-sunflower/` and `cut-flowers/`
  read **after** source work, used only as historical leads; `findings-and-fixes.md` carries the
  "Resolved since prior audit" subsection.

Not used as status truth: `plans/`, `deferred/`, old prompt text. No tests, lint, typecheck,
`lat check`, full checks, providers or live models were invoked.

## 2. Authorized probe evidence

**None.** No minimal fixed-seed public-dispatcher probe was authorized. No tool call, state hash,
ledger hash or runtime result was recorded; there is no `runtime-probed` evidence in this audit.
All dynamic behaviour is derived from current source call chains and persisted-state shapes.

## 3. Source-derived checks actually performed

| Check | Result | Anchor |
|---|---|---|
| Flower identity distinct from oilseed | `CROP_IDS` and `FLOWER_CROP_IDS` both include `sunflower_flowers`; `isFlowerCropId` rejects `sunflower`; `assertFlowerCropContract` fixes category/stand life/per-cut GDD/windows/bunch units | `schemas.ts:44-69`, `flower-contract.ts#isFlowerCropId`, `catalog/crops.ts:152-189` |
| Catalog numbers | 18,000 seeds/ac; 720 °C·d base 6.7/upper 38; planting 121–166, optimal 130–150; 3 windows Jul/Aug/Sep 5–25; 95 lb N/ac; 5,400 bunch/ac; 900¢/bunch; `fs25_boosted`; water peak flowering | `catalog/data/crops/sunflower_flowers.json` |
| Bunch units / stems / mass | `FLOWER_SALE_UNIT='bunch'`, 8 stems, 1.2 lb/bunch; `flowerBunchesToPounds` used for nutrient/residue only | `flower-contract.ts:25,46-62,87-99`, `crop-completion.ts:1571-1579` |
| Cut gate live at booking and completion | `flowerStandHarvestReady` used by whole-field and zoned booking and re-checked at whole-field completion; fourth cut impossible | `registry-work-order-harvest.ts:283-297`, `phenology.ts#flowerStandHarvestReady`, `crop-zones.ts#isZoneHarvestReady`, `crop-completion.ts:1402-1412` |
| Per-cut cycle persistence | `createFlowerCuttingState` at plant, `flowerCutCycleForYear` at boundary, increment and stand reset/clear at cut | `crop-completion.ts:1158,1422-1428,1626-1643`, `phenology.ts:381-393` |
| Pollination path live | `sunflower_flowers` has `fs25_boosted` sensitivity 0.5 and 0.5 hive/ac; `pollinationFactor` folded into daily quality at `flowering`; honey harvest excludes rented colonies | `bees.ts:594-639,688-713`, `agronomy.ts:1401-1412,2054`, `tool-plumbing.md#Bees and apiary` |
| Water/N stress live | `WATER_STRESS_KY.sunflower_flowers.flowering = 1.25`, stage mapping live; N uptake shape distinct from oilseed and `nitrogenStressFactor` applied | `yield.ts:219-293`, `nutrient-demand.ts:118-122`, `crop-nutrients.ts:255-261` |
| Planting/heat timing curves live | `plantingDateYieldFactor` and `floweringHeatYieldFactor` have live callers; `FINAL_PLANTING_DAYS` has no flower row (catalog window governs) | `timing-curves.ts:175-190,678-696,960-991`, `crop-completion.ts:855`, `crop-zones.ts:499`, `crop-kill-gates.ts:166` |
| Frost hardiness live and provisional | `sunflower_flowers: 2` in `FROST_CROP_HARDINESS_C`, listed in `FROST_HARDINESS_PROVISIONAL_CROP_IDS`; `frostHarvestGate`/`frostKillGate` live; provisional disclosure has no live caller for annual flowers | `weather.ts:55,77,93-99,1471-1512`, `water-rights.ts:1260-1299`, `perennial-blocks.ts:739` |
| Cold chain | `holdFlowers` writes cooler setpoints and `storageStructureId` with capacity gate; `advanceFlowerQuality` clamps decay/grade; `flowerCoolingGate` refuses whole-field cut; zoned path has no such gate | `storage.ts#holdFlowers`, `flower-quality.ts#advanceFlowerQuality`, `crop-completion.ts:1459-1492`, `crop-zone-commit.ts` (absence) |
| Grade truth | `flowerHarvestGrade` thresholds 88/72/50; `GRADE_DISCOUNTS` 0/0.08/0.22/0.65; `persistedFlowerSaleGrade` authoritative at all outlets; `worstGrade` fallback 0.05 | `flower-quality.ts:56-80,235-250`, `grade-discounts.ts:15-107`, `market-channels.ts:169-200` |
| Rotation coupling | `ROTATION_PATHOGEN_HOST_GROUPS` shares `sclerotinia` with oilseed `sunflower`/`dry_bean`; pressure applied at planting; no flower harvest timing grade | `crop-quality.ts:1160-1175,1652-1677,1722-1740`, `:675` |
| Florist demand/settlement | cap 120–480 seeded per crop/year; once-key `${year}:${cropId}:${day}`; cull/failed holding refused; paid disposal 25¢/bunch | `flower-enterprise.ts:38-39,430-468,470-671,680-745` |
| Bushel refusal | `bushelOnlyLotBlock` used live in drying, elevator, market-system, markets, food-safety, market-channels, quotes, work-order, perennial and observability paths; `flowerLotMassPathRefusal` has no caller | `market-sale-paths.ts:287-333`, caller grep (18 sites) |
| NAV | inventory `valueCents` summed; cooler structure + infrastructure asset both summed; cull remainder keeps premium value | `scoring.ts:771-796`, `scoring-nav-helpers.ts:27-40`, `flower-enterprise.ts:583-613` |
| Observation | expiry/settlement notices with stable ids and deadline mirroring; cooler/capacity/unit alerts; no hive-shortfall or cut-window deadline | `flower-enterprise.ts#advanceFlowerEnterpriseNight`, `observe-alerts.ts#flowerCoolerAlerts`, `#fieldDecisionProjection`, `tools.md#Observations` |
| Year boundary | Day-365 Night resets cut counter; only perennials expire; settlements keyed by year; rollover snapshot unused | `crop-completion.ts:1871-1895`, `phenology.ts:381-393`, `flower-enterprise.ts:765-790` |

## 4. Replay / year-boundary assertions (static, not executed)

1. **Duplicate cut completion** — second completion at same cut index is refused by
   `flowerStandHarvestReady` re-check (`crop-completion.ts:1402-1412`); booking refuses cut index ≥3
   (`flower-contract.ts#flowerHarvestReady`); no second lot or labour posting.
2. **Duplicate florist settlement** — `settlements.some(record.key === `${year}:${cropId}:${day}`)`
   → `ALREADY_SETTLED` (`flower-enterprise.ts:496-500`); no second cash/crop_sales posting.
3. **Cooler re-entry** — `holdFlowers` with `storageStructureId === cooling.structureId` skips capacity
   and re-stamps the same setpoints; cooler operating cost keyed per structure/year/day
   (`infrastructure-assets.ts:676-693`) → no double charge.
4. **Night decay replay** — `lastFlowerDecayOrdinal >= currentOrdinal` short-circuits
   (`crop-quality.ts:1286-1291`).
5. **Notice replay** — `recordNightNotice` upserts by stable id; `NOTICE-FLOWER-EXPIRY-<lotId>` /
   `NOTICE-FLOWER-SETTLEMENT-<key>` do not duplicate (`value-added-processing.ts#recordNightNotice`).
6. **Reflection replay** — dispatcher admits only memory, clock and read-only tools in phase R
   (`tools.md#Agent tools#Tool registry`); no mutation path.
7. **Year rollover** — `flowerCutCycleForYear` resets `cutsThisYear` and stamps `cycleStartYearIndex`
   (`phenology.ts:381-393`); settlement once-keys include `yearIndex` so year-0 records cannot block
   year-1 settlement; cull grade and lot decay persist. **Assertion gap:** `flowerDemandRolloverSnapshot`
   exists but is never called (F13), and a one-year stand is not cleared at the boundary (F11).

## 5. Explicitly not verified / coverage caveats

- No runtime behavior was re-probed; no probe calls or hashes exist. Seeds `1`, `2`, `3`, the
  730-day horizon, `realism_v1`, and the three-cut season were **not executed**.
- Whether all three cut windows are reachable in a specific seeded weather year depends on GDD
  accumulation; statically, a flower stand enters `flowering` at 360 °C·d and holds there, but
  no weather outcome was computed.
- Contamination path: no live mildew/residue-contamination hook for cut stems was found. The
  generic `greenhouseDiseaseFactorForDay`/`MOLD_HUMIDITY_THRESHOLD` seam has no flower caller;
  disease input to flower grade is `infectionPressure` from stand state and `frostDamagePct`/
  `hailDamagePct` from `evaluateCropKillGates`. Reported as a gap rather than invented.
- Provisional hardiness disclosure: `frostHardinessIsProvisional` has no live caller and
  `FROST_HARDINESS_PROVISIONAL_CROP_IDS` is consumed only for perennial blocks; the 2 °C flower
  threshold itself is live. Not treated as an implemented annual-flower disclosure.
- `flowerLotMassPathRefusal` is an exported alias with no caller; the canonical
  `bushelOnlyLotBlock` has live callers, so the refusal consequence is implemented — the alias
  itself is not.
- All 14 findings are source-verified; none relies on a historical report as truth. Prior numeric
  claims (38–39 cap, 5,000¢ fee, live rollover snapshot) were corrected from current source.
