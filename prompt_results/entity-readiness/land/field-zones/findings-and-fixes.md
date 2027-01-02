# Findings and fixes

Re-derived from the current `src/` tree on 2026-12-29 for
`prompts/plan-prompt/land-07-field-zones.md`. Evidence class: `source-verified` only — no
dispatcher probe was executed.

## Ranked findings

### F-01 — High — Zone soil truth never rolls up to field soil or NAV

- **Where:** `src/farmbench/engine/field-zones.ts#rollupSoilWeighted` (0 production callers);
  `src/farmbench/engine/field-zones.ts#createFieldZones` (`zoneSoils[zone.id] = { ...field.soil }`);
  `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (`soilQualityCents` reads
  `field.soil` only).
- **Reality:** zone commits write `field.zoneSoils`, but no path folds the zone soils back into
  `field.soil`, and the soil-quality NAV bucket reads the field mean. Committing a zone layout
  also overwrites any previously persisted zone soil with the field mean.
- **Impact:** zone lime/fertilizer/irrigation investment has no `soilQualityCents` NAV effect and
  disappears on re-plan; field-level soil reads (and the field-level trafficability/drainage
  assumptions) can structurally diverge from the zone truth.
- **Fix:**
  1. In `crop-zone-commit.ts#writeZonePlots`, after updating `zoneSoils`, set
     `soil: rollupSoilWeighted(zones.map(z => ({ acres: z.acres, soil: zoneSoils[z.id] })))`.
  2. In `field-zones.ts#createFieldZones`, preserve an existing `field.zoneSoils[zone.id]` when
     the zone id survives instead of `{ ...field.soil }`.
  3. In `scoring.ts#environmentalQualityBreakdown`, price `field.zoneSoils` acres-weighted when
     present (or rely on (1)).
- **Positive regression:** split `F-001` into two zones, lime only `Z-01`, run a zone commit,
  and assert `soilQualityCents` (and `field.soil.ph`) moved for the limed zone.
- **Negative regression:** a field with no `zones`/`zoneSoils` keeps byte-identical
  `soilQualityCents` and `computeNav` output (no double count, no `rollupSoilWeighted` throw).

### F-02 — High — `zoneSpray` is declared and read but never written

- **Where:** `src/farmbench/engine/state/field-state.ts#zoneSpray` (declared),
  `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` (reads
  `input.field.zoneSpray ?? {}` at `:436`). No writer exists anywhere in `src/`.
- **Reality:** `checkZoneSprayBlocks` falls back to `fieldAnnualApplied` for every zone, so the
  per-zone annual rate cap and per-zone PHI/REI persistence are never exercised.
- **Impact:** a zoned agent can exceed a per-zone annual label rate without a refusal; the label
  readout over-promises per-zone accounting.
- **Fix:** in `crop-zone-commit.ts#writeZonePlots`, write `field.zoneSpray[plot.id]` from the
  applied `ZoneApplicationLogEntry` rows (`sprayRateYearIndex`, `sprayRateByProduct`,
  `pesticidePhiUntilYear/Day`), mirroring the `zoneApplicationLogs` write; on a zone harvest,
  clear the zone's `sprayRateByProduct` for the new crop year.
- **Positive regression:** two zones, apply the max annual rate to `Z-01`, then a second spray
  naming `Z-01` returns `LABEL_VIOLATION` for `Z-01` while a spray naming only `Z-02` passes.
- **Negative regression:** a legacy whole-field spray with no `zoneId` keeps the same field-level
  annual cap and identical result.

### F-03 — Medium — Per-zone history diverges on re-plan

- **Where:** `src/farmbench/engine/field-zones.ts#createFieldZones` (rebuilds `zones` without
  `priorCropHistory`, preserves only `field.zoneHistories`);
  `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone` (reads `zone.priorCropHistory` only);
  `src/farmbench/engine/field-history.ts#withFieldZoneHistories`.
- **Reality:** `define_management_zones` keeps `zoneHistories` but drops each zone object's
  `priorCropHistory`, so `rotationPenaltyForZone` resets to no penalty even though the published
  zone history shows previous crops.
- **Impact:** a re-planned field can plant the same crop repeatedly without the documented
  rotation penalty — an economically exploitable gap.
- **Fix:** in `createFieldZones`, seed `priorCropHistory` for each zone from
  `mirrored.zoneHistories?.[zone.id]` before returning; or make `rotationPenaltyForZone` accept
  `field.zoneHistories[zoneId]` as its history source.
- **Positive regression:** grow two consecutive corn seasons on `Z-01`, re-run
  `define_management_zones` with the same ids, plant corn again and assert `penaltyFactor < 1`.
- **Negative regression:** a fresh field with no zone history returns `penaltyFactor === 1`.

