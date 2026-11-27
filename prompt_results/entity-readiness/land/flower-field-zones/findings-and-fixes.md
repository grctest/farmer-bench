# Findings and fixes — flower field zones

Ranking: **Critical 4, High 4, Medium 3, Low 1** (12 findings). Every finding is **source-verified**; none is runtime-probed. "Fix" names the exact file/symbol to change; each finding carries a positive and a negative regression scenario. No source file was modified by this audit.

## Critical

### FZONE-01 — Flower crops are absent from the closed crop vocabulary
`src/farmbench/catalog/schemas.ts#CROP_IDS:43` lists 15 crops with no `cut_flowers` or `sunflower_flowers`; `src/farmbench/catalog/crops.ts#loadCropCatalog:11` can only load those rows. `src/farmbench/catalog/data/crops/` has no flower JSON.
- **Fix:** add both ids to `CROP_IDS:43` with crop catalog rows holding stem/bunch yield and per-cut GDD metadata, distinct from oilseed `sunflower`; extend `ZoneState` (`state/realism-contracts.ts:12`) and `FieldState` (`state/field-state.ts:31`) to carry flower stands.
- **Positive scenario:** a zoned field can plant both flower crops and observe their stands per zone.
- **Negative scenario:** an oilseed `sunflower` order on a flower zone is refused with `WRONG_CROP` and no lot is minted.

### FZONE-02 — No per-zone cut counter or four-cut parity
`ZoneCommodityLot:811` has `fieldId`/`zoneId` but no cut number; `harvestZone:822` consumes a mature stand with no counter; `advanceAllZones:604` advances GDD only. A second cut would reuse the same identity and no parity rule can be enforced.
- **Fix:** add a bounded `cutCount` (1–4) to per-zone stand state, increment it in `harvestZone:822`, add four per-cut GDD targets in `ZONE_GDD_TARGETS:118`, and enforce that all zones advance together or record an explicit documented skip.
- **Positive scenario:** four repeat cuts in each zone increment counters 1→4 with regrowth GDD between them.
- **Negative scenario:** a fifth cut or a zone whose counter lags is refused with `CUT_COUNTER_OUT_OF_RANGE`/`CUT_PARITY_BROKEN`, with no lot or cash change.

### FZONE-03 — Bushel fallback in `harvestZone`
`src/farmbench/engine/crop-zones.ts#harvestZone:822` derives yield from `biologicalYield`, applies `ZONE_CATALOG_MAX_YIELD_BU_AC:164`-style bushel assumptions, test weight and `ZONE_SAFE_MOISTURE_PCT:171`, and emits `sample`/`high moisture`/`light test weight` grades. No flower bunch path exists.
- **Fix:** branch in `harvestZone:822` on flower crop id: produce an integer bunch count from stems/acre, skip test weight, moisture, dryer and bushel caps, and return `NO_BUSHEL_FALLBACK` if a grain path is attempted for a flower lot.
- **Positive scenario:** a flower zone cut produces an integer bunch lot priced per bunch.
- **Negative scenario:** a bushel/test-weight argument on a flower cut is rejected with `NO_BUSHEL_FALLBACK` and no state changes.

### FZONE-04 — Lot ids are not unique per zone per cut
`harvestZone:887` mints `` `L-${fieldId}-${zoneId}-${cropId}` ``; a second cut in the same zone reuses the id, so a cull from cut 1 cannot be distinguished from grade a of cut 2.
- **Fix:** include the cut ordinal in the id (`` `L-${fieldId}-${zoneId}-${cropId}-cut${cutNumber}` ``) with a collision check against existing lots, and carry `cutNumber` on `ZoneCommodityLot:811` and `appendZoneHistory:947`.
- **Positive scenario:** cut 1 and cut 2 in the same zone produce distinct lot ids and histories.
- **Negative scenario:** a forged or duplicate lot id is rejected before any cash, grade or inventory write.

## High

### FZONE-05 — No per-zone florist grade from stem quality
`grade-discounts.ts#GRADE_DISCOUNTS:19` has no `florist_a/b/c/cull`; `harvestZone:822` grades by grain moisture/test weight. No stem length, bloom openness, damage or pollination input exists.
- **Fix:** add a deterministic per-zone florist grade function reading that zone's persisted stem quality; write the grade on the output lot and into `appendZoneHistory:947`; add the four rows to the grade table.
- **Positive scenario:** a sound zone grades `florist_a` and a damaged zone grades lower from its own state.
- **Negative scenario:** a cull from zone 1 cannot be sold as grade a from zone 2; caller grades are ignored.

