# Findings and fixes — flower field zones

Re-derived from current source on 2026-12-29. Evidence class: `source-verified`
for every open finding. Runtime was not re-probed (no operator authorisation).

## Resolved in current source (not open)

| Id | Prior concern | Current status | Evidence |
|---|---|---|---|
| FFZ-01 | Zoned flower cut did not call `flowerCoolingGate` | **Resolved** | `src/farmbench/engine/crop-zone-commit.ts` line 1425 calls `flowerCoolingGate` in the harvest branch and queues the order with `COOLING_REQUIRED` + notice |
| FFZ-02 / F-11 | `ZONE_GDD_TARGETS` / `ZONE_GDD_BASE_C` had no flower entries | **Resolved** | `src/farmbench/engine/crop-zones.ts` lines 152–153 (`cut_flowers: 650`, `sunflower_flowers: 720`) and 172–173 (`5`, `6.7`), matching the crop catalog |
| F-07 | Lot ids lacked a cut ordinal | **Resolved** | `harvestZone` mints `-cut${cutNumber}` and stores `cutNumber` on the lot |
| F-08 | `cut_flowers` did not bind a flower cutter machine | **Resolved** | `src/farmbench/engine/scheduler/machine-capability.ts` line 942 requires a flower-scoped cutter |

## Open findings

### FFZ-03 — High — No per-zone weather and no per-zone trafficability

**Problem.** `src/farmbench/engine/agronomy.ts` (zone tick, ~line 2137) computes one
`localWeather = fieldWeather(...)` per field and passes the same `tMinC`, `tMaxC`,
`frostMinC`, `wfps`, `pondDepthMm`, `hailIntensity` and heat-dome loss to every
zone in `advanceAllZones`. `field.trafficable` is a single field-level boolean
(`agronomy.ts` line 1500) that gates the whole zoned harvest in
`createZonedHarvestWorkOrder` (`src/farmbench/tools/registry-work-order-harvest.ts`).
`crop-zones.ts#microclimateForField` exists but has no caller. Consequence: two
zones on one field cannot diverge in frost/hail/heat/soil outcome, and a wet or
frozen zone cannot block one cut while another proceeds.

**Fix.**
- Add a bounded per-zone weather seam in `src/farmbench/engine/weather.ts`
  (e.g. `zoneWeatherForZone(field, zone, day)`) that offsets `tMinC`/`tMaxC`,
  frost floor and hail by a small deterministic function of `zone.id`, and call it
  from the zone loop in `src/farmbench/engine/agronomy.ts` (~line 2137) instead of
  sharing `localWeather` across zones.
- Compute `zoneTrafficable` per zone from `field.zoneSoils[zone.id]` in
  `agronomy.ts` (same `isTrafficable`/tile-reopen logic) and persist it on the
  zone; thread it through `src/farmbench/engine/zone-fanout.ts#planHarvestFanout`
  and `createZonedHarvestWorkOrder` so `FIELD_NOT_TRAFFICABLE` becomes per-zone.
- Delete or wire `crop-zones.ts#microclimateForField` to the same seam.

**Positive regression scenario.** Two zones, frost pocket only on Z-01, both at
`flowering` in a cut window. Cutting Z-02 succeeds the same day while Z-01 is
blocked with a per-zone code; Z-01's stand retains its quality penalty.

**Negative regression scenario.** With both zones inside the same frost pocket,
both cuts are blocked; no lot is minted and no zone progresses a cut.

---

### FFZ-04 — High — Per-zone cut counter, grade and bunch yield are not observable

**Problem.** `src/farmbench/engine/observe.ts#buildObservation` (zone projection at
line 6166) reports `id`, `acres`, `weightSharePct`, `cropId`, `soilWaterMm`,
`standStage`, `gddAccrued`, `gddTarget`, `status`, `history` — but not
`cutsThisYear`, `expectedCutsPerYear`, bunch yield or grade. `get_field_status`
zone rows (`src/farmbench/tools/registry/observability.ts` ~line 570) and
`get_zone_detail` (line ~1480) omit them too. Only the `FLOWER_CUT_STATUS`
briefing alert (`src/farmbench/engine/zone-observability.ts` line 754) and
`get_inventory` expose cut count/grade to an agent. A rollup can hide a lagging or
cull-only zone.