### F-04 — Medium — Zone water state is stale and partly undeclared

- **Where:** `src/farmbench/engine/agronomy-field-weather.ts#updateSoilWithFlux` (field soil
  only); `src/farmbench/engine/crop-zone-commit.ts#writeZonePlots` (`zoneSoils` unchanged
  outside commits); `src/farmbench/engine/water-rights.ts:1967` (writes undeclared
  `zone.soilWaterMm`); `src/farmbench/engine/observe.ts:6179` (reads it); `ZoneState` in
  `realism-contracts.ts` lacks `soilWaterMm`.
- **Reality:** the daily water balance, tile drainage and ET apply to `field.soil`. Zone soils
  keep whatever water value the last commit left them. `buildObservation` reads a property the
  contract does not declare.
- **Impact:** per-zone water stress and trafficability are computed from stale zone water; the
  same zone water is written in two disconnected places (`zone.soilWaterMm` and
  `zoneSoils[id].waterMm`).
- **Fix:** advance `zoneSoils[id].waterMm` each tick (proportional flux or a zone soil kernel),
  and have `buildObservation` read `field.zoneSoils?.[zone.id]?.waterMm`. Remove
  `zone.soilWaterMm` or add it to the frozen `ZoneState` contract.
- **Positive regression:** dry the field for 30 days with no irrigation and assert every zone's
  `zoneSoils[id].waterMm` fell.
- **Negative regression:** one-zone field with `zone.acres === field.acres` matches the field
  soil water at every tick.

### F-05 — Low — `nutrientMassBalance` has only test callers

- **Where:** `src/farmbench/engine/soil.ts#nutrientMassBalance`; callers only in
  `tests/unit/engine/soil.test.ts` and `tests/property/engine/soil.test.ts`.
- **Impact:** diagnostic only; no settlement or invariant consumes it. Document it as a test-only
  helper or wire it into the soil invariant.
- **Fix:** either add a conservation assertion in `assertStateInvariants` or annotate the export
  `@intentional-unwired`.
- **Positive regression:** a soil flux that moves N from nitrate to ammonium still balances.
- **Negative regression:** an arbitrary N increase without a matching flux is reported.

### F-06 — Low — Runoff readout uses a slope heuristic instead of `runoffForField`

- **Where:** `src/farmbench/engine/observe-views.ts:5613-5621` (slope from
  `field.soilClass.startsWith('C') ? 6 : …`) vs `src/farmbench/engine/soil.ts#runoffForField`
  (used by `automation.ts:357` and `observability.ts:2694`).
- **Impact:** the erosion readout can disagree with the settlement runoff for the same field.
- **Fix:** replace the local slope/cover block with `runoffForField({ field, precipMm })`.
- **Positive regression:** the readout and `runoffForField` agree for the same persisted field.
- **Negative regression:** a field with `slopePct` acknowledged keeps the same result.

### F-07 — Low — Microclimate is absent from `get_field_status`; helper is dead

- **Where:** `src/farmbench/tools/registry/observability.ts#getFieldStatus` (no microclimate
  field) vs `getFieldMicroclimate`; `src/farmbench/engine/crop-zones.ts#microclimateForField`
  (0 callers).
- **Impact:** the agent must know to call a separate tool; the exported helper is unreachable.
- **Fix:** add a compact microclimate block to `get_field_status` (or remove
  `microclimateForField` if superseded by `microclimateForIdentity`).
- **Positive regression:** `get_field_status` shows the same frost-pocket offset as
  `get_field_microclimate`.
- **Negative regression:** a field with no microclimate keeps the block absent.

### F-08 — Low — Unwired helpers (`zoneStandPlanterParity`, `rotationPenaltyForZonedStore`)

- **Where:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (0 production callers);
  `src/farmbench/engine/field-history.ts#rotationPenaltyForZonedStore` (0 production callers).
- **Impact:** documentation reads as if they are wired; they are test-only parity/helper surfaces.
- **Fix:** wire `zoneStandPlanterParity` into the zoned planting commit assertion, or drop it;
  annotate `rotationPenaltyForZonedStore` as an advisory/test helper.
- **Positive regression:** a zoned plant whose stand population/depth/down-force match the
  request asserts `true` through the production path.
- **Negative regression:** a mismatched stand fails the assertion loudly.

### F-09 — Low — Zone briefing alerts miss soil/spray advisories

- **Where:** `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` and
  `#isWakeWorthy` (only `ZONE_STRESS_ALERT`, `PEN_HEALTH_ALERT`, `WITHDRAWAL_ACTIVE`).
- **Impact:** zone spray-rate and soil advisories do not appear in the zone briefing.
- **Fix:** extend `buildZoneAlerts`/`zoneBriefingAlerts` to map the existing zone advisory
  sources into `AlertObservation` rows.
