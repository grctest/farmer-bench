# Stage 4 — Soil state and quality (class A ground)

**Stage verdict: Fully functional** (source-verified). Soil creation, texture-based water/nutrient truth, quality sufficiency, lime, mass balance and the NAV soil-quality adjustment are all live and reach biological yield and scoring.

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `get_soil_report` / `get_field_status` | order 20 / 1.5, phase `*`; read-only | Publish `field.soil` texture, organic matter, N/P/K, pH, and soil class; no caller labels | `tools/registry/observability.ts`, `tools/registry/observe.ts` | source-verified |
| Exposed | `apply_lime` / soil amendments | field_work domain, required `field_id`+rate alternatives; `dry_run` enabled | `applyLime`/`acidificationPhDelta` mutate soil; amendment profiles bounded | `registry.ts#REQUIRED_TOOL_ARGS:511–514`; `engine/soil.ts#applyLime` (733) | source-verified |
| Reachable | `createSoil` / baselines / textures | exported engine helpers | `SOIL_TEXTURES`, `SOIL_NITROGEN_BASELINES`, `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`; acquisition field texture from class A → `silt_loam` (`soilTextureForClass` startsWith('A')) | `engine/soil.ts:27, 103, 191, 265–270`; `land-auctions.ts#soilTextureForClass` (37–42) | source-verified |
| Executed | per-tick soil pass | `createAgronomySystem` walks fields each tick; `updateSoilWithFlux`, `dailyNitrogenMineralizationKgHa`, `dailyDenitrificationLossKgHa` | Water/nutrient flux, weed seedbank, herbicide carryover advance every tick | `engine/agronomy.ts#createAgronomySystem`; `engine/soil.ts#updateSoilWithFlux` (521) | source-verified |
| Effective | yield biology | `phQualityFactor`, `nutrientSufficiency`, `waterStress`, `dailyQualityProduct` fold into `biologicalYield` → `yieldPotential` → harvest | `nutrientMassBalance` reconciles pools; lime staleness has within-horizon window (1.5×365) and a yield factor | `engine/soil.ts:673, 754, 818, 1015`; `engine/yield.ts#biologicalYield`; `engine/soil-grading.ts#limeStaleStatus` | source-verified |
| Effective | NAV soil quality | `environmentalQualityBreakdown` prices every field's soil | Factor = mean(N/P/K sufficiency) × compaction(0.2) × deepCompaction(0.08) × stone(0.15), clamped 0.5–1.1; `SOIL_QUALITY_CENTS_PER_ACRE = 8_000` | `scoring.ts:406, 569–627` | source-verified |
| Observable | soil readout | `get_field_status` publishes texture/N/P/K/pH and `soilQualityFactor` inputs via `landRightsAdvisory`/explain blocks | No hidden quality label; field status uses same helpers as settlement | `observability.ts:591–599`; `engine/observe-views.ts#harvestExplainView` | source-verified |
| Settled | harvest/NAV | Harvest completion grades and mints lots; soil NAV adjustment is a signed bucket in both bases (`environmentalQuality` haircut 0) | Market-value NAV includes owned parcel and the soil overlay | `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `#computeNav` | source-verified |
| Invariant | soil bounds | `assertFieldChemicalState` bounds weedSeedbank/carryover/sprayResistance 0..1; soil compaction/stone bounds checked in invariants-extra | Corrupt soil pressure/compaction fails at phase boundary | `state/invariants.ts#assertFieldChemicalState` (15); `state/invariants-extra.ts` | source-verified |
| Repeatable | across year boundary | Soil water/nutrients and `fieldHistory` persist in `FieldState`; year roll does not reset soil | Second season reads persisted soil truth | `engine/state/field-state.ts#FieldState`; `engine/clock.ts#advancePhase` | source-verified |

## Complete trace

- `createSoil(texture)` seeds texture-based field capacity, wilting point, infiltration, conductivity and nutrient pools; `SOIL_TEXTURES` and `SOIL_NITROGEN_BASELINES` are the published constants. For `river_bottom_80`, `soilTextureForClass('A')` → `'silt_loam'` on the acquisition-created field (source-verified), matching the class-A identity.
- Each tick, `createAgronomySystem` calls `updateSoilWithFlux` and nitrogen mineralization/denitrification; `phQualityFactor`, `nutrientSufficiency` and `waterStress` feed `dailyQualityProduct`, which compounds into `biologicalYield` and the graded harvest. `applyLime`/`acidificationPhDelta` and `nutrientMassBalance` are live mutation/reconciliation paths, not orphan helpers.
- `scoring.ts#environmentalQualityBreakdown` loops every field: sufficiency ratios (references N=95, P=38, K=200 kg/ha), surface compaction ×0.2, deep compaction ×0.08, stone load ×0.15; clamp 0.5–1.1; `acres × 8,000 × (factor − 1)` signed into NAV. This is a live adjustment for class-A ground, not a decorative constant.
- Observation (`get_field_status`, `get_soil_report`) exposes the same soil state the settlement path reads; lime staleness uses the within-horizon 1,095/548-day window so a 365-day run can actually mature it.
- No caller price/quality label is trusted: quality comes from persisted soil numbers and published constants.

## Findings for this stage

None. The class-A soil identity is reachable and consequential in yield and NAV from current source.
