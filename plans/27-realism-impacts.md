# 27 — Realism Impacts (single baseline systems)

**Scope:** describes the implemented advanced systems and their impact on the mechanics in 02/04/05/24, without deleting unimplemented scope. These mechanics are now the single supported baseline — there is no secondary tier and no ruleset selection flag; see [docs/rulesets.md](../docs/rulesets.md). Status scale: `integrated` (wired + tested), `partial` (engine present, wiring/calibration open), `absent`, `deferred`.

Historical framing below that contrasts `realism_v1` with `standard`, describes opt-in gating via `ruleset_id`, or calls for a promotion vote is superseded by the single-baseline statement above and by `docs/rulesets.md`; the mechanics themselves remain as inventoried.

Engine source of truth: `src/farmbench/engine/state/realism-contracts.ts`, `advanced-systems-state.ts`, `field-zones.ts`, `crop-zones.ts`, `scheduler/zone-commit.ts`, `spatial/*`, `spatial-nutrients-spray-health.ts`, `livestock-cohorts.ts`, `run-config.ts`.

## 1. Single baseline model (integrated; former ruleset split superseded)

- One supported mode: `spatial {cellM:1, zonesEnabled:true, gridEnabled:true}`, `livestock {detail:'individual'}` (`run-config.ts`). Whole-field/herd roll-ups remain only as acre-weighted observer views, not a separate ruleset.
- Impact: all systems below apply to every run. Agents never branch on ruleset and no leaderboard qualifies scores by a ruleset id.
- Superseded: the former `RulesetId = 'standard' | 'realism_v1'` split, the `--ruleset` / `--cellM` / `--livestock-detail` flags, the opt-in gating of these systems, and the promotion-vote requirement. See `docs/rulesets.md` for the current contract.

## 2. Field zones as agronomic unit (integrated types + builders; partial wiring)

- `ZoneState {id, acres, soilClass, slopePct, drainageClass, yieldPotentialPct 0..200, cropId, weedSeedbank, sprayDamage, pest/disease, lastScouted, progress: Record<op,0..100>}` (`realism-contracts.ts:8-28`). `FieldState.zones?: 1..6`, `sum(acres) <= field.acres + 0.01`, remainder = headland/unworked (`invariants-advanced-systems.ts:174-237`).
- Builders: `buildFieldZonesFromSamples` (soil-sample quantiles via `soil-variable-rate.ts`), `buildFieldZonesFromPlan`, `headlandAcres`, `rollupSoilWeighted` (1-zone fast path legacy-identical), `fieldZonesYieldFactor` (`field-zones.ts`).
- Impact: soil, weed, spray, pest, scouting, history, and per-operation progress are per-zone in `realism_v1`. Top-level field scalars remain as acres-weighted roll-ups for backward-compat observers. `get_management_zones` graduates from placeholder to real reader; `get_zone_detail` paginated.

## 3. Square-metre grid truth (partial: kernels integrated, tick wiring open)

- `GridRef {fieldId, cellM, origin, width/heightCells, chunkCells:64}` (`realism-contracts.ts:31-40`); SoA `Float32Array` layers `N/P/K/pH/OM/moisture/compaction/emergence/gdd/spray/weed/damage + 6 quality accumulators` (`spatial/layers.ts`); 64×64-cell chunks + dirty bits; `cellM 1|5|10` same code path (`spatial/grid.ts`, `spatial/parallel/*`).
- Kernels: `waterCellTick`, `nutrientCellTick` (per-cell Liebig + burn, fixing the legacy whole-field mean dilution), `sprayDepositCell` (rate × calibration × wind-drift), `accumulateQualityTick`/`closeDayCell` at Night only (`spatial/kernels.ts`); `rasterizePasses` rect strips V1, arbitrary polygons deferred (`spatial/coverage.ts`); `cellDelta`/`hailSwath` reserved, unwired (`spatial/weather-field.ts`).
- Impact: half-field 3×N or 2× spray diverges per cell/zone instead of averaging away. 1-zone uniform grid matches legacy scalar within `CELL_EPSILON 1e-4`. Full tick wiring + weather deltas remain open; 5/10 m fallback is automatic under `maxGridMB`.

## 4. Work orders with coverage (integrated)

