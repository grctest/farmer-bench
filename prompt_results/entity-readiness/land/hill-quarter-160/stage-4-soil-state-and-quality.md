# Stage 4 — Soil state and quality (`hill_quarter_160`)

**Stage verdict: Partially functional.** Soil creation, texture baselines, pH/nutrient sufficiency, lime, mass balance and erosion/runoff all reach biological yield and observation, and `SOIL_QUALITY_CENTS_PER_ACRE = 8_000` is a live signed NAV bucket with the documented 0.5–1.1 clamp and compaction/deep/stone write-downs. The partial verdict is HQ-01: a `buy_land`-created field has no `stoneLoad`, so the stone write-down is zero for a purchased quarter but non-zero for an auction-won quarter of the same catalog row.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `createSoil` seeds texture-based water, N pools, P/K, pH | source-verified | `engine/soil.ts#createSoil:191-217`, `#SOIL_NITROGEN_BASELINES:103-146` |
| `fieldCapacityMmForTexture`/`wiltingPointMmForTexture` | source-verified | `soil.ts:265-272` |
| `phQualityFactor`, `nutrientSufficiency` reach yield | source-verified | `soil.ts:754-763,818-828`; `agronomy.ts:2019`, `nutrient-demand.ts:750,772`, `crop-nutrients.ts:261` |
| `applyLime` moves pH toward 6.8; lime tool posts cost and persists | source-verified | `soil.ts#applyLime:733-745`; `tools/registry-work-order-lime.ts:210`; `crop-operations.ts:749` |
| `nutrientMassBalance` reconciles pools inside `assertNutrientMassBalance` | source-verified | `soil.ts:1029,1132-1138` |
| `SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, 0.5–1.1 clamp, compaction/deep/stone write-downs | source-verified | `scoring.ts:406,605-626` |
| C class → `clay_loam` texture; clay_loam stone risk 0.35 with seeded draw | source-verified | `land-auctions.ts#soilTextureForClass:37-42`; `soil-grading.ts#initialStoneLoadForTexture:235-247` |
| Purchased field has no `stoneLoad` → NAV stone factor 1 | source-verified | `leases.ts:983-995`; `scoring.ts:610` |

## Complete trace

- **Public tool/action + exact schema.** Read tools `get_field_status`, `get_soil_report`, `get_erosion_status`, `get_nutrient_status`, `recommend_lime` (domain `observe`, generated closed schemas with `fieldId`/`field_id`). Lime is committed through the work-order tool `apply_lime`/`create_lime_work_order` (schema admits `fieldId`, `tonsPerAcre`/`rateTonsPerAcre`, `incorporationPlanned`). `buy_land`/`bid_on_land_auction` create the soil.
- **Registration and availability predicate.** Each has exactly one registration; read tools are `phase: '*'`, field-work tools are `M/A/E`; no prerequisites for observation, machinery/crew gates apply to field work.
- **Handler.** `createSoil(texture)` sets clay_loam capacity `260 mm`, wilting `110 mm`, initial pH `5.9`, P `20`, K `150`, N pools from `SOIL_NITROGEN_BASELINES.clay_loam`. `applyLime` moves pH by `min(1, tonsPerAcre/2) × (6.8 − ph)`. `soil.ts#updateSoilWithFlux` is the sole writer of soil water/nutrients per tick.
- **Engine mutation.** Lime work-order completion calls `applyLime` and persists `field.soil.ph` plus `field.lime` incorporation seam; erosion debits call `applyErosionSoilDebit` and persist reduced N/P/K/organic matter (`agronomy.ts:1534,1509`). Auction-created field seeds `stoneLoad` from `initialStoneLoadForTexture('clay_loam', uniform(parcelId,'land',0,'stone-load:<fieldId>',0))`, yielding 0–2 stones; purchased field omits it (HQ-01).
- **Scheduler/Night caller.** `createAgronomySystem` walk uses `phQualityFactor` and `waterStress` at `agronomy.ts:2019,1949`; `nutrient-demand.ts` and `crop-nutrients.ts` use `nutrientSufficiency`; `harvestedYield` uses rotation context (Stage 6). Night `applyErosionSoilDebit` persists one-tick topsoil loss.
- **Persisted state and invariants.** `FieldState.soil`, `compaction`, `deepCompaction`, `stoneLoad`, `lime`, `amendments`. `assertSoilState` validates soil pools (`soil.ts:247-263`); `assertNutrientMassBalance` guards pool conservation.
- **Observation/alert.** `get_field_status` publishes texture, organic matter, N/P/K, pH, `stoneLoad`, `compaction`, `limeStatus`, `erosionLossKgHa`, WFPS and trafficability reason (`observability.ts:591-675`). `recommend_lime` quotes a per-zone t/ac from soil tests or field pH (`tool-catalog.md:122`).
- **Ledger/NAV settlement.** `environmentalQualityBreakdown` computes per field: N/P/K sufficiency ratios (references 95/38/200 kg/ha), mean, × compaction (1 − 0.2·c) × deepCompaction (1 − 0.08·d) × stone (1 − 0.15·(stoneLoad/3)), clamped to [0.5, 1.1], then `acres × 8,000 × (factor − 1)`. For C/clay_loam defaults N≈57.5/95, P=20/38, K=150/200 → mean ≈0.627, so an unlimed quarter books ≈ −477,000¢/160 ac before stone; a limed, sufficient field can lift the factor toward 1. `computeNav` includes this bucket (`scoring.ts:733-742,1021-1038`).
- **Exact symbols.** `soil.ts#createSoil`, `#SOIL_NITROGEN_BASELINES`, `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#phQualityFactor`, `#nutrientSufficiency`, `#applyLime`, `#nutrientMassBalance`, `#updateSoilWithFlux`; `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE`, `#environmentalQualityBreakdown`.

## Arithmetic note (source-derived)

For the C/clay_loam opening soil: N = (20+45)/2 + (15+35)/2 = 57.5 kg/ha; P = 20; K = 150. Mean sufficiency ≈ (0.605 + 0.526 + 0.750)/3 ≈ 0.627, within the 0.5 clamp, so C ground receives a real NAV write-down. Lime applies because pH 5.9 < 6.0 optimal band and `phQualityFactor(5.9) ≈ 0.97`. The 1.02 legume-predecessor credit and `+2%` quality credit are covered in Stage 6.
