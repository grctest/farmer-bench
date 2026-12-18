# Stage 2 — Site and soil: best and worst ground

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `get_field_status`, `get_soil_report`, `get_crop_guide`
  (`tools/registry/observability.ts`, `tools/registry/observe.ts`), phase `*`,
  read-only. Planting/spraying/harvest actions in
  `tools/registry/field-work.ts#fieldWorkToolEntries` (orders 11–24.9).
- Availability predicates: field-work tools are phase-gated (M/A/E) and bind a
  machine/operator via `registry-work-order-activation.ts` and
  `engine/scheduler/machine-capability.ts`; reads are always available.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| Soil class yield multiplier, pH sufficiency, trafficability, reason | `engine/soil.ts#waterStress`, `#nutrientSufficiency`, `#phQualityFactor`, `#isTrafficable`, `#soilTrafficabilityReason` | source-verified |
| Texture → field capacity / wilting point / infiltration / conductivity; waterlogging & drainage | `soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour`; `tile-drainage.ts#drainedWaterloggingFactor` | source-verified |
| Compaction & stone penalty (small seed crusting) | `soil.ts#isTrafficable`/`soilTrafficabilityReason`; `soil-grading.ts` stone/oilseed bruise seam (`'canola'` listed at line 295); `soil-grading.ts#soilGradingQualityFactor` | source-verified |
| Per-field rain/hail variation shown before commit | `weather.ts#fieldWeather`, `spatial/weather-field.ts#hailSwathForDay`, `#cellWeatherInputs`; `observability.ts#get_field_status` weather outlook | source-verified |
| Rotation interval 2 for canola | `crop-quality.ts#ROTATION_INTERVAL_YEARS.canola = 2` | source-verified |
| Preceding canola raises pathogen pressure | `crop-quality.ts#rotationPathogenPressure`: canola has no host-group row → `isHost = (id === 'canola')`, so a recent canola raises pressure; consumed by `#refinedRotationQualityFactor` (line 675) | source-verified |
| **No legume +2% quality for canola** | `crop-quality.ts#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS = new Set(['canola'])`; `rotationQualityCreditEligibleSuccessor` gates the `factor *= 1.02` at lines 667–672 | source-verified |
| Favourable non-legume rotation neutral/correct | `refinedRotationQualityFactor` only rewards last ∈ {soybean, alfalfa, cover_mix} for eligible successors; canola ineligible; corn/wheat predecessors leave no bonus and no pathologen pressure | source-verified |
| Pollination (hives) visible | `get_crop_guide` pollination hint → `manage_bees`; `get_field_status` pollinationFactor/deficit | source-verified |

## Complete trace

- **Registration/availability:** reads always available; `plant_field` etc. in
  `field_work` domain, phase M/A/E, bind resources before seed consumption.
- **Handler → engine mutation:** soil state seeded by `soil.ts#createSoil`,
  advanced by `#updateSoilWithFlux`; grading in `soil-grading.ts`; field weather
  settled by `agronomy-field-weather.ts#settleFieldWeatherAndSoil`. Planting
  completion writes `plantingFitness` from rotation/soil truth
  (`crop-completion.ts#applyPlantCompletion`).
- **Scheduler/Night:** `createAgronomySystem` runs the per-field pass; Night
  drainage/soil flux in `tile-drainage.ts`/`soil.ts`.
- **Persisted state/invariants:** field `soil` and `fieldHistory` persist;
  `state/invariants.ts#assertStateInvariants` validates bounds; rotation
  history bounded to four seasons (`field-history.ts`).
- **Observation/alert:** `fieldDecisionProjection`, `soilTrafficabilityReason`,
  spray/planting deadline alerts name enabling tools.
- **Ledger/NAV:** soil quality and structure condition carry auditable NAV
  adjustments (`scoring.ts`, CHANGELOG environmental wave).
- **Repeatability:** zone/whole-field parity via `zonedRotationPenaltyFactor`
  and `mergeFieldZoneHistoriesToField`.

## Finding

CN-02 (Low): canola is absent from `ROTATION_PATHOGEN_HOST_GROUPS` (Sclerotinia),
so cross-host succession pressure from sunflower/dry bean to canola is not
priced. Same-crop canola pressure is live; the legume boundary is correct. See
`findings-and-fixes.md`.