- `WorkOrderState += {zoneId?, zoneAcres?, zones?: WorkOrderZone[], coverage?: {cellM, doneRuns[], doneAcres}, zoneProgress?, committedZones?}` (`scheduler/work-orders.ts:169-236`); `progressPct = doneAcres/orderAcres` derived; `createWorkOrder` validates `sum(zoneAcres)<=orderAcres`; single-zone orders fill earliest-incomplete-zone first; 1-zone ≡ legacy.
- `applyZoneCompletion` commits each finished zone idempotently with `ZONE_COMPLETE` event (`scheduler/zone-commit.ts:56-79`). C-owned ops (`till/mulch/roll/weed/stone_pick/bale_straw`) apply `legacyFactor^(zoneAcres/orderAcres)` so zones compose multiplicatively to exactly the legacy result at 100%. Plant/fertilize/spray/harvest/irrigate record coverage + commit bit only; agronomic effect is D/E-gated.
- Impact: interrupted jobs keep done zones/cells across weather pauses and days; resume never redoes committed cells; partial work has proportional field effect immediately, not only at 100%.

## 5. Multi-crop per field (integrated engine; tool wiring open)

- `ZoneCropExtension {cropStand, plantingDay/Year, populationFactor, seedSku/Lot, rowSpacingM, stripWidthM, companionZoneId, standStatus, PHI, soilTempCAtPlant, priorCropHistory}` + `ZoneWithCrop` (`crop-zones.ts:52-70`); `buildStripField` 2..6 strips with companions, remainder headland; `isHeterogeneousField()`; true within-row mixing deferred.
- Per-zone: `validateZonePlant`/`plantZone` (`ZONE_OCCUPIED` replaces `FIELD_OCCUPIED`), trait×chemistry kill gate, GDD targets per crop, `advanceZoneTick`/`isZoneMature`/`isZonePhiBlocked`, `terminateZoneCover`/`abandonZone`/`replantZone` (replant only if GDD window allows), `harvestZone` → one `CommodityLot L-{field}-{zone}-{crop}` with grade ladder (`sample` on PHI violation, `high-moisture`, `light-test-weight`, cracked>8% → `sample`, else ≥58 No.1/≥54 No.2) and value `qty × (refPrice × valueFactor − dockage)`.
- Impact: strips/intercrop, patch replant, and per-zone lots/grades are representable and engine-tested; `legacyToolGuard` returns `MIXED_FIELD_USE_ZONE_TOOL` for whole-field tools on heterogeneous fields. Zone-scoped `plant_zone/harvest_zone` registry tools remain the open wiring item — `field-work.ts` plant/harvest stay whole-field.

## 6. Spatial nutrients, spray, health (partial: overloads integrated, thresholds unchanged)

- `spatial-nutrients-spray-health.ts`: zone/cell overloads apply to covered cells/zones only — no mean-dilution in `realism_v1`. Thresholds identical to legacy scalars (burn `N/total>2.5`, spray damage `>1.5×` label); any retune requires `calibration.json` + provenance.
- Per-zone `application_log[]` (product, rate, date, wind, PHI/REI), MOA resistance per zone, buffer/water-body masks, drift geometry provisional.
- Impact: `~2×` mean cases now resolve as one poor + one good zone; label/PHI/REI/plant-back still block, now zone-scoped. Half-field fixtures assert divergence with clean half in legacy tolerance.

## 7. Livestock cohorts and individuals (integrated, detail-gated)

- `detail herd|cohort|individual` (`advanced-systems-state.ts:25`). `CohortState {id, herdId, housingId, rationId, ageClass, head, avgWeightKg, healthPct, animalIds[]≤100}` (≤64/herd); `AnimalState {id, herdId, cohortId, tag, sex, ageDays, weightKg, BCS, sire/dam, healthStatus SEIR, diseaseId, injuryId, withdrawalUntil, lactation/milk/SCC, status}` (≤5000/herd) (`realism-contracts.ts:57-97`).
- `livestock-cohorts.ts`: `FULL_TABLE_CAP 2500`, sentinels 250 for large flocks + distribution, `ensureCohorts` (1-cohort roll-up ≡ legacy), `ensureIndividuals` (mammals full table, layers/broilers sentinel), `advanceAnimalsSeir` pen-isolated, `advanceAnimalsGrowth`, `checkAnimal/CohortSaleAllowed` (`WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL`), `parseAnimalScope`/`moveAnimals`, genetics ledger (cap 2000, pedigree depth 4, `genetics` stream), per-cow dairy (`dairyPerCow`, mastitis, `calveAnimals`, tank aggregate). `detail==herd` returns untouched (legacy hash); wired in `livestock.ts:471-472,1117-1144`.
- Impact: outbreak in one pen no longer condemns clean pens; treated-cow milk dumped per head; pedigree/inbreeding bounded; free-range vs indoor run as separate herds/cohorts with distinct `housingId`.

