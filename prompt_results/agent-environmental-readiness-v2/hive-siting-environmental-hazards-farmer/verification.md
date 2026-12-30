# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, plus a fixed-seed runtime probe (`--seed 1`). Evidence classes: `source-verified`, `doc-verified`, `runtime-probed`.

## Source symbol anchors

All anchors resolve in the current tree. Occurrence counts are identifier hits across `src/farmbench/**/*.ts`.

| Anchor | File present | Symbol present | Exported | Occurrences |
|---|---|---|---|---|
| `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` | yes | yes | yes | 5 |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | 5 |
| `src/farmbench/engine/bees.ts#createApiarySystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/bees.ts#hiveMoveStress` | yes | yes | yes | 4 |
| `src/farmbench/engine/bees.ts#beeDriftExposureFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#driftDepositionFactor` | yes | yes | yes | 11 |
| `src/farmbench/engine/weather.ts#driftSetbackDistanceM` | yes | yes | yes | 9 |
| `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` | yes | yes | yes | 20 |
| `src/farmbench/engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M` | yes | yes | yes | 3 |
| `src/farmbench/engine/community.ts#waterSetbackGate` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-rights.ts#MAX_FIELD_SETBACK_M` | yes | yes | yes | 2 |
| `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `src/farmbench/engine/bees.ts#apiaryObservationProjection` | yes | yes | yes | 9 |

## Source files cited

