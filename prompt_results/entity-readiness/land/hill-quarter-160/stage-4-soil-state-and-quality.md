# Stage 4 — Soil state and quality

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `get_soil_status` (order 1.9, observe, `'*'`), `apply_lime` (17, field_work, M/A/E), `get_nutrient_status`, `get_nitrogen_balance` |
| Reachable | pass | C-class parcel gets a `clay_loam` soil via `createSoil`; lime needs lime inventory + owned spreader (`apply_lime` refusal path) |
| Executed | source-verified only | `applyLime` is reached by the lime work-order completion; `updateSoilWithFlux` runs each agronomy tick |
| Effective | pass | `phQualityFactor`, `nutrientSufficiency`, `nutrientMassBalance` reach crop quality/yield; soil-quality NAV is live |
| Observable & recoverable | pass | `get_soil_status`, `get_field_status` expose texture/N/P/K/pH/compaction/stone; `recommend_lime` is a read-only quote naming `apply_lime` |
| Settled & durable | pass | soil is persisted on `FieldState.soil`; `assertSoilState` + nitrogen mass balance checked by invariants |
| Repeatable & economical | not established | initial soil-quality write-down ≈ −477,200¢; lime/amendment cost not modelled in this audit |

## Evidence matrix

| Step | Public tool/action | Registration / availability | Handler / engine | Scheduler / Night | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Create soil | — | via `buy_land`/`create_lease`/auction | `createSoil('clay_loam')` | — | `SoilState` with texture, OM 3%, water 0.7×FC, fieldCapacity 260 mm, wilting 110 mm, computed N 57.5 kg/ha | `get_field_status.soil`, `get_soil_status` | — | `soil.ts#createSoil`, `#SOIL_TEXTURES`, `#SOIL_NITROGEN_BASELINES`, `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture` | source-verified |
| Texture baselines | — | constants | `SOIL_TEXTURES` = sand..clay; `SOIL_NITROGEN_BASELINES.clay_loam` = {bulkDensity 1.32, saturation 0.45, activeOrganicN 3500, nitrate 20–45, ammonium 15–35} | — | — | — | — | `soil.ts:27-152` | source-verified |
| Lime | `apply_lime` | field_work, `phase: M/A/E`, schema includes `tonsPerAcre` 0–10 aliases, zone scope | `createLimeWorkOrder` → `applyLimeWorkOrder` | completion at scheduler tick | `FieldState.soil.ph` raised toward `LIME_NEUTRAL_PH = 6.8`; `field.lime.status` | result quotes pH delta | work order cost | `field-work.ts:617-642`, `crop-operations.ts#applyLimeWorkOrder`, `soil.ts#applyLime` | source-verified |
| pH → quality | — | — | `phQualityFactor` (optimal band 6–7) | `agronomy.ts:2052` | `cropStand` quality | — | yield/quality | `soil.ts#phQualityFactor`, `agronomy.ts:2052` | source-verified |
| Nutrient sufficiency | — | — | `nutrientSufficiency` | `agronomy.ts` nutrient demand | soil `nitrogenKgHa` etc. | `get_nutrient_status` | yield | `soil.ts#nutrientSufficiency`, `crop-nutrients.ts:261`, `nutrient-demand.ts:750` | source-verified |
| Mass balance | — | — | `nutrientMassBalance` and `assertNutrientMassBalance` | `updateSoilWithFlux` | `nitrogenProcessLedger` | — | — | `soil.ts#nutrientMassBalance`, `#assertNutrientMassBalance` | source-verified |
| Soil-quality NAV | — | read via `get_nav_breakdown` | `environmentalQualityBreakdown` | every NAV read | reads `field.soil`, `field.compaction`, `field.deepCompaction`, `field.stoneLoad` | `get_nav_breakdown.environmentalQuality` | `acres × 8,000 × (factor − 1)`, clamp factor 0.5–1.1; C ground factor ≈ 0.627 → ≈ −477,200¢ | `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE`, `#environmentalQualityBreakdown` | source-verified |

## Notes

- `createSoil('clay_loam')` gives N = 32.5 + 25 = 57.5 kg/ha, P = 20, K = 150, pH 5.9. Against the scoring references (N 95, P 38, K 200), the initial factor is `((0.605 + 0.526 + 0.75) / 3) = 0.627` before compaction/deep/stone write-downs (`compaction` and `deepCompaction` default 0, `stoneLoad` absent unless an auction sets it). So the C quarter is written down in book NAV on acquisition.
- `phQualityFactor` is applied to quality in `agronomy.ts`; `pH 5.9` is below the optimal 6–7 band and lime raises it, so the lime path is consequential in the yield/quality chain.
- In the source docs, the stated `clay_loam` N baseline is not literally 52.5; the code computes 57.5 (n/a) — the value above is the source arithmetic from the `min`/`max` midpoint.
- `soil.ts#prepare` etc. are not duplicated; the live `soil.ts` `waterStress` is used (the older `yield.ts#waterStress` alias also re-exports).

## Stage verdict

**Fully functional (source-verified)** — the soil state, lime/amendment path, and the soil-quality NAV adjustment are all live and reach yield/quality and NAV.

