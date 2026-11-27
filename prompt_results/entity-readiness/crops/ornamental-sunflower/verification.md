# Verification — `sunflower_flowers` entity audit

## What was performed

1. Read the full prompt `plan-prompt/crops-17-ornamental-sunflower.md`.
2. Read root `README.md`/`CHANGELOG.md` and the §1 current-map docs (`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`).
3. Read the focused design docs: `crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `enterprise-economics.md`, `tool-domains.md`, `plan-prompts.md`. `plans/` and `deferred/` were not used for status.
4. Used direct reads and symbol/`grep` lookups rather than relying on semantic search. A full-text grep for flower/stem/florist terms in all non-test `lat.md/*.md` plus root docs returned zero hits (SF-13).
5. **SOURCE-FIRST:** findings were derived from current `src/farmbench/**` before consulting any prior audit folder.
6. Traced `TOOL_REGISTRY:578` → `providerVisibleTools:736` / `exportToolSchemas:802` → `availableToolsForState:714` → `validateToolArgs:39` / `normalizeToolArgKeys:325` → `invokeTool:832` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants for all 13 stages.
7. Searched for callers of every §3/§4 symbol; all named helpers are present but **unreachable for `sunflower_flowers`**. Specifically checked alias-capable seams for any flower → oilseed route.
8. Wrote deliverables only to `entity-readiness/crops/ornamental-sunflower/`. No source, test, catalog, config, `lat.md/` or sibling folder was modified.

## What was NOT performed (explicit)

- No dispatcher probe, seed run, `bun test`, check chain or live provider call.
- No claim of runtime success; all execution statements are source-verified wiring or a source-verified absence.
- Economic viability is **Not verifiable**: there is no bunch enterprise and no fixed-seed ornamental NAV. The oilseed 25¢/lb reference (`catalog/data/crops/sunflower.json`) is a source-verified value for the **other** crop and is reported as a mispricing trap, not a flower price.

## Evidence-class accounting

| Class | Used for |
|---|---|
| source-verified (S) | All 13 stage traces and findings SF-01…SF-12 |
| committed-artifact (CA) | Design-intent prose and SF-13 |
| runtime-probed (R) | none |
| historical (H) | none used to establish status |

## Alias audit (explicit §5 requirement)

| Seam | Current key | Flower-id behavior |
|---|---|---|
| `catalog/schemas.ts#CROP_IDS:43-59` | `sunflower` only | `sunflower_flowers` rejected by `CropIdSchema:70` |
| `catalog/seed-populations.ts#SEED_BUSHEL_CROP:89-98` | no sunflower entry | no bushel bridge for either sunflower id |
| `engine/yield.ts#waterStressCropIdFor:209-229` | no sunflower entry | returns `undefined` for flower ids |
| `engine/timing-curves.ts#floweringHeatYieldFactor:638` / `crop-zones.ts#floweringHeatGroup:1201` | oilseed crop groups | no flower group; grain-fill path would be wrong to reuse |
| `engine/bees.ts#POLLINATION_CROP_HIVES:508-513` | `sunflower: [0.5, fs25_boosted]` | no flower entry → no pollination response (SF-06) |
| `engine/markets.ts#marketCrop:535-539` | aliases `corn_early→corn`, `winter_wheat→wheat` | no flower alias today; must never gain `sunflower_flowers→sunflower` (SF-09) |
| `engine/markets.ts#BASE_PRICES_CENTS:181` / oilseed `sunflower.json:base_price` | oilseed 25¢/lb | must not price stems (SF-07) |
| `catalog/crops.ts#SPECIALTY_CROP_IDS:157-166` | `sunflower` | no flower membership |

Conclusion: **no silent alias exists today** because the flower id does not exist; **no guard exists** to prevent one after implementation (SF-09, High).

## Helper caller audit

Live for existing crops but unreachable for flowers: `pollinationFactor`, `POLLINATION_CROP_HIVES`, `settledLotPriceCents`, `GRADE_DISCOUNTS`, `qualityAdjustedPriceCents`, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `advanceStoredCropQuality`, `produceHoldingLoss`, `storageCapacityAvailable`, `gddForDay`, `stageForGdd`, `predictedFloweringDayFor`, `PLANTING_SLOPES`, `finalPlantingCoverage`, `WATER_STRESS_KY`, `waterStressCropIdFor`, `floweringHeatYieldFactor`, `nitrogenStressFactor`, `applyCropNutrientUptake`, `rotationPathogenPressure`, `phQualityFactor`, `isTrafficable`, `buildObservation`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `lienSaleGuard`, `runTick`, `siloHeatingRisk`.

## Integrity checks performed

- Catalog counts verified from source; two sunflower ids are not present.
- Oilseed reference values read from `catalog/data/crops/sunflower.json` (2,200 lb/ac, 25¢/lb, season basis) and explicitly excluded from flower scope.
- Tool uniqueness (`TOOL_BY_NAME:635`), phase visibility (`availableToolsForState:714`), caller-proof economics (`settledLotPriceCents:123`), units/integers (`harvestToInventory:538`), phase/horizon and tick persistence (`runTick:80-106`) checked as generic invariants; none has a flower path.
- Scope guardrails: managed bees, greenhouse, orchard, processing and the oilseed enterprise were excluded except as the pollination capacity input and the alias seam the prompt requires.

## Bottom line

Overall **Not functional**; technical support **Not functional** (entity absent, oilseed alias risk unguarded); economic viability **Not verifiable**. Findings: Critical 4 / High 5 / Medium 3 / Low 1. No dispatcher success is claimed.
