# Stage 7 — Live callers

## Question

Trace live callers of the four deposit helpers and the other named helpers: are they reached from a tool-driven work order, or only from tests / nowhere?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health:43-47` presents `applyFertilizerToZones`, `applyManureToZones`, `applyCropNutrientUptakeToCell`, `spreadPestZoneToZone`, `spatialNutrientSprayThresholdTable`, `N_BURN_FLOOR`, `PK_BURN_RATIO_TRIGGER`, `SPRAY_OVER_RATE_TRIGGER`, `burnFactorsForSoil`, `sprayDamageForDeposit`, `bufferMaskBlocked`, `qDayForCell`, `qDayRollup` as the live spatial health path. `lat.md/spatial-internals.md#Coverage masks:37-41` does the same for `rasterizePasses`/`workedFraction`. `lat.md/tool-domains.md#Work-order tools:25-29` describes the work-order create/activation chain. `lat.md/engine-support.md#Zone commits and spatial health:55-59` names the zone commit entry points.

## What works

The full caller scan (`p06-callers.ts`, excluding definitions and comment lines) found:

| Helper | Non-definition call sites in `src/` |
|---|---|
| `applyFertilizerToZones` | `crop-zone-commit.ts:352` |
| `applySprayToZones` | `crop-zone-commit.ts:381` |
| `spreadPestZoneToZone` | `crop-zone-commit.ts:646, 655` |
| `sprayDamageForDeposit` | `crop-operations.ts:713`, `spatial-nutrients-spray-health.ts:699` |
| `sprayDriftTransport` | `spatial-nutrients-spray-health.ts:781` (inside `applySprayToZones`) |
| `qDayRollup` | `spatial/grid-tick.ts:652` (Night cell close) |
| `rasterizePasses` | `scheduler/work-orders.ts:712` (order coverage) |
| `workedFraction` | `scheduler/work-orders.ts:876` (discarded `void impliedAcres`) |

The live tool → settlement chain is real for fertilizer and spray: `fertilise_field`/`spray_field` (`tools/registry/field-work.ts:163-177,390-397`) → `createFertilizerWorkOrder`/`createSprayWorkOrder` (`registry-work-orders.ts:383,885`) → work order with `zones[]`/`effectData` → scheduler `runScheduler` → `newlyCompletedZones` (`scheduler/index.ts:447`) → `applyZoneCompletion` + `applyZoneDECommit` (`:452,472`) → `applyFertilizerToZones`/`applySprayToZones`/`applySpilloverProducer`. `p02`/`p04a` drove this chain end-to-end through `invokeTool` and observed zone logs, zone N, and zone spray damage.

## What is broken or missing for an AI agent

Zero non-definition callers (dead or advisory in `src/`):

- `applyManureToZones` — the entire per-zone manure path is unpublished-to-live; `grazing.ts#penManureZoneSpread:551` builds its input but is itself uncalled.
- `bufferMaskBlocked` — setbacks are never masked per cell/zone.
- `applyCropNutrientUptakeToCell` — the Liebig + burn per-cell kernel never runs.
- `qDayForCell` — Night close uses `kernels.ts#closeDayCell` (`grid-tick.ts:625`) and `qDayRollup`, not this helper.
- `zoneLabelCheck` — mentioned only in comments at `tools/work-order-label-checks.ts:223,252`; the live zone gate `checkZoneSprayBlocks` uses `checkApplicationLabel` directly.
- `spatialNutrientSprayThresholdTable` — referenced only in the module header comment (`spatial-nutrients-spray-health.ts:6`).

Additional wiring defects on live helpers:

- `applyZoneDECommit` at `scheduler/index.ts:472-478` omits `seed`; the spillover producer falls back to `'farmbench'` (`crop-zone-commit.ts:639`). The unzoned fan-out call at `:1229-1236` does pass it.
- `workedFraction`'s only caller computes a sanity value and immediately discards it (`work-orders.ts:876-877`).
- `sprayDamageForDeposit`'s field-level caller (`crop-operations.ts:713`) uses raw `effectData.rateLPerAcre` as the deposit, bypassing drift/calibration/setup; the zone-level path uses `sprayOutcomeForCell`.

## Fix

1. Wire the six dead helpers into the live zone-commit/manure/label paths (see stages 3–6) or remove them and update `lat.md/spatial-internals.md#Cell nutrient and spray health`; a published helper with no caller is worse than no helper because it reads as a guarantee.
2. Pass `seed` at `scheduler/index.ts:472-478` so spillover draws are seed-addressed like every other RNG domain.
3. Make `workedFraction` a real gate (`assert` within one-cell epsilon) instead of `void impliedAcres`.
4. Add a test that enumerates `spatialNutrientSprayThresholdTable` helpers and fails if any named kernel has no production caller, so dead seams cannot reappear silently.

## Evidence citations

`p06.out` full caller table; `p02.out`/`p04a.out` end-to-end dispatcher chains; `src/farmbench/engine/scheduler/index.ts:447-478,1225-1236`; `src/farmbench/engine/crop-zone-commit.ts:90-110,352-389,628-671`; `src/farmbench/tools/registry/field-work.ts:163-177,390-397`; `src/farmbench/tools/work-order-label-checks.ts:215-271`; `lat.md/spatial-internals.md#Cell nutrient and spray health:43-47`, `lat.md/engine-support.md#Zone commits and spatial health:55-59`.