- **Positive regression:** an oversprayed zone yields a warn briefing row.
- **Negative regression:** a clean zone yields no row.

### F-10 — Low — `zoneWorkOrderSlice` is read-only, not a slicing authority

- **Where:** `src/farmbench/engine/realism/zone-observation.ts#zoneWorkOrderSlice`.
- **Impact:** naming only; the actual slice binding is `resolveZoneRequest` and the order's
  `zoneId`/`zones` fields. No behavioural defect.
- **Fix:** rename or document for clarity; no behaviour change needed.

### F-11 — Low — `fieldZonesYieldFactor` and `rollupZoneScalars` are readouts

- **Where:** `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor`,
  `#rollupZoneScalars` (only caller `describeFieldZones`).
- **Impact:** the prompt's wording implies they roll yield into the lot; in fact yield potential
  is applied at `plantZone` (`yieldPotentialPct/100`) and rolled into the lot at harvest.
- **Fix:** documentation change noting the readout role (code is correct).
- **Positive regression:** `get_management_zones` reflects the acre-weighted yield factor.
- **Negative regression:** a 100%-potential zone reports `yieldFactor === 1`.

### L-01 — Low — No `standard` ruleset to compare against

- **Where:** `src/farmbench/engine/run-config.ts#resolveRunConfig` (`rulesetId: 'realism_v1'`
  fixed), `invariants-advanced-systems.ts` (rejects any other id), `SPATIAL_DEFAULTS`
  (`zonesEnabled: true`, `gridEnabled: true`).
- **Impact:** the prompt's "absent zone keys stay bit-identical under `standard`" cannot be
  executed as a ruleset comparison. Structural safety (optional keys, `zoneCropValues` null
  fallback, `fieldZonesYieldFactor` 1) is still present.
- **Fix:** either add a `standard` ruleset selection or re-word the prompt/contract; the current
  `lat.md/spatial-realism.md` already states there is no toggle.
- **Positive regression:** a state built without zone keys passes `assertStateInvariants` and
  hashes identically with the zone code compiled in.
- **Negative regression:** `rulesetId: 'standard'` is rejected by the run-config invariant.

### L-02 — Low — Missed lease notice is an uplift, not a termination

- **Where:** `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`.
- **Impact:** the prompt describes a "deadline loss"; source applies
  `MISSED_NOTICE_RENT_UPLIFT_PCT` and names `request_rent_renegotiation`, matching
  `lat.md/land-water.md`.
- **Fix:** prompt expectation; no code defect (documented in stage 3).
- **Positive regression:** missing day 185 keeps the lease active with the uplifted rent and a
  renewal notice naming the renegotiation tool.
- **Negative regression:** giving timely notice before day 185 renews at the base rent.

### L-03 — Low — Advisory-only lease quotes

- **Where:** `lease-engine.ts#leaseImprovementCompensationCents`,
  `#leaseEarlyTerminationCents`.
- **Impact:** documented as advisory-only; confirmed no settlement caller. No defect.
- **Fix:** none.

## Notes

- Prior report files were replaced: this run re-derives every finding from the current tree.
- `prior/` and `probes/` were left untouched.
- No source, test, catalog, config or `lat.md/` file was modified.


## Implementation status (2027-01-01)

Every finding below was re-checked against the current `src/` tree before being fixed. Several
claims in the original source-only audit had already gone stale in the working tree (they are
noted as "already satisfied" with the evidence).

