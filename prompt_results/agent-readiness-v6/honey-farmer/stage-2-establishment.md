# Establishment — honey farmer

**Verdict: Fully functional for technical establishment — economics unproven (HNY-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manage_bees establish/place/plan_move` | one manage_bees registration (`apiary.ts:41`) | source-verified |
| Helpers | `parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan`, `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField` | helpers not public tools | source-verified |
| Site quality | `apiary-quality.ts#assessHiveSiting`, bloom bonus | live | source-verified |
| State | `createApiarySystem:854` persists colonies | live | source-verified |
| Economics | no apiary-only band | HNY-01 | committed-artifact |

## Trace

Colony acquisition, siting and move briefing are live with engine-derived site/bloom factors; helpers are correctly not public tools. No profitability claim (HNY-01).

## How to fix

Add apiary-only seed drivers with positive NAV assertions.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — HNY-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`. Historical stage analysis above is retained; no runtime probe was run.
