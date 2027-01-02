# Verification

Static verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Evidence class for this whole pass is `source-verified`; no fixed-seed dispatcher probe, `bun test`
run or live provider call was executed (no operator authorization was supplied).

## Verification parameters

- Seed: `land07-zone-audit-2026`
- Ruleset: `realism_v1`
- Cell size: `cellM: 5`
- Opening scenario: `standard`
- Horizon: 365 days (second year for persistence reasoning only)
- Field studied: `F-001` (40 ac, opening `Z-01`/`Z-02` strip zones via `buildOpeningStripZonesForField`)

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Engine/production occurrence |
|---|---|---|---|---|
| `field-zones.ts#createFieldZones` | yes | yes | yes | 2 (`define_management_zones`, `applyFieldZones`) |
| `field-zones.ts#assertFieldZones` | yes | yes | yes | 2 (`createFieldZones`, `buildFieldZonesFromPlan`) |
| `field-zones.ts#FIELD_ZONES_MIN/MAX` | yes | yes | yes | registry parser + invariants |
| `field-zones.ts#ZONE_YIELD_POTENTIAL_MIN/MAX` | yes | yes | yes | registry parser |
| `field-zones.ts#ZONE_ACRES_TOLERANCE` | yes | yes | yes | registry parser |
| `field-zones.ts#buildFieldZonesFromSamples` | yes | yes | yes | 1 (`createFieldZones`) |
| `field-zones.ts#buildFieldZonesFromPlan` | yes | yes | yes | 1 (`createFieldZones`) |
| `field-zones.ts#rollupZoneScalars` | yes | yes | yes | 1 (`describeFieldZones`) |
| `field-zones.ts#fieldZonesYieldFactor` | yes | yes | yes | 1 (`describeFieldZones`) |
| `field-zones.ts#rollupSoilWeighted` | yes | yes | yes | **0 production callers** |
| `crop-zones.ts#plantZone` | yes | yes | yes | zone plant commit |
| `crop-zones.ts#advanceAllZones` | yes | yes | yes | `agronomy.ts:2156` |
| `crop-zones.ts#harvestZone` | yes | yes | yes | zoned harvest commit |
| `crop-zones.ts#zoneStandPlanterParity` | yes | yes | yes | **0 production callers** (tests only) |
| `crop-zones.ts#microclimateForField` | yes | yes | yes | **0 callers** in `src/` or `tests/` |
| `field-history.ts#withFieldHistory` | yes | yes | yes | `crop-completion-harvest.ts:468` |
| `field-history.ts#rotationAcceptance` | yes | yes | yes | `crop-zones.ts:1660`, `registry-work-order-planting.ts:1569` |
| `field-history.ts#rotationPenaltyForZonedStore` | yes | yes | yes | **0 production callers** |
| `crop-zones.ts#rotationPenaltyForZone` | yes | yes | yes | `agronomy.ts:2295` |
| `soil.ts#createSoil` | yes | yes | yes | scenario + tests |
| `soil.ts#SOIL_NITROGEN_BASELINES` | yes | yes | yes | `createSoil` |
| `soil.ts#SOIL_TEXTURES` | yes | yes | yes | soil model |
| `soil.ts#isTrafficable` | yes | yes | yes | `agronomy.ts:1491`, `registry-work-orders.ts:1100` |
| `soil.ts#soilTrafficabilityReason` | yes | yes | yes | `registry-work-order-planting.ts:921/1901`, `observability.ts:672` |
| `soil.ts#waterStress` | yes | yes | yes | `agronomy.ts:1982` |
| `soil.ts#updateSoilWithFlux` | yes | yes | yes | `agronomy-field-weather.ts:313` |
| `soil.ts#erosionLossKgHaPerYear` | yes | yes | yes | `agronomy.ts:1541` |
| `soil.ts#phosphorusPotassiumRunoffKgHa` | yes | yes | yes | `observe-views.ts:5622` (readout) |
| `soil.ts#nutrientMassBalance` | yes | yes | yes | **0 production callers** (tests only) |
| `tile-drainage.ts#DEFAULT_TILE_SYSTEM` | yes | yes | yes | `installTile` |
| `tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | yes | `agronomy-field-weather.ts:306` |
| `tile-drainage.ts#drainedWaterloggingFactor` | yes | yes | yes | `agronomy.ts:1858`, `spatial-nutrients-spray-health.ts:466` |
| `tile-drainage.ts#drainageTrafficabilityGain` | yes | yes | yes | `tile-drainage.ts:363/502/922` |
| `tile-drainage.ts#drainageNightEffects` | yes | yes | yes | `automation.ts:363` |
| `tile-drainage.ts#tileBlowoutProbability` | yes | yes | yes | `agronomy-field-weather.ts:103` |
| `tile-drainage.ts#applyTileBlowout`/`repairTileBlowout` | yes | yes | yes | `agronomy-field-weather.ts:199`, `crop-interventions.ts:189`, `infrastructure.ts:1193` |
| `lease-shared.ts#LEASE_NOTICE_DAY` | yes | yes | yes | `lease-engine.ts` renewal |
| `lease-engine.ts#LEASE_INSTALLMENT_DAYS` | yes | yes | yes | night rent + scoring liability |
| `lease-engine.ts#leaseRentDueToday` | yes | yes | yes | `lease-engine.ts:468` |
| `lease-engine.ts#splitLeaseRent` | yes | yes | yes | `lease-engine.ts:280/351` |
| `lease-engine.ts#flexLeaseRentCents` | yes | yes | yes | `lease-engine.ts:606` |
| `lease-engine.ts#cropShareSettlement`/`settleDueCropShare` | yes | yes | yes | `lending-night.ts:177`, `leases.ts` |
| `lease-engine.ts#leaseStructureSettlement` | yes | yes | yes | `registry/leases.ts:2024` |
| `lease-engine.ts#renewLeasesOnNoticeDay` | yes | yes | yes | `lending-night.ts:178` |
| `lease-engine.ts#renegotiateLeaseRent` | yes | yes | yes | `registry/land-auctions.ts:872` |
| `lease-engine.ts#expireRentRenegotiations` | yes | yes | yes | `financial-lifecycle.ts:354`, `obligations-night.ts:401` |
| `lease-engine.ts#RENT_RENEGOTIATION_EXPIRY_DAYS` | yes | yes | yes | 14 days, expiry sweep |
| `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` | yes | yes | yes | `environmentalQualityBreakdown` |
| `scoring.ts#computeNav`/`computeDetailedNav` | yes | yes | yes | scoring + `state/nav.ts` |
| `scoring.ts#zoneCropValues` (via `cropAssetValues`) | yes | yes | yes | `scoring.ts:1586` |
| `realism/zone-nav.ts#zoneCropValues` | yes | yes | yes | `scoring.ts:1586` |
| `realism/zone-observation.ts#zoneBriefingAlerts` | yes | yes | yes | `observe-views.ts:7597` |
| `realism/zone-observation.ts#zoneWorkOrderSlice` | yes | yes | yes | `observe-views.ts:7424` |
| `invariants-advanced-systems.ts#assertRealismContracts` | yes | yes | yes | `assertStateInvariants` |
| `invariants-extra.ts#assertHistoryAndGradedLots` | yes | yes | yes | `assertStateInvariants` |

