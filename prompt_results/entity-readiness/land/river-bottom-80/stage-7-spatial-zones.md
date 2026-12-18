# Stage 7 — Spatial zones and per-zone truth

**Stage verdict: Fully functional** (source-verified). The single realism mode materializes 1–6 zones on every field; zone geometry, yield potential, zone soils/histories and zone NAV/observations are committed to state and observable, with standard-mode state bit-identical when the zone keys are absent.

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `get_zones` / `get_field_status` zone view / `variable_rate` | observability & field_work; read + mutation entries; phase `*` / M/A/E | `describeFieldZones`, zone-scoped readers; VRA writes bounded per-zone rates | `engine/field-zones.ts#describeFieldZones` (528+); `tools/registry/observability-variable-rate.ts#variableRateApply` | source-verified |
| Exposed | `get_grid_status` | observe domain, order 1.7, phase `*`, read-only | Projects grid geometry + bounded zone moisture, never raster bytes | `tools/registry/grid.ts#gridToolEntries` | source-verified |
| Reachable | zone constants | `FIELD_ZONES_MIN=1`, `FIELD_ZONES_MAX=6`, `ZONE_YIELD_POTENTIAL_MIN=0`, `MAX=200`, `ZONE_ACRES_TOLERANCE=0.01` | `assertFieldZones` validates geometry before commit | `engine/field-zones.ts:31–41, 73` | source-verified |
| Executed | builders / commit | `buildFieldZonesFromSamples`, `buildFieldZonesFromPlan`, `createFieldZones` | `createFieldZones` asserts then writes `zones`, `zoneSoils`, `zoneHistories`; rejects a reader disagreement | `engine/field-zones.ts:315, 382, 463–525` | source-verified |
| Effective | yield factor | `fieldZonesYieldFactor`, `rollupZoneScalars` | Zoned stands value through `zoneCropValues`; `scoring.ts#cropAssetValues` uses it before the field-stand fallback | `engine/field-zones.ts:175, 254`; `engine/realism/zone-nav.ts#zoneCropValues`; `scoring.ts:1469–1474` | source-verified |
| Effective | zone quality | `plantingRotationQuality`, `rotationPenaltyForZonedStore` read `zoneHistories` | Zone-level rotation penalty reaches quality (`crop-zones.ts:1518`) | `engine/field-history.ts#rotationPenaltyForZonedStore` (497+); `engine/crop-zones.ts:1518` | source-verified |
| Observable | zone briefing | `zoneBriefingAlerts` flattens cause chains; called from `observe-views.ts:5034` | Under `standard` with no zones, `buildZoneAlerts` returns empty → no alerts, state bytes unchanged | `engine/realism/zone-observation.ts#zoneBriefingAlerts` (45–69); `engine/observe-views.ts:5034` | source-verified |
| Settled | zone NAV | `zoneCropValues` returns `null` when no live zone stands → field stand fallback, no double count | Standard NAV identical with or without realism code | `engine/realism/zone-nav.ts:17`; `engine/observe-views.ts` doc | source-verified |
| Invariant | zone bounds | `assertAdvancedSystemsState` checks 1–6 zones, yieldPotentialPct 0–200, populationFactor 0.2–1.5, rowSpacingM 0.15–1.0; `assertFieldZones` on commit | Standard states pass trivially (seam absent) | `state/invariants-advanced-systems.ts`; `state/invariants-extra.ts:2349` | source-verified |
| Repeatable | year boundary | `zoneHistories` bounded 4 seasons, persisted in `FieldState`; `crop-zone-commit.ts#applyZoneDECommit` mirrors on zoned harvest | Second season reads persisted zone truth | `engine/crop-zone-commit.ts:242–255, 1167, 2661` | source-verified |

## Complete trace

- `assertFieldZones` enforces the published envelope; `buildFieldZonesFromSamples`/`buildFieldZonesFromPlan` construct zones from grid samples or an agent plan; `createFieldZones` asserts, cross-checks with `describeFieldZones`, seeds `zoneHistories` via `withFieldZoneHistories`, clones field soil into `zoneSoils`, and commits all three seams atomically (`field-zones.ts:463–525`).
- `fieldZonesYieldFactor`/`rollupZoneScalars` are the yield/rollup authorities; `realism/zone-nav.ts#zoneCropValues` values live zone stands and returns `null` otherwise, so `scoring.ts#cropAssetValues` falls back to the field stand without double-counting (standard NAV stays identical).
- `zoneBriefingAlerts` is called from `observe-views.ts:5034`; it produces bounded cause-chain alerts with enabling tools only when zones/herd detail exist. Under a standard `river_bottom_80` field with no `zones` key, no zone key is written and the observation/hash stays bit-identical — the prompt's standard-bit-identity requirement is satisfied.
- Zoned work orders (`parseZoneScope`, `planPlantFanout`, `planHarvestFanout`) book whole-field verbs as fanned-out zone outcomes with a `MIXED_FIELD_USE_ZONE_TOOL` notice for skipped zones; zone NAV/quality reach scoring and the next crop.

## Findings for this stage

None. The zone-history mirroring caveat is recorded at Low severity in stage 6 (L-04), not as a zone-geometry defect.
