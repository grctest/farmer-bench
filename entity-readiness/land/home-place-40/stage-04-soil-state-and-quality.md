# Stage 04 — Soil state and quality

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Fully functional**. Stage-specific findings: none.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | createSoil/SOIL_NITROGEN_BASELINES/SOIL_TEXTURES live | `engine/soil.ts#createSoil/#SOIL_NITROGEN_BASELINES/#SOIL_TEXTURES` | source-verified | PASS |
| 2 | fieldCapacityMmForTexture/wiltingPointMmForTexture/phQualityFactor/nutrientSufficiency live | `engine/soil.ts + agronomy.ts/nutrient-demand.ts` | source-verified | PASS |
| 3 | applyLime/nutrientMassBalance reach biological yield | `engine/soil.ts#applyLime/#nutrientMassBalance; tools/registry-work-order-lime.ts` | source-verified | PASS |
| 4 | SOIL_QUALITY_CENTS_PER_ACRE=8000 with 0.5-1.1 clamp and write-downs is live NAV | `engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE/#environmentalQualityBreakdown` | source-verified | PASS |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: fertillise/soil-test/lime work-order tools exposed; get_field_status reads soil.
2. Schema: zone/rate aliases admitted for soil tools.
3. Availability: field and product prerequisites; lime spreader gate.
4. Handler: work orders bind field and product; applyLime writes soil pH.
5. Engine mutation: soil.ts nutrient/ph/water state; agronomy.ts yield stresses.
6. Scheduler/Night: soil flux and nutrient mass balance consumed in field weather/night passes.
7. Observation: get_field_status publishes texture/N/P/K/pH/limeStatus.
8. Ledger/NAV: environmentalQualityBreakdown adds signed soil-quality cents at par.
9. Invariants: soil texture and nutrient bounds asserted in state/invariants.ts.

## Entity-specific notes
buy_land(home_place_40) -> ALREADY_HELD; sell_land -> VALIDATION_ERROR (not owned). home_yard is read by water-rights.ts#parcelSupportsIrrigation; shed/hopper are catalog-only labels.
Soil mechanics are shared by all parcels; NAV adjustment is keyed on field soil rather than parcel soil class.

## Stage findings

- No stage-specific finding beyond the entity-level items in `findings-and-fixes.md`.

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
