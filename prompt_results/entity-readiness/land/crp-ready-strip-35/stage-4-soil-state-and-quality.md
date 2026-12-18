# Stage 4 — Soil state and quality

**Verdict: Fully functional.** Texture-based soil truth reaches biological yield, and the C ground's soil-quality NAV adjustment is live. Evidence: source-verified. Persona: seed `1`, standard/ruleset with zones+grid, 365 days; runtime not re-probed.

## Complete trace

| Gate | Symbol / path | Registration | Handler → mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `get_soil_report`, `get_field_status`, `apply_lime` / variable-rate lime | `observe.ts`/`observability.ts` phase `*`; field-work domain | — | — | `soil` block (texture, OM, N/P/K, pH), `soilClass` | — | `observability.ts:591–599`; `tool-catalog.md` | source-verified |
| Reachable | soil actions | field exists; phase M/A/E for lime; work-order gates | — | — | — | — | `tools/registry-work-order-lime.ts#createLimeWorkOrder` | source-verified |
| Executed | `createSoil(texture)` | acquisition maps C → `clay_loam` via `soilTextureForClass` | seeds texture-based water/nutrient state | `FieldState.soil` | — | — | `leases.ts:146–150,993`; `land-auctions.ts:37–42,63`; `soil.ts:191–193` | source-verified |
| Executed | `updateSoilWithFlux` | agronomy Night/field weather | applies water & nutrient movement | `field.soil` | — | — | `soil.ts:521`; `agronomy-field-weather.ts:319` | source-verified |
| Effective | `fieldCapacityMmForTexture` / `wiltingPointMmForTexture` | createSoil | set field capacity/wilting point for the texture | soil water bounds | soilWaterMm, waterFilledPoreSpace | — | `soil.ts:192–193,265–270` | source-verified |
| Effective | `nutrientSufficiency`, `phQualityFactor` | agronomy/nutrient demand | fold N/P/K and pH into daily quality and biological yield | stand `dailyQuality` / initial quality | field decision projection | — | `soil.ts:754,818`; `agronomy.ts:2019`; `crop-nutrients.ts:261`; `nutrient-demand.ts:750,772` | source-verified |
| Effective | `SOIL_NITROGEN_BASELINES`, `dailyNitrogenMineralizationKgHa`, `nutrientMassBalance` | soil tick | baseline N + mineralization/denitrification; mass balance reconciles pools | `soil.nitrogenKgHa` etc. | — | — | `soil.ts:103,1015–1138` | source-verified |
| Executed | `applyLime` | lime work order / crop operation | raises pH at incorporated rate (surface 30% curve) | soil pH, lime stamp | advisory pH preview via `limeStaleStatus` | priced work order once | `soil.ts:733`; `crop-operations.ts:749`; `registry-work-order-lime.ts:210` | source-verified |
| Effective | `coverFractionForField`, `nitrateLeachingKgHa` (new conservation authorities) | field reads / soil water | cover % and nitrate leaching derived from persisted field state | none beyond reads | `coverPct`, `nitrateLeachingKgHa` in field status | — | `soil.ts:494,1383,1421`; `observability.ts:2552,2698`; `observe-views.ts:3672` | source-verified |
| Settled / NAV | `SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, clamp 0.5–1.1, compaction 0.2 / deep 0.08 / stone 0.15 write-downs | `environmentalQualityBreakdown` → `navCore` → `computeNav`/`computeDetailedNav` | signed per-field adjustment | survives tick/year (field soil state) | `get_nav_breakdown` | NAV once; forced basis soil overlay haircut 0 (book-only) | `scoring.ts:406,569–627,857,1104,1275` | source-verified |
| Repeatable | soil persists across year boundary | — | — | `field.soil` in state | — | — | `state-model.md#Core and extensions` | source-verified |

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `createSoil`, `SOIL_NITROGEN_BASELINES`, `SOIL_TEXTURES` exist and seed texture truth | `soil.ts:27,103,191` | source-verified | Pass |
| `fieldCapacityMmForTexture`, `wiltingPointMmForTexture` reach soil state | `soil.ts:265–270`, used at `192–193` | source-verified | Pass |
| `phQualityFactor`, `nutrientSufficiency` reach biological yield | `agronomy.ts:2019`; `crop-nutrients.ts:261`; `nutrient-demand.ts:750,772` | source-verified | Pass |
| `applyLime` mutates soil and is live | `crop-operations.ts:749`; `registry-work-order-lime.ts:210` | source-verified | Pass |
| `nutrientMassBalance` reconciles pools | `soil.ts:1015,1138` | source-verified | Pass |
| `SOIL_QUALITY_CENTS_PER_ACRE = 8_000` with 0.5–1.1 clamp and compaction/deep/stone write-downs is a live NAV adjustment for C ground | `scoring.ts:406,605–626,857` | source-verified | Pass |
| The adjustment applies to `program_eligible` ground like any field (feature-neutral) | `environmentalQualityBreakdown` iterates all `state.fields` without feature filter (`:580`) | source-verified | Pass |

## Findings

- None in this stage. `coverFractionForField` / `nitrateLeachingKgHa` are confirmed current conservation-effect authorities (not the legacy advisory calculators).

## Resolved since prior audit

- Synthetic-N pH drift now delegates to `soil.ts#acidificationPhDelta` (single capped authority); lime staleness uses the within-horizon `LIME_STALE_DAYS_WITHIN_HORIZON` so a 365-day run can mature/retest it (`lat.md/crops.md#Soil`) — no open defect for this entity.