**Fix.**
- Add `cutCount`, `expectedCuts`, `bunchYield`, `latestGrade` and `enablingTool`
  to the zone row in `observe.ts#buildObservation` (~line 6166), sourced from
  `zone.cropStand.flowerCutting` and zone-filtered flower lots.
- Mirror the same fields in `observability.ts#getFieldStatus` (~line 570) and
  `getZoneDetail` (~line 1480).

**Positive regression scenario.** One zone at cut 4 grade `cull`, a second at cut
1 grade `florist_a`; `get_field_status` and the observation both show the per-zone
counters and grades, not a single averaged field grade.

**Negative regression scenario.** A zone with zero flower lots reports
`cutCount: 0` and `bunchYield: 0` rather than inheriting the sibling zone's lot.

---

### FFZ-05 — Medium — No cross-zone repeat-cut parity rule

**Problem.** Each zone keeps an independent counter and GDD; nothing enforces or
documents that "all zones advance together, or the skip is explicitly recorded".
A zone can be cut 4 times while a neighbour is cut 0 times, and
`planHarvestFanout` only returns a transient skip line at booking time. The
shared per-zone logic parity does hold (same `advanceZoneTick` / `harvestZone`),
but the prompt's parity contract is unimplemented.

**Fix.**
- Document the contract in `lat.md/flowers.md` ("Repeat-cut lifecycle") and
  `lat.md/spatial-realism.md`.
- Add `assertZoneCutParity(zones)` to
  `src/farmbench/engine/state/invariants-advanced-systems.ts` (or a helper in
  `crop-zones.ts`) that flags a zone whose `cutsThisYear` differs from its
  neighbours unless a persisted skip record explains it.
- When `planHarvestFanout` skips an unready zone, attach a per-zone skip line to
  the notice (already partly present) and persist it as a skip record.

**Positive regression scenario.** Zones at cuts (1,1,1) pass the parity check; a
harvest of all three advances them to (2,2,2).

**Negative regression scenario.** Zones at cuts (2,1,1) with no recorded skip fail
the invariant; booking a harvest of only the ready zone is refused until a skip is
recorded.

---

### FFZ-06 — Medium — A zone that becomes unready at commit silently completes

**Problem.** In `src/farmbench/engine/crop-zone-commit.ts` the harvest branch
returns `state` unchanged when `isZoneHarvestReady` is false (line ~1352) or the
stand failed (line ~1361) — no notice, no error. The scheduler
(`src/farmbench/engine/scheduler/index.ts` line 1182) still calls
`commitZone(committed, zoneId)`, so the zone is marked done and the order can
complete with no lot.

**Fix.**
- Either leave the zone uncommitted and keep the order open (so the agent can
  retry), or emit a `ZONE_NOT_MATURE`/`ZONE_FAILED` notice with an enabling tool
  (`get_zone_detail` / `terminate_crop`) and record the skip reason on the zone.
- Add a guard in `applyZoneDECommit` harvest branch before returning `state`.

**Positive regression scenario.** A harvest order whose zone fails before commit
emits a skip notice naming the zone and enabling tool; no lot is minted.

**Negative regression scenario.** A zone that remains at `flowering` in its window
still commits and mints exactly one lot.

---

### FFZ-07 — Medium — `flower_cutter` specialty is not bound to flower harvest orders

**Problem.** `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`
(line 249) maps `harvest: 'machine_operator'`. The `flower_cutter` worker
specialty (`src/farmbench/engine/workforce.ts` line 47) is only used by the chore
roster (`src/farmbench/engine/task-assignments.ts` `flower_cut`). So a zone flower
cut requires a machine operator, not a flower cutter.

**Fix.**
- Add a crop-aware required specialty (e.g. `requiredSpecialtyForOperation(state, order)`)
  in `src/farmbench/engine/scheduler/index.ts` returning `flower_cutter` when the
  order's crop is a flower crop; call it from `operatorQualifiedForOperation`.

**Positive regression scenario.** A flower harvest order binds only a worker with
`flower_cutter` (or the owner) and refuses a plain `machine_operator` crew.

**Negative regression scenario.** A grain harvest order still binds a
`machine_operator` and is unaffected.

---

