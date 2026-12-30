# Stage 4 — Soil state and quality

## Verdict

**Partially functional.** The soil model, texture physics, pH and nutrient sufficiency, lime
application and the soil-quality NAV bucket are all live. The gap is zoned ground: the NAV bucket
reads only `field.soil`, and zone soils never roll up to it, so per-zone soil improvement has no
NAV consequence.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Soil creation and texture properties | `soil.ts#createSoil`, `#SOIL_TEXTURES`, `#SOIL_NITROGEN_BASELINES` | source-verified | `createSoil` seeds water, nitrogen, pH, OM, bulk density from texture |
| Water capacity by texture | `soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture` | source-verified | called from `createSoil` and the water flux |
| pH and nutrient factors | `soil.ts#phQualityFactor`, `#nutrientSufficiency` | source-verified | consumed by `agronomy.ts:2052/2343` (field and zone quality) and `crop-nutrients.ts` |
| Lime application | `soil.ts#applyLime` | source-verified | `crop-operations.ts:752` (field) and `spatial-nutrients-spray-health.ts:1160` (`applyLimeToZones`) |
| Nutrient balance | `soil.ts#nutrientMassBalance` | source-verified | **test-only** — no production caller |
| Soil-quality NAV bucket | `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` | source-verified | `8_000`; factor clamped 0.5..1.1 with compaction / deep / stone write-downs |
| NAV bucket emitted | `scoring.ts#environmentalQualityBreakdown` | source-verified | `soilQualityCents` summed per field from `field.soil` only; called by `computeNav` / `computeDetailedNav` |
| Zoned soil NAV | `field-zones.ts#rollupSoilWeighted`, `scoring.ts#environmentalQualityBreakdown` | source-verified | `rollupSoilWeighted` has **0 production callers**; bucket never reads `zoneSoils` |

## End-to-end trace

- **Public tools / actions / schemas** — `soil_test` (soil sampling/analysis) and the field-work
  tools (`plant_field`, `fertilise_field`, `apply_lime`) that apply amendments. All are phase `*`
  or interactive; `soil_test` is validated in `field-work.ts#fieldWorkToolEntries` and charges a
  test fee.
- **Registration and availability predicate** — field-work entries are registered in
  `field-work.ts#fieldWorkToolEntries`; availability requires only the phase window (no domain
  prerequisite).
- **Handler** — `soil_test` records a sample and rolls a lab result; `apply_lime` resolves a work
  order and calls `applyLime`; for zoned fields `crop-zone-commit.ts:1828` calls
  `applyLimeToZones` over the plot soils.
- **Engine mutation** — `updateSoilWithFlux` (`agronomy-field-weather.ts:313`) advances the field
  soil water/nitrogen each tick; `applyLime` shifts pH; zone commit `writeZonePlots`
  (`crop-zone-commit.ts:2025`) writes the updated per-zone `zoneSoils`.
- **Scheduler / Night caller** — the agronomy system (`createAgronomySystem`) runs the soil flux
  every tick. Zone soil is *not* advanced by that tick (see F-04).
- **Persisted state and invariants** — `field.soil` and `field.zoneSoils[zoneId]` are `SoilState`.
  `assertRealismContracts` validates the zone object shape; `assertStateInvariants` validates the
  soil fields themselves via the core soil invariants.
- **Observation / alert** — `get_field_status` publishes `soil_class` and per-zone summaries;
  `observe-alerts.ts` publishes lime staleness and nutrient advisory rows. Field-level soil reads
  use `field.soil`, which is not a zone roll-up.
- **Ledger / NAV settlement** — `environmentalQualityBreakdown` computes
  `acres * 8_000 * (soilQualityFactor - 1)` per field where `soilQualityFactor` is the mean N/P/K
  sufficiency ratio multiplied by compaction, deepCompaction and stone factors, clamped 0.5..1.1.
  It is a live NAV adjustment, but on `field.soil` only.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | partial — zone soil changes do not reach `field.soil` or the NAV bucket |
| Observable | pass |
| Settled / durable | pass for `field.soil`; zone soil persists but is not consumed by NAV |
| Repeatable / economical | not re-probed |

## Findings

- **F-01** (High) — `rollupSoilWeighted` is dead; `environmentalQualityBreakdown` ignores
  `zoneSoils`.
- **F-05** (Low) — `nutrientMassBalance` has only test callers; it is a diagnostic helper, not a
  settlement authority.