- `src/farmbench/engine/apiary-quality.ts`
- `src/farmbench/engine/bees.ts`
- `src/farmbench/engine/community.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/water-rights.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`
- `src/farmbench/tools/livestock/registry-apiary-upkeep.ts`
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/community-welfare.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/tools.md` | yes |

## Runtime probe record (seed 1)

All probes used `createRun({ seed: '1' })` and the real dispatcher (`createSession` + `invokeTool`) unless noted. Raw outputs were captured in `/tmp/hive-probe-*.out` during the audit; commands are listed for replay.

### P1 — opening state

- `apiary` length 0; field `F-001` 40 ac.
- Neighbours: creek (water_body) 0.4 km, apiary (beekeeper) 0.6 km, orchard (sensitiveCrop) 1.2 km, town 2.5 km, hansen 0.8 km.
- `nearestSensitiveNeighbour(state)` → `neighbour-creek`, `water_body`, 0.4 km.

### P2 — `assess_hive_siting` argument schema

| Call | Result |
|---|---|
| `assess_hive_siting {}` | `OK`, `siteKind: 'yard'`, `SITING_OK`, `neighbourDistanceKm: 0.4`, `nearestSensitiveNeighbour: neighbour-creek` |
| `assess_hive_siting {siteKind:'spray_adjacent'}` | `VALIDATION_ERROR` — `must NOT have additional properties` |
| `assess_hive_siting {siteKind, neighbourDistanceKm}` | `VALIDATION_ERROR` — two issues |
| exported `inputSchema.properties` | no `siteKind`, `site_kind`, or `neighbourDistanceKm`; has only shared fallback keys (`colony_id`, `days`, …) |

Source: `src/farmbench/tools/registry/quotes.ts:1220` has no `inputSchema`, and `src/farmbench/tools/input-schema-fallbacks.json` has no `assess_hive_siting` entry.

### P3 — placement wiring

| Call | Result |
|---|---|
| `manage_bees establish` | `OK`, `B-001`, health 80, pop 20,000, value 20,000c, `placement: 'yard'` |
| `place site='spray_adjacent'` (no `siteKind`) | `OK`; no `apiarySeams` entry; next-tick hazard 0 unless a spray order exists |
| `place site='yard', siteKind='stock_route'` | `OK`; seam `siteKind: 'stock_route'`; after 1 day hazard 0.23, notice `HIVE_STOCK_HAZARD` |
| `place site='yard', site_kind='stock_route'` (snake alias) | same as camel form |
| `place siteKind='stock_route'` with no `site` | `VALIDATION_ERROR` (`allowedSites: yard, near_bloom, spray_adjacent`) |
| `place site='yard'` (no `siteKind`) | `OK`; no seam; hazard 0 |

### P4 — hazard clearing on reposition

- After a stock-route day (hazard 0.23), `reposition site='yard', distanceKm=0.5` → `OK`, seam `siteKind: 'yard'`, cost 1,084c, `colonyStressHealthLoss: 3`.
- Next tick: `sitingHazardFactor: 0`.

### P5 — drift deposition geometry (pure helper, seed 1)

| windMs | bufferM | 500 m downwind | 1500 m downwind | crosswind 500 m | inside buffer |
|---|---|---|---|---|---|
| 2 | 30 | 0.375 | 0.125 | 0 | 0 |
| 5 | 30 | 0.488 | 0.163 | 0 | 0 |
| 8 | 48 | 0.600 | 0.200 | 0 | 0 |
| 12 | 72 | 0.750 | 0.250 | 0 | 0 |

Placement exposure on the windiest day (`day 118`, wind 12.5 m/s, direction 192°): `yard` 0.392, `near_bloom` 0.759, `spray_adjacent` 0.935.

### P6 — drift poisoning settlement

Active spray work order on `F-001`, seed 1, day 118, `spray_drift_exposure_probability` forced to 1:

| placement | exposure | health before → after | beekeeper standing |
|---|---|---|---|
| yard | 0.392 | 80 → 76 | 50 → 38 |
| near_bloom | 0.759 | 80 → 76 | 50 → 38 |
| spray_adjacent | 0.935 | 80 → 76 | 50 → 38 |

Exposure is not graded into the roll or the health loss (see finding HS-04).

### P7 — 365-day apiary-system simulation (1,460 ticks, seed 1)

Colony established at health 80, 20,000 population, 60 kg syrup reserve, mite treatment on day 90.

| siteKind | hazard | honey (kg) day 240 | health day 365 | value day 365 |
|---|---|---|---|---|
| yard | 0 | 9.811 | 99.50 | 25,361 c |
| stock_route | 0.230 | 7.526 | 99.13 | 20,166 c |
| water_point | 0.184 | 7.976 | 99.13 | 21,188 c |
| spray_adjacent | 0.138 | 8.449 | 99.41 | 22,264 c |

Honey is drained by winter settlement: day 300 reading is 0.936 kg (yard) and 0 for the hazardous sites.

### P8 — harvest and sale

Day 180 evening, same simulated state:

| siteKind | colony honey | harvested | lot value | `sell_product` |
|---|---|---|---|---|
| yard | 6.317 kg | 13 lb | 5,850 c (grade B ×0.90) | `TRACEABILITY_INCOMPLETE` |
| stock_route | 4.846 kg | 10 lb | 4,500 c | `TRACEABILITY_INCOMPLETE` |

Harvest labour cost 2,168c. The harvested lot has no `origin`/`seedLotId`/`harvestReport`, so `traceabilityComplete(lot)` is false and `sellLivestockProduct` refuses it.

### P9 — observation after a hazard tick

`get_observation` exposes `apiary[0].sitingHazardFactor: 0.23` plus a `siting` event alert (`"B-001 sits on a hazardous site costing 23% of honey and hive value"`, `requires: 'manage_bees action:reposition to yard or near_bloom'`) and `driftGeometry`. It does not expose `siteKind` or the `SITING_*` code.

### P10 — `get_field_status`

Includes `driftGeometry` (`windMs`, `windDirectionDeg`, `bufferM`, `setbackM`, `nearestTargetDistanceM`, `depositionFactor`, `windTowardSensitive`, `enablingTool`) and `nectarWindow`. No candidate hive-site scoring.

### P11 — water gate

`waterSetbackGate(state, 'F-001')` → distance 400 m, required 30 m, no violation. This is a field spray rule and is not consumed by apiary siting.

## Summary

- Source anchors checked: 14; missing: 0.
- `lat.md` references checked: 5; unresolved: 0.
- Runtime-probed stages: orientation, siting score, placement/relocation, drift, honey impact; profit partially probed (see 07-profit.md).
- Highest-severity runtime findings: HS-02 (`assess_hive_siting` schema), HS-01 (place never writes `siteKind`), HS-03 (harvested honey is untraceable on sale).

## Implementation re-verification (2026-12-30)

Targeted checks after the fixes (no full suite, no golden/reference regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/hive-siting-environmental-readiness.test.ts` | **PASS** — 9 pass, 0 fail (assess schema, place/reposition `siteKind`, next-tick hazard, drift exposure scaling, health recovery offset, landscape derivation, neighbour standing, candidate readouts, 365-day lens NAV) |
| `bun test tests/unit/runner/apiary-tools.test.ts tests/unit/engine/bees-w7-environmental.test.ts` | 28 pass, 1 fail — harvest/sale test now sells the unpatched lot and passes; the single failure is the unrelated pre-existing `treats mites from inventory and records forced honey residue` fixture shape |
| `bunx biome check` on all touched source/test files | **PASS** — 0 errors (warnings only) |
| Dispatcher probe: establish → place `stock_route` → `get_observation` / `get_apiary_quality` | **OK** — observation and quality rows publish `siteKind: "stock_route"`, `sitingCode: "SITING_STOCK_HAZARD"`, pre-tick `sitingHazardFactor: 0.25` |

Intentional behavior changes (no golden/reference hashes regenerated):
- Stock/water hazard magnitude is now feature-derived (base 0.25 / 0.20) instead of neighbour-proximity scaled; sprayer route retains proximity weighting.
- Siting health debit offsets colony recovery, so sustained hazard now lowers year-end colony health.
- Drift health loss scales with exposure (0.5–1.0× the catalog loss); probability stays catalog-owned.
- The `hive-siting-environmental-hazards-farmer` lens now computes NAV from a real 365-day `createApiarySystem` run; its reference baseline expects the same lens id and arm names (`safe-site`, `hazard-site`).
