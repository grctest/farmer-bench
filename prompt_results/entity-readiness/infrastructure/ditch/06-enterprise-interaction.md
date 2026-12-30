# 6. Interaction with the enterprise it serves

## Scope

Find a **live** consumer of this ditch's condition. `structureProvidesService`
is only for barn/shed and `failedStorageSpoilageFactor` only for a linked bin,
silo or flower cooler. If nothing reads the ditch condition, record the finding.

## Verdict

**Partially functional.** There is one live condition consumer — the tile
drainage coefficient (`field.drainage.assetServiceFactor`) — and two coarse
consumers that read only the `failed` flag (field block, drainage derate). The
promised general field derate (`field.infrastructureServiceFactor`) is written
but never read ([DITCH-04](findings-and-fixes.md)), and a healthy ditch
has no positive service ([DITCH-05](findings-and-fixes.md)).

## Live-consumer search (repository-wide, non-test)

| Symbol / path | Readers found | Verdict |
|---|---|---|
| `field.drainage.assetServiceFactor` | `engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (line 275) → `agronomy-field-weather.ts` (daily drainage), `engine/scoring.ts#fieldTileValueCents`, observation/status reads | **live** (tiled fields only) |
| `field.infrastructureServiceFactor` | only `infrastructure-service.ts` line 277 (its own equality check) | **dead** (DITCH-04) |
| `infrastructureKindFactor` | `get_infrastructure_status`, `projectAssetWatch`, `water-operations.ts` (pump/well), `farm-security.ts` (fence/gate), `power-system.ts` (generator) | live for other kinds; for `ditch` only the status/watch read |
| `infrastructureBlocksField` | `engine/scheduler/index.ts` (4 gates) | live: blocks all field work on the field |
| `failedInfrastructureKinds` | `engine/housing.ts#validatePastureAssignment`, `tools/registry/field-work-irrigation-gates.ts` | live but over-broad for pasture (DITCH-12) |
| `structureProvidesService` | only `state.structures` (barn in `tools/registry/housing.ts`; shed in `tools/registry/machinery-logistics.ts`) | not a ditch path |
| `failedStorageSpoilageFactor` | `engine/crop-quality.ts`, `engine/market-system.ts`, `tools/registry/storage.ts`, `observe-views-slices.ts` | only linked `grain_bin`/`silo`/`flower_cooler`; not a ditch path |
| `infrastructureAssetNavValueCents` | `engine/scoring.ts#collectRawSums` | live: NAV scales with the ditch condition and writes down on `failed` |
| `drainageRunoffStampsFor` | `floodRunoffExposureBonusPct` (infrastructure-assets.ts 3058) → `applyFloodAssetExposure` | live: a newly failed drainage asset adds up to +10% flood damage on its field |

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed path (tile drainage) | pass | source-verified | `install_tile` tool (phase M/A/E) creates `FieldDrainage`; `effectiveDrainageCoefficientMmPerDay` multiplies `assetServiceFactor` |
| Effect is persisted | pass | source-verified | `applyInfrastructureServiceDerates` writes `field.drainage.assetServiceFactor` on every inventory mutation |
| Effect changes a dependent read | pass | source-verified | `effectiveDrainageCoefficientMmPerDay` in `agronomy-field-weather.ts` (waterlogging/trafficability), `fieldTileValueCents` in scoring, `get_drainage_status` |
| General derate consumed | **fail** | source-verified | `field.infrastructureServiceFactor` has no reader — DITCH-04 |
| Positive service for healthy ditch | **fail** | source-verified | `infrastructureKindFactor` returns 1 with no asset and 1 with a healthy asset — DITCH-05 |
| Failed flag effect | pass | source-verified | block + 0.45 drainage derate + 15-point penalty + NAV write-down |
| Not only a notice | pass | source-verified | the derate is persisted in `field.drainage` and read live; the NAV changes |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_drainage_status` (phase `*`, read) exposes `infrastructureServiceFactor: drainage.assetServiceFactor`; `install_tile` creates the tile system | source-verified |
| Engine mutation | `engine/infrastructure-service.ts#applyInfrastructureServiceDerates` (261–289) writes the two field factors; called from every asset mutation | source-verified |
| Downstream engine | `engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (267–285); `engine/agronomy-field-weather.ts` (198–200); `engine/scoring.ts#fieldTileValueCents` (824–843) | source-verified |
| Scheduler/Night | none for this seam (the block is in the scheduler; the drainage factor is applied during agronomy ticks) | source-verified |
| Persisted state & invariants | `field.drainage.assetServiceFactor`, `field.infrastructureServiceFactor`; `assertFieldDrainage` in tile-drainage serves as the local bound check | source-verified |
| Observation/alert | `get_drainage_status` row; `get_infrastructure_status.serviceFactor`; `assetWatch` row `affects: ['field_access','drainage']` | source-verified |
| Ledger/NAV | no direct cash; tile value in NAV is scaled by the effective coefficient ratio | source-verified |
| Exact source symbols | `applyInfrastructureServiceDerates`, `drainageAssetServiceFactor`, `effectiveDrainageCoefficientMmPerDay`, `fieldTileValueCents`, `failedInfrastructureKinds` | source-verified |

## Detail — what the ditch actually changes

1. **Failed block** — all field orders pause (`infrastructureBlocksField`).
2. **Drainage coefficient** — a tiled field's coefficient × 0.45 (when failed) or
   × the linear condition factor.
3. **NAV** — the asset bucket is `basis × condition/100 − repairCostCents` when
   failed; a failed ditch also drops the `fieldTileNavCents` bucket through (2).
4. **Flood exposure** — a newly failed drainage asset stamps a runoff amount that
   raises that field's next flood damage by up to +10 points
   (`FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`).
5. **General field factor** — written but never read (DITCH-04).

## Evidence class

`source-verified`. No runtime probe was run.

