# Stage 4 — Soil state and quality

**Stage verdict: Fully functional (technical).** Soil truth reaches biological yield and is a live NAV adjustment for A+ ground. No entity-specific defect found.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tools:** `get_field_status` publishes texture/OM/N/P/K/pH from state; `apply_lime`, `apply_soil_amendment`, `soil_test`, `variable_rate`, `recommend_lime` are the enabling/observation surface.
- **Registration / availability:** soil reads phase `*`; soil-test/lime work orders in `field_work`/`operations`; dry-run for `field_work`.
- **Handler / engine mutation:** `soil.ts#createSoil` seeds texture-based water/nutrient state from `SOIL_TEXTURES` (27) and `SOIL_NITROGEN_BASELINES` (103); `fieldCapacityMmForTexture` (265), `wiltingPointMmForTexture` (270), `phQualityFactor` (754), `nutrientSufficiency` (818), `applyLime` (733), `nutrientMassBalance` (1015) are all present.
- **Live callers:** `phQualityFactor` in `agronomy.ts:2019` and `nutrient-demand.ts:772`; `nutrientSufficiency` in `crop-nutrients.ts:261`, `nutrient-demand.ts:750`, `spatial-nutrients-spray-health.ts:373`; `applyLime` in `crop-operations.ts#applyLimeWorkOrder` (749) and `spatial-nutrients-spray-health.ts#applyLimeToZones`; `nutrientMassBalance` in `soil.ts:1138`. `soil-grading.ts#limeStaleStatus` / `soilGradingQualityFactor` / `limeStalenessYieldFactor` give the staleness drag.
- **Scheduler / Night:** agronomy tick folds soil quality into daily quality; lime work orders settle through `crop-completion.ts:1764`; `soil-test.ts#settleSoilTestNitrateCredits` applies nitrate credit once at Night.
- **Persisted state / invariants:** `FieldState.soil`, `stoneLoad`, `compaction`, `deepCompaction`; `assertFieldChemicalState` bounds weed/carryover/resistance; `assertHistoryAndGradedLots` bounds soil-related history.
- **Observation / ledger / NAV:** `scoring.ts#environmentalQualityBreakdown` computes `soilQualityCents` (611–626) as `acres × SOIL_QUALITY_CENTS_PER_ACRE (8,000) × clamp(0.5..1.1, mean(N/P/K sufficiency) × compaction × deepCompaction × stone)`; a signed, neutral-when-absent bucket reaching both NAV bases. For A+ `irrigated_120` (120 ac) this is a live, material adjustment (e.g., ±8,000 × 120 × up to 0.1 ≈ ±96,000c band).

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| Texture/nitrogen baselines, field capacity, wilting point | `soil.ts#SOIL_TEXTURES/#SOIL_NITROGEN_BASELINES/#fieldCapacityMmForTexture/#wiltingPointMmForTexture` | source-verified |
| pH/nutrient/lime reach yield and persist | `agronomy.ts:2019`; `crop-nutrients.ts:261`; `crop-operations.ts:749`; `soil.ts:1138` | source-verified |
| Soil quality is a live 8,000¢/acre NAV bucket with 0.5–1.1 clamp and write-downs | `scoring.ts:406,611–626` | source-verified |

**Findings:** none specific to this stage.