## Tool surface checks (`TOOL_REGISTRY` → `availableToolsForState`)

| Tool | Action | Phase | Prerequisite | Admits zone arguments |
|---|---|---|---|---|
| `define_management_zones` | `define_zones` | `*` | none (`domain: management_zones`) | `fieldId/field_id`, `plan[]`, `samples[]`, `maxZones` |
| `get_management_zones` | `get_zones` | `*` | none | `fieldId/field_id`, `cursor/offset`, `limit` |
| `get_zone_detail` | `get_zone_detail` | `*` | none | `zoneId/zone_id`, `fieldId/field_id` |
| `get_field_status` | `get_field_status` | `*` | none | `include_zones`, cursor/limit |
| `get_field_microclimate` | `get_field_microclimate` | `*` | none | `fieldId/field_id` |
| `plant_field` / `spray_field` / `harvest_field` / `irrigate_field` / `fertilise_field` | field work | interactive | none | `zoneId`, `zones[]`/`zoneIds[]`, `zoneAcres` |

## lat.md references read

`land-water.md`, `crops.md`, `engine-support.md`, `scoring.md`, `finance.md`, `finance-night.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `core-primitives.md`,
`state-model.md`, `invariants.md`, `simulation.md`, `spatial-realism.md`, `spatial-internals.md`,
`precision-agronomy.md`, plus root `README.md` and `CHANGELOG.md`. All resolved; no unresolved path
or heading was found in the cited sections.

## Runtime-probe note

No dispatcher probe was executed. No claim in this report asserts that a dispatcher path succeeds
at runtime; every behavioural statement is `source-verified`. Re-running `bun test` or a fixed-seed
`realism_v1` driver was outside this pass's authorization.

## Summary

- Source anchors checked: 55
- Missing anchors: 0
- Unwired anchors (0 production callers): 5
  (`rollupSoilWeighted`, `zoneStandPlanterParity`, `microclimateForField`,
  `rotationPenaltyForZonedStore`, `nutrientMassBalance`)
- Stage verdicts: all 12 stages are **partially functional** — no stage fails a core exposure,
  reachability or execution gate, and no stage is fully clean because the shared defects
  (zone soil not rolled into field/NAV, `zoneSpray` unwritten, zone water stale, re-plan history
  reset) touch every stage that reads zone state.
- Overall verdict: **Partially functional**
- Economic result: not verified (no fixed-seed run executed)


---

## Implementation verification (2027-01-01)

After the fixes, the following commands were run against the working tree (`/workspace/farmer-bench`).
Every exit code below is 0 unless marked.

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/engine/field-zones.test.ts` | 7 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/field-zones-readiness.test.ts` (new regression file) | 6 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/zone-commit-grid-delta.test.ts` | 6 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/zone-persistence.test.ts` | 13 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/zone-rollup-readiness.test.ts` | 5 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/v3-water-irrigation-fixes.test.ts` | 11 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/zone-observability-contract.test.ts` | 8 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/zone-stress-producer.test.ts` | 2 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/wave4-observation-fixes.test.ts` | 8 pass, 0 fail |
| `timeout 400 bun test tests/unit/engine/enh-zone-nav.test.ts` | 2 pass, 0 fail |
| `timeout 300 bun test tests/unit/engine/zone-strip-geometry-observability.test.ts` | 13 pass, 0 fail |
| `timeout 400 bun test tests/unit/engine/zoned-harvest-parity.test.ts` | 8 pass, **2 fail — pre-existing**, identical on a clean `git archive HEAD` checkout (sclerotinia value factor, bloom-insecticide pollen hazard); not caused by these changes |
| `timeout 180 bunx biome check <12 touched files>` | 0 errors, 12 pre-existing lint warnings |
| `timeout 180 bunx biome format --write <touched files>` | applied |
| `timeout 180 bun run lat check` | 329 pre-existing errors repo-wide; **0** in `lat.md/spatial-realism.md` after the doc update |

### Probes

- Opening NAV probe (`/tmp/probe-nav.ts`): `environmentalQualityBreakdown(state).soilQualityCents`
  on the canonical opening is `-33,824` cents after the zone rollup + F-01b scaling fix, against
  `-32,000` cents with the field-soil-only read.
- Opening zone-soil probe (`/tmp/probe-zones.ts`): `F-001` `zoneSoils.Z-01.phosphorusKgHa = 44.384`,
  `Z-02 = 30.894` (a +/-10..20% nudge around the field mean) instead of the pre-fix `4.438 / 3.089`.

### New regression tests (`tests/unit/engine/field-zones-readiness.test.ts`)

1. `F-01 the soil-quality NAV bucket prices the acreage-weighted zone soil`
2. `F-02 a zone spray commit persists the per-zone annual spray rate`
3. `F-02 an over-ceiling zone annual rate blocks only that zone`
4. `F-03 re-planning zones keeps the surviving zone prior crop history`
5. `F-04 a dry quarter-day flux draws down every zone soil water`
6. `F-09 an over-ceiling zone annual rate yields a zone briefing alert`