### FFZ-08 — Low — Dead / duplicated zone helpers

**Problem.** No live caller in `src/`:
- `src/farmbench/engine/crop-zones.ts#microclimateForField` (line 1877)
- `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (line 625)
- `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone` (line 1651) — live path uses `field-history.ts#rotationPenaltyForFieldZone`
- `src/farmbench/engine/field-zones.ts#appendZonedHistory` (line 414) and
  `#mergeZonedHistoryToField` (line 433) — live path uses `appendZoneHistory` and
  `mirrorHarvestZoneHistories`

**Fix.** Wire each into the intended caller or delete it and update the `lat.md`
citation; add a unit test asserting the live path uses one authority.

**Positive regression scenario.** A unit test imports the live helper and proves
the dead duplicate is absent from `src/`.

**Negative regression scenario.** Re-introducing an alternative helper without a
caller fails the lint/dead-code gate.

---

### FFZ-09 — Low — `flowerEnterpriseBudget.cutCount` undercounts zoned fields

**Problem.** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`
computes `fieldCuts` only from `field.cropStand` (absent on zoned fields) and
`postedCuts` as distinct cut numbers, so a 3-zone × 4-cut field reports
`cutCount = 4` rather than 12.

**Fix.** Count distinct `flowerCutLabour` posting keys (which include the
`field:zone` scope) or sum zoned cut postings per zone/cut.

**Positive regression scenario.** A 2-zone field with 4 cuts each yields
`cutCount = 8` and the matching `costPerCutCents`.

**Negative regression scenario.** A whole-field flower stand still reports 4 cuts.

---

### FFZ-10 — Low — `zoneSoils` is not advanced by the daily water/nutrient flux

**Problem.** `field.zoneSoils` is written at `createFieldZones` and zone harvest
nutrient settlement (`crop-zone-commit.ts` lines 1616, 1972) only; the daily
`updateSoilWithFlux` writes `field.soil`. Per-zone soil water/nitrogen therefore
does not track the season.

**Fix.** In `src/farmbench/engine/agronomy.ts`, advance `zoneSoils[zone.id]`
through the same water/ET/nutrient flux (scaled by zone acres) alongside the field
soil, or derive zone soil from the field mean plus the zone's own settling.

**Positive regression scenario.** Two zones with different `yieldPotentialPct`
show distinct `zoneSoils` water/N after a dry week.

**Negative regression scenario.** A single-zone field's `zoneSoils` equals
`field.soil` exactly.

## Suggested code-level placement of the three defining constraints

1. Repeat-cut parity — implemented per zone (`advanceZoneTick`, `harvestZone`,
   `flowerStandHarvestReady`); still needs FFZ-05 explicit parity/skip record.
2. No bushel fallback — satisfied (`harvestZone` bunch unit, no bushel cap,
   null moisture/test weight).
3. Unique lot id per zone per cut — satisfied (`L-<field>-<zone>-<crop>-Y<year>-cutN`)
   plus inventory id uniqueness invariant.

## Implementation status (2027-01-01)

Re-checked against the current tree (HEAD `c655e1504` plus this pass). Every
open finding is now either implemented in source and covered by a test/probe,
or was already implemented in source by the time of this pass. No finding is
left as a follow-up.

| Id | Sev | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| FFZ-01 | — | Implemented and verified | (already resolved) `crop-zone-commit.ts` calls `flowerCoolingGate` | source trace + existing flower-cooler tests |
| FFZ-02 | — | Implemented and verified | (already resolved) `crop-zones.ts#ZONE_GDD_TARGETS` / `ZONE_GDD_BASE_C` | source trace + `crop-zones` tests |
| FFZ-03 | High | Implemented and verified | `engine/weather.ts` (`zoneWeatherOffsetForZone`, `zoneWeatherForZone`, `ZONE_WEATHER_*` limits); `engine/crop-zones.ts#advanceAllZones` (`weatherForZone` seam); `engine/agronomy.ts` zone loop (per-zone weather, frost floor, WFPS, `trafficable`); `engine/zone-fanout.ts#planHarvestFanout` (per-zone `FIELD_NOT_TRAFFICABLE`); `tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (`zoneTrafficableFor`); `engine/state/realism-contracts.ts#ZoneState.trafficable`; `engine/state/invariants-advanced-systems.ts` (boolean check); `engine/observe.ts` + `tools/registry/observability.ts` (`trafficable` zone readout) | `tests/unit/entity-readiness/land-flower-field-zones.test.ts`: per-zone offsets bounded/deterministic, distinct GDD per zone, fanout blocks only the non-trafficable zone, agronomy tick persists frozen vs warm zone trafficability |
| FFZ-04 | High | Implemented and verified | `engine/zone-observability.ts#zoneFlowerCutReadout`; wired into `engine/observe.ts#buildObservation` zone projection (`flowerCutting`) and `tools/registry/observability.ts` (`get_field_status` / `get_zone_detail` zone rows) | `land-flower-field-zones.test.ts` (`zoneFlowerCutReadout` fields); `zone-observability-contract.test.ts` |
| FFZ-05 | Medium | Implemented and verified | `engine/crop-zones.ts#withZoneFlowerCutSkip` / `withoutZoneFlowerCutSkip`; `engine/crop-zone-commit.ts#recordZoneHarvestSkip`; cross-zone parity invariant in `engine/state/invariants-advanced-systems.ts`; `lat.md/flowers.md` "Repeat-cut lifecycle" | `land-flower-field-zones.test.ts` (parity invariant fails without skip, passes with persisted skip); source trace |
| FFZ-06 | Medium | Implemented and verified | `engine/crop-zone-commit.ts#zoneHarvestCommitBlock` + harvest-branch `ZONE_NOT_MATURE` notice and skip record; `engine/scheduler/index.ts` pre-commit guard | source trace; `zoned-harvest-parity`/`work-orders-zones` tests |
| FFZ-07 | Medium | Implemented and verified | `engine/workforce.ts#requiredSpecialtyForOperation`; `engine/scheduler/index.ts` operator qualification uses the crop-aware specialty | `tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` |
| FFZ-08 | Low | Implemented and verified | Deleted dead `engine/crop-zones.ts#microclimateForField`, `engine/field-zones.ts#appendZonedHistory`, `engine/field-zones.ts#mergeZonedHistoryToField` (and `ZonedHistoryEntry`); `zoneStandPlanterParity` and `rotationPenaltyForZone` already have live callers; test rewritten to assert the live `appendZoneHistory` authority | `tests/unit/entity-readiness/land-flower-field-zones.test.ts` (absence), `tests/unit/engine/field-zones.test.ts` (live authority) |
| FFZ-09 | Low | Implemented and verified | `engine/labor.ts#flowerCutPostingKey` (`field:zone` scope); `engine/flower-enterprise.ts#flowerEnterpriseBudget` counts distinct scoped posting keys | source trace; `cut-hours.test.ts` / flower budget tests |
| FFZ-10 | Low | Implemented and verified | `engine/agronomy-field-weather.ts#advanceZoneSoilWater` advances each `zoneSoils[id]` water/temperature with the daily flux and is applied in `engine/agronomy.ts`; per-zone nutrient uptake in the zone loop | `tests/unit/entity-readiness/land-flower-field-zones.test.ts` (zone water pools advance); `tests/unit/engine/field-zones-readiness.test.ts` |

### Intentional behavior changes

- Zoned crop development now reads a bounded per-zone weather offset
  (`zoneWeatherForZone`) instead of the single field reading. Golden/reference
  artifacts that hash full-year zoned runs may shift; they were **not**
  regenerated in this pass (comparability impact documented, not hidden).
- Zoned harvest trafficability is now decided per zone from each zone's own
  soil (`zone.trafficable`) instead of one field flag; a dry zone can be booked
  on a day when a sibling zone is `FIELD_NOT_TRAFFICABLE`.
- Dead zone helpers were removed; nothing outside the audit scope changed.

### Known environment notes

- `lat check` reports 329 pre-existing repo-wide paragraph-length errors; none
  name this report's edited sections or new symbols.
- Three pre-existing failures in `tests/unit/engine/zoned-harvest-parity.test.ts`
  and `tests/unit/engine/enh-zoned-harvest-settlement.test.ts` (sclerotinia
  factor, bloom-insecticide pricing, wet-zone storability) are unrelated to
  this report's code paths and were present before this pass.
