# Stage — Soil state and quality — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| createSoil + texture baselines live | SV | `soil.ts#createSoil/#SOIL_NITROGEN_BASELINES/#SOIL_TEXTURES` | PASS |
| Field capacity / wilting point / pH / sufficiency | SV | `soil.ts#fieldCapacityMmForTexture/#wiltingPointMmForTexture; crop-quality.ts#phQualityFactor` | PASS |
| Lime and nutrient mass balance reach yield | SV | `soil.ts#applyLime; crop-nutrients.ts#nutrientMassBalance` | PASS |
| SOIL_QUALITY_CENTS_PER_ACRE=8000 is live NAV adjustment | SV | `scoring.ts:251,395,845` | PASS — 0.5–1.1 clamp and write-downs applied |

## Complete trace

- **Tool**: `apply_lime` / soil read actions via registry work-order-lime.ts and get_field_status.
- **Schema**: fieldId, rate/unit args admitted by the exported schema.
- **Availability**: Gated by cash, lime inventory and a lime-capable spreader through `availableToolsForState`.
- **Handler**: `applyLime` mutates soil pH and nutrient pools; `nutrientMassBalance` enforces pool conservation.
- **Mutation**: Soil pH, organic matter and N/P/K persist; write-downs (compaction/deep/stone) applied in scoring.
- **Night**: Soil flux and nutrient uptake applied in the crop-completion Night path.
- **State**: FieldState.soil persists across ticks; invariant checks reject duplicate soil-test ids (invariants.ts:572).
- **Observation**: get_field_status publishes texture, organicMatterPct, N/P/K, ph, waterFilledPoreSpace, stoneLoad (observability.ts:525-575).
- **Ledger**: Lime purchase posts once through input order settlement; soil quality value adjusts NAV once at scoring.ts:395.

## Open findings for this stage

- `L-01` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `soil.ts#slopePctForField / #coverFractionForField / #runoffForField / #nitrateLeachingKgHa`, `water-rights.ts#withFieldSetbacks`. No dispatcher probe, live provider, `bun test` or full suite was run.
