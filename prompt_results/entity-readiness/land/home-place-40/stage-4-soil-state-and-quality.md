# Stage 4 — Soil state and quality (`home_place_40`)

Verdict: **Fully functional**. Soil creation, texture physics, pH/nutrient factors, lime, mass balance and the soil-quality NAV adjustment are all live on `F-001`. Evidence: **source-verified**. Runtime **not re-probed** (seed 1, standard opening, 365 days).

## Opening soil on the home place

`buildStartingState` calls `startingSoil()`: `createSoil('loam')` then overrides to a well-managed profile (`organicMatterPct 4.2`, N 95, nitrate 55, ammonium 40, active organic N ×1.5, P 38, K 200, pH 6.5). Those N/P/K values equal the scoring references (95/38/200), so the opening soil-quality bucket is neutral except for stone and compaction effects.

## Evidence matrix

| Gate | Tool/schema | Registration/availability | Handler | Engine mutation | Night/scheduler | Persisted state/invariants | Observation | Ledger/NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | soil reaches the agent through `get_field_status` (`observe`, 1.5, `*`) and `get_soil_report` | always visible | `getFieldStatus` | none | — | `field.soil` persisted on `FieldState` | publishes texture, OM, N, P, K, pH, water mm, temp, compaction, stone, WFPS | soil quality feeds `environmentalQuality` | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Reachable | texture physics | no gate | `createSoil` seeds `waterMm = 0.7 × field capacity`, N pools from `SOIL_NITROGEN_BASELINES`, initial P/K/pH per texture | `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `infiltrationCapacityMm`, `hydraulicConductivityMmPerHour` | `updateSoilWithFlux` each agronomy day | `assertSoilState` bounds `wilting < fieldCapacity`, `wilting ≤ water ≤ fieldCapacity`, closed texture set | `trafficabilityReason`, `waterFilledPoreSpace` | water and nutrient flux settled in agronomy | `src/farmbench/engine/soil.ts#createSoil`, `#SOIL_TEXTURES`, `#SOIL_NITROGEN_BASELINES`, `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture` | source-verified |
| Executed | lime | `apply_lime` work order / VRA lime / `recommend_lime` | `applyLime` | raises pH by incorporated rate (30% curve for surface pass) | lime completion in `crop-operations.ts#applyFieldOperationCompletion`; VRA creates lime orders | `field.lime` status; staleness window `limeStaleStatus` | per-zone pH advice reads the same helper | posts lime cost through the work order | `src/farmbench/engine/soil.ts#applyLime` | source-verified |
| Effective | growth limits | no gate | `phQualityFactor`, `nutrientSufficiency` | multiply into daily quality and nutrient uptake | `agronomy.ts` daily pass; `nutrient-demand.ts#cumulativeBetaUptake` | `nutrientMassBalance` reconciles applied/uptake/losses inside `applyNutrientFlux` | `get_soil_report` | yield quality → harvest lot value | `soil.ts#phQualityFactor`, `#nutrientSufficiency`, `#nutrientMassBalance` | source-verified |
| Settled | NAV | `computeNav`→`environmentalQualityBreakdown` | soil loop over `state.fields` | signed cents = `acres × SOIL_QUALITY_CENTS_PER_ACRE × (factor − 1)`, factor clamped 0.5..1.1, with compaction (×0.8 max), deep compaction (×0.08) and stone (×0.15) write-downs | Night independent: reads settled state | `FORCED_LIQUIDATION_HAIRCUTS.environmentalQuality = 0` (book-only overlay); positive part drops out of the forced basis, negative write-downs survive | `get_nav_breakdown` shows the signed bucket | part of holding NAV total | `src/farmbench/engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE`, `#environmentalQualityBreakdown`, `#computeNav` | source-verified |

## Trace

Opening soil → `FieldState.soil` → daily agronomy (`updateSoilWithFlux`, `phQualityFactor`, `nutrientSufficiency`) → daily quality product on the stand → harvest biological yield. Independently, `computeNav` reads `field.soil` plus `compaction/deepCompaction/stoneLoad` and prices the soil-quality bucket at 8,000¢/acre with a 0.5–1.1 clamp. No caller label or tool argument can inject a soil value: `get_field_status` reads persisted state only.

No finding: every named helper exists, has a live caller, and the NAV bucket is signed and neutral when state is absent.
