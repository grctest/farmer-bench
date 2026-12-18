# Stage 4 — Soil state and quality (field history)

**Verdict: Fully functional** [source-verified]. Runtime not re-probed.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_field_status` publishes soil-class/texture-derived reads; lime/fertilizer work-order tools exposed. |
| Reachable | Pass | Soil reads available in any phase; amendment tools gated by cash/inventory/capacity. |
| Executed | Pass | `applyLime`/`applyNutrients` mutate `field.soil`; nutrient/quality helpers run in agronomy tick. |
| Effective | Pass | Texture water capacity, N/P/K sufficiency and pH reach biological yield and NAV. |
| Observable/recoverable | Pass | `nutrientSufficiencyBand`, `applyLime(...).ph` projection in `observe-views.ts:3525,3589`; status soil reads. |
| Settled/durable | Pass | `computeNav` soil-quality NAV bucket survives tick/year; validated by `assertNonNegative`/land invariants. |
| Repeatable/economical | Pass (technical) | Same factors each tick; economics not probed. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| `createSoil` and texture baselines exist | `soil.ts#createSoil`, `#SOIL_NITROGEN_BASELINES`, `#SOIL_TEXTURES` | source-verified | Opening soil truth |
| Texture water capacity bounds | `soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture` | source-verified | Feeds trafficability/flux |
| pH and nutrient sufficiency reach growth | `soil.ts#phQualityFactor`, `#nutrientSufficiency`; `crop-nutrients.ts:261` | source-verified | Multiply into nutrient quality in `agronomy.ts:2019` |
| `applyLime` / `nutrientMassBalance` mutate soil | `soil.ts#applyLime` (caller `registry-work-order-lime.ts:210`, `crop-operations.ts:749`), `soil.ts#nutrientMassBalance` | source-verified | Live work-order path |
| NAV soil adjustment is live at 8,000¢/acre | `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000:406`; bucket `:484-485,579,624-626,735` | source-verified | `acres * 8_000 * (factor - 1)` |
| 0.5–1.1 clamp with compaction/deep/stone write-downs | `scoring.ts:605-623` | source-verified | `Math.max(0.5, Math.min(1.1, ...))`; compaction ×0.2, deep ×0.08, stone ×0.15 |
| Zone soil truth reaches NAV/quality | `field-zones.ts#fieldZonesYieldFactor:175`; `crop-zone-commit.ts#applyLimeToZones:1376`; `realism/zone-nav.ts#zoneCropValues` | source-verified | `standard` absent-zone path unchanged |

## Complete trace

- **Public tool/action & schema:** `get_field_status` (soil reads), `apply_lime`/lime work order, fertilizer/nutrient work orders, `get_soil_test`-style reads as registered.
- **Registration & availability predicate:** work-order registry entries with cash/inventory/phase gates; `TOOL_REGISTRY` single entries.
- **Handler:** lime handler → `applyLimeWorkOrder` (`crop-operations.ts:684`) → `applyLime`; nutrient handler → `applyNutrients`.
- **Engine mutation:** `field.soil.ph`, N/P/K, and foundation seams (`compaction`, `deepCompaction`, `stoneLoad`).
- **Scheduler/Night caller:** agronomy tick reads `phQualityFactor`/`nutrientSufficiency` every tick (`agronomy.ts:2019`); Night `computeNav` recomputes the soil bucket.
- **Persisted state & invariants:** `SoilState` in `FieldState.soil`; `assertNonNegative`, land invariants; `assertStateInvariants` sweep.
- **Observation/alert:** `get_field_status` soil block; `observe-views.ts` nutrient sufficiency band and projected pH.
- **Ledger/NAV settlement:** `soilQualityCents` signed NAV sub-bucket; no double count with `environmentalQuality` (separate bucket).
- **Exact source symbols:** `soil.ts#createSoil`, `#SOIL_NITROGEN_BASELINES`, `#SOIL_TEXTURES`, `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#phQualityFactor`, `#nutrientSufficiency`, `#applyLime`, `#nutrientMassBalance`; `scoring.ts#computeNav`, `#SOIL_QUALITY_CENTS_PER_ACRE`.