### FZONE-06 — Zone weather does not gate a flower cut
`microclimateForField:1189`, `floweringHeatGroup:1201`, `fieldZonesYieldFactor:170` and `isTrafficable` are live for known crops; no flower bloom-stage or rain-on-bloom gate reaches a cut decision or `buildObservation:2280`.
- **Fix:** add a flower bloom weather gate per zone using those helpers, refuse a cut on a wet/frozen/hail-damaged zone while allowing a sound zone, and publish per-zone conditions in `buildObservation:2280`.
- **Positive scenario:** one zone proceeds while a rain-soaked neighboring zone is held with an enabling tool.
- **Negative scenario:** a forced cut on a blocked zone is refused with a specific code and no lot is minted.

### FZONE-07 — No flower-cut work-order fan-out
`parseZoneScope:35` and `planHarvestFanout:190` are live for known operations, but `WORK_ORDER_OPERATIONS:16` has no flower cut and `SPECIALTY_FOR_OPERATION:234` has no cutter mapping.
- **Fix:** add `cut_flowers` to `WORK_ORDER_OPERATIONS:16`, map a qualified crew in `SPECIALTY_FOR_OPERATION:234`, extend fan-out to emit one cut order per zone with a bloom-stage gate, and queue a not-yet-bloom zone with `activate_work_order`.
- **Positive scenario:** a four-zone field fans out four cut orders that settle independently.
- **Negative scenario:** a zone past its cut window is refused and its order is not silently completed.

### FZONE-08 — Rollup hides flower heterogeneity
`rollupZoneScalars:249`, `fieldRollupCropId:998`, `isHeterogeneousField:1014` and `describeFieldZones:517` work for known crops; no flower cut counter, bunch yield or grade is reported.
- **Fix:** add per-zone flower fields (stage, cut number, bunch yield, grade, next tool) to `describeFieldZones:517` and a heterogeneous flower block in `buildObservation:2280`.
- **Positive scenario:** a lagging or failed zone is visible beside the sound zones with an enabling tool.
- **Negative scenario:** a field-level average cannot hide a zone that missed its bloom window.

## Medium

### FZONE-09 — No flower per-cut GDD targets
`ZONE_GDD_TARGETS:118`/`ZONE_GDD_BASE_C:137` publish Celsius targets for known crops; no four per-cut flower targets exist, so regrowth cannot be staged.
- **Fix:** add four per-cut flower GDD targets and a `per_cut` band to `ZONE_GDD_TARGETS:118`, consumed by `advanceZoneTick:561`/`isZoneMature:612`.
- **Positive scenario:** cut 1→2 regrowth completes after the published Celsius target and reopens the bloom gate.
- **Negative scenario:** a cut before the target is refused with `ZONE_NOT_MATURE` and no lot is written.

### FZONE-10 — Zone invariants do not validate flower state
`assertFieldZones:68` validates zone shape; the invariant hub `assertStateInvariants:102` has no cut counter, bunch quantity or per-cut lot-id rule for flowers.
- **Fix:** add bounded flower-zone fields to the zone validator through `assertStateInvariants:102` (cut count 1–4, non-negative integer bunch quantity, unique per-cut lot id, valid florist grade).
- **Positive scenario:** a valid four-cut flower field survives a tick and snapshot round-trip.
- **Negative scenario:** a cut count of 5 or a forged lot id fails fast and names the zone subsystem.

### FZONE-11 — No flower stand telemetry across cuts
`withStandTelemetry:1259` exposes per-zone stand state for known crops; no flower cut count, next bloom or grade is carried across cuts.
- **Fix:** extend `withStandTelemetry:1259` with flower cut state sourced from the zone stand and history, and expose it through field status/observation.
- **Positive scenario:** an agent reads each zone's last cut, next bloom and grade before scheduling the next pass.
- **Negative scenario:** stale telemetry is flagged rather than silently reused for a new cut.

## Low

### FZONE-12 — Design docs describe zones without flowers
`lat.md/spatial-realism.md:9-11` and `lat.md/land-water.md:7` document zone machinery but contain no flower crop, cut counter or bunch-unit text. The prompt's defining constraints are not reflected in the current design snapshot.
- **Fix:** documentation owner updates the zone/crop docs once flower zones land; this audit does not modify `lat.md/`.
- **Positive scenario:** docs match implemented per-zone cut parity and bunch units.
- **Negative scenario:** a reader treats the absence of flower text as an absent loop, not an implementation hidden elsewhere.