## 8. Housing and grazing (integrated; calibration open)

- `HousingState {id, kind: freerange|pasture|confinement|freestall|brooder|pen, capacityHead, areaAcres?, beddingKind?, ventilation?}` and `PaddockState {acres, forageKgHa, forageCeilingKgHa, restDays, residualCm, parasiteLoad, fenceOk}` are real `FarmState` fields (`housings?`, `paddocks?`) in `types.ts`; `validateHousingState`, `validatePaddockState`, and `assertHousingInvariants` enforce capacity, area, and fence constraints (`housing.ts`).
- `grazing.ts` implements rotational grazing: paddock regrowth toward a ceiling, overgrazing residual/ceiling penalties, rest-day recovery, parasite gain/decay, winter switchover, per-pen manure spread, and housing-pair economics. `housing-grazing.ts` remains the shared provisional band and pasture-growth source.
- Agent tools: `get_herd_guide`, `create_housing`, `move_herd`, `fence_check`, `rotate_pasture` (`registry/housing.ts`); `HOUSING_FULL` and `FENCE_DOWN` block moves. Tests: `housing.test.ts`, `housing-grazing.test.ts`, plus livestock-depth fixtures.
- Impact: free-range and indoor herds carry distinct cost, welfare, disease, predation, product-quality, and manure flows; paddock rest and residual height constrain stocking instead of acting as labels.
- Remaining open: every §G multiplier/cost is provisional `estimate` provenance pending M13-10; no sensor/collar suite (HM-25) and no arbitrary-polygon paddocks.

## 9. Performance and determinism (partial)

- Chunking + dirty-bit Night-close, SoA arrays, deterministic sharding by `(fieldId,chunkId)`/`(herdId,range)` with sorted merge; `--workers=0` single-threaded fallback bit-identical (`spatial/parallel/*`, `scripts/bench/*`). RNG addressed by entity (`grid-chunk`, `herdId:headIdx`), never worker order; new streams `grid.soil/grid.weather_noise/herd.individual/pen.health` isolated per 24 §2.3.
- Impact: 1-zone/`herd`-detail matches legacy hashes; full-fidelity budgets (`realism` Night-close p95 ≤500ms provisional) measured by `bench:tick` + `check-budgets` CI gate. Persistent worker pool and grid tick wiring remain open.

## 10. Observability, tools, scoring (integrated readers; paginated)

- Tools accept `zoneId|zoneIds|zoneAcres` (`registry-work-order-zones.ts`), `cohortId/animalIds/tag` via `parseAnimalScope` (cap 100/op, paginated); `get_zone_detail` (cells page 25), `get_grid_status`, `variable_rate_apply` (validate-only ≤25 rates), `verify_field` zone-optional, soil-test/scout zone-scoped reads. `WorkOrderObservation += {zoneId?, zoneProgress?, doneAcres?}`; alerts append `ZONE_COMPLETE/ZONE_STRESS/PEN_HEALTH/WITHDRAWAL_ACTIVE` with cause chains (`observe.ts`).
- Scoring: `zoneLines/lotLines/headLines` via `zone-observability.ts` (direct zone stands else apportioned acres × potential; exact-cent distribution); lot NAV `fieldId/zoneId` passthrough; per-head weights `health×BCS×lactation` else cohort means; `computeNav` totals unchanged (`scoring.ts:540-589`, `nav.ts`, `registry/observability.ts` paginated at 25).
- Impact: agents can plant/spray/scout/verify per zone, treat/move per pen/head, and sell per-zone lots — all within the 12-call × 25-item round budget. `standard` tool shapes/hashes unchanged when new params omitted.

## 11. Remaining work / exit

- Wire zone plant/harvest/spray registry tools; wire grid kernels + weather deltas into tick; persistent worker pool; machine-capacity zone granularity; external calibration review (M13-10). The former promotion-vote/23-update exit criterion is superseded: these mechanics are the single baseline described in `docs/rulesets.md`.