| Finding | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
; `engine/crop-zone-commit.ts#writeZonePlots` keeps the acre-weighted N/P/K + pH delta on `field.soil`; `engine/field-zones.ts#createFieldZones` keeps a surviving zone's `zoneSoils` entry | `tests/unit/engine/field-zones-readiness.test.ts` — "F-01 the soil-quality NAV bucket prices the acreage-weighted zone soil" |
| F-02 | High | Implemented and verified | `engine/crop-zone-commit.ts#writeZonePlots` writes `field.zoneSpray[plot.id]`; `#toZonePlots` seeds prior annual rate / MOA / REI / PHI from `zoneSpray` so the crop-year ceiling accumulates instead of resetting | `tests/unit/engine/field-zones-readiness.test.ts` — "F-02 a zone spray commit persists the per-zone annual spray rate", "F-02 an over-ceiling zone annual rate blocks only that zone" |
| F-03 | Medium | Implemented and verified | `engine/field-zones.ts#createFieldZones` seeds each surviving zone's `priorCropHistory` from `field.zoneHistories` on re-plan | `tests/unit/engine/field-zones-readiness.test.ts` — "F-03 re-planning zones keeps the surviving zone prior crop history" |
| F-04 | Medium | Implemented and verified | `engine/agronomy-field-weather.ts#advanceZoneSoilWater` (called from `settleFieldWeatherAndSoil`, wired in `engine/agronomy.ts`) advances every zone's `zoneSoils` water/temperature with the daily flux; `engine/water-rights.ts` irrigation now writes `zoneSoils[id].waterMm` (no shadow `zone.soilWaterMm`); `engine/observe.ts#buildObservation` reads the zone soil water first | `tests/unit/engine/field-zones-readiness.test.ts` — "F-04 a dry quarter-day flux draws down every zone soil water"; `tests/unit/engine/v3-water-irrigation-fixes.test.ts` (11 pass) |
| F-05 | Low | Already satisfied (re-verified) | `engine/soil.ts#nutrientMassBalance` is called by `#assertNutrientMassBalance`, which `#updateSoilWithFlux` calls on every agronomy tick | `tests/unit/engine/soil.test.ts` (existing mass-balance assertions) |
| F-06 | Low | Already satisfied (re-verified) | `engine/observe-views.ts` erosion/runoff readout uses `soil.ts#runoffForField` instead of the slope heuristic | source-verified |
| F-07 | Low | Already satisfied (re-verified) | `tools/registry/observability.ts#getFieldStatus` already publishes `microclimate: publishedFieldWeatherForField(field)`; the dead `crop-zones.ts#microclimateForField` was removed (asserted absent by `tests/unit/entity-readiness/land-flower-field-zones.test.ts`) | source-verified |
| F-08 | Low | Implemented and verified | `crop-zones.ts#zoneStandPlanterParity` is wired into `plantZone` and `crop-zone-commit.ts`; `field-history.ts#rotationPenaltyForZonedStore` documented `@intentional-unwired` (live path is `rotationPenaltyForFieldZone`) | source-verified |
| F-09 | Low | Implemented and verified | `engine/zone-observability.ts#buildZoneAlerts` emits `ZONE_SOIL_ALERT` (zone lags the acreage-weighted zone-mean quality by >= 0.15) and `ZONE_SPRAY_RATE_ALERT` (zone crop-year annual rate over the label ceiling); new types added to `ZONE_ALERT_TYPES` and the guidance map | `tests/unit/engine/field-zones-readiness.test.ts` — "F-09 an over-ceiling zone annual rate yields a zone briefing alert"; `tests/unit/engine/zone-observability-contract.test.ts` (8 pass) |
| F-10 | Low | Documented (no behaviour change) | `engine/realism/zone-observation.ts#zoneWorkOrderSlice` doc now states it is a read-only projection, not a slicing authority | source-verified |
| F-11 | Low | Documented (no behaviour change) | `engine/field-zones.ts#fieldZonesYieldFactor` and `#rollupZoneScalars` docs now say readout only; yield potential is applied at `plantZone` | source-verified |
| L-01 | Low | Reviewed, no code defect | single `realism_v1` ruleset; `lat.md/spatial-realism.md` already states there is no toggle | source-verified |
| L-02 | Low | Reviewed, matches docs | `lease-engine.ts#renewLeasesOnNoticeDay` applies `MISSED_NOTICE_RENT_UPLIFT_PCT`; matches `lat.md/land-water.md` | source-verified |
| L-03 | Low | Reviewed, advisory-only | `lease-engine.ts#leaseImprovementCompensationCents` / `#leaseEarlyTerminationCents` remain quotes | source-verified |

### Intentional behaviour changes

- `environmentalQualityBreakdown().soilQualityCents` now reads the acreage-weighted `zoneSoils`
  rollup for a field that carries zone soils. A zoned field whose zone soils differ from the
  field mean will move the soil-quality NAV bucket accordingly; a field with no `zones`/`zoneSoils`
  is byte-identical to before.
- `field.soil` no longer receives the ad-hoc `zone.soilWaterMm` shadow value from irrigation; the
  water is written to `field.zoneSoils[zoneId].waterMm` instead and the observation reads it there.
- `buildZoneAlerts` can now emit two extra advisory rows (`ZONE_SOIL_ALERT`, `ZONE_SPRAY_RATE_ALERT`).
  Both are relative/ceiling based, so a field whose zones match the zone mean and whose annual
  rates are inside the label emit nothing (the canonical opening stays silent).

### Golden / reference artifacts

No golden hash or reference artifact was regenerated. Measured on the canonical opening
(seeds `land07-zone-audit-2026`, `golden-1`, `3`), `environmentalQualityBreakdown`.soilQualityCents
moves from `-32,000` to `-33,824` (a 5.7% write-down change) after the zone rollup plus the
F-01b scaling fix. Any golden or reference artifact that seals a zoned opening's NAV therefore
needs recomputation before it is comparable again; it was deliberately left for the owner rather
than regenerated here.
