# Environmental remediation — concrete implementation plan

Actionable source/test tasks only. Tasks are deduplicated by owning source symbol; each batch enforces no file overlap. No `src/` or `lat.md/` edits here.

## Batch 1

### E01 — Paired decision-specific environmental lens counterfactuals
- ENV: ENV-001
- Files/symbols: `src/farmbench/runner/lifecycle-drivers-environmental.ts` — `applyEnvironmentalLens`, `fieldLens`, `soilLens`, `LensCounterfactualSpec`, `COUNTERFACTUAL_SPECS`, `environmentalLensCounterfactual`, `evaluateEnvironmentalLenses`
- Changes:
  - Add a `fieldLens` arm holding soil/compaction constant and varying only crusting rain plus replant response.
  - Add paired careful/control 365-day specs for rain/heat/frost/hail/pest lenses; vary one environmental lever per pair.
  - Compute `deltaNAVCents` via `computeNav` on the paired states; flag remaining seam-proxy rows `proxy:true`.
  - Do not assert profitable seeds or NAV bands (runtime/provider evidence only).
- Tests: `tests/unit/runner/drivers-scenarios-competitors.test.ts`, `tests/unit/counterfactual-harness.test.ts`
- Determinism: fixed seeds; pure `computeNav`; no clock/provider; identical inputs yield identical deltas.

### E03 — Publish named derived fields in observation
- ENV: ENV-002
- Files/symbols: `src/farmbench/engine/observe-views.ts` (`buildObservationContext`, `buildObservationTail`), `src/farmbench/engine/observe-views-slices.ts`
- Changes:
  - Publish `nectarWindow` `{ bloomActive, cutBlackoutUntilDay, basis }` from `lastForageCutDay + FORAGE_CUT_NECTAR_WINDOW_DAYS`.
  - Add vernalization hours/shortfall, drainage retention fraction, graze days-to-clean/decay floor, combustion risk, spike probability band.
  - Add `waterStressed` flag, population-vs-bonus split, and drift geometry to the consolidated readout; attach `enablingTool` hints.
  - Recompute every field from persisted state inside the engine, not caller args.
- Tests: `tests/unit/observation-completeness.test.ts`, `tests/unit/p2-environmental-observability.test.ts`
- Determinism: pure derivation from state; no RNG or wall-clock reads.

### E05 — Single regime-aware weather resolver
- ENV: ENV-003
- Files/symbols: `src/farmbench/engine/weather.ts` — `weatherForRunDay`, `weatherForStateRead`, `dailyWeather`, `relativeHumidityForDay`
- Changes:
  - Make `weatherForStateRead` the one resolver for every read path, threading seed/climate/yearIndex/catalog.
  - Replace generator-weather and fixed-temperature reads with resolved per-day values.
  - Keep storm-gust and regime solar/wind multipliers inside the resolver only.
- Tests: `tests/unit/engine/weather.test.ts`, `tests/unit/energy-fixes-weather.test.ts`
- Determinism: seeded `uniform`/`dailyWeather`; same inputs give identical daily weather.

### E07 — Full alert/notice payloads with enabling tools
- ENV: ENV-004
- Files/symbols: `src/farmbench/engine/observe-alerts.ts` — `environmentalReadinessAlerts`, `noticeEnablingTool`, bounded alert constructors (`slice(0, N)` sites)
- Changes:
  - Return `{ id, message, severity, enablingTool }` from every alert surface; validate names via `validateRegisteredToolReference`.
  - Cap lists explicitly by priority rather than silently slicing away safety notices.
  - Add missing enabling tools for containment, clamp-setting, capacity and PPE alerts.
- Tests: `tests/unit/enabling-tool-integrity.test.ts`, `tests/unit/p2-environmental-observability.test.ts`
- Determinism: state-only; no provider calls; stable alert ordering.

### E10 — Bounded consecutive-day pest integrator
- ENV: ENV-005
- Files/symbols: `src/farmbench/engine/pests.ts` — `advancePestPressure`, `pestSettledValueFactor`, `PEST_PROFILES`, `pestObservationAlerts`
- Changes:
  - Replace single-day/cliff pressure with a bounded consecutive-day accumulator and graduated loss bands.
  - Clamp per-day accrual and saturate at a published cap; expose `lossPosted`/`lastLossDay` in the incident view.
  - Keep the treatment economics authority in `pestSettlementEconomics`.
- Tests: `tests/unit/engine/pests.test.ts`, `tests/unit/final-pest-pressure.test.ts`
- Determinism: integer/clamped arithmetic on persisted pressure; no RNG.

## Batch 2

### E02 — 365-day cold-start persona driver
- ENV: ENV-012
- Files/symbols: `src/farmbench/runner/lifecycle-drivers-environmental.ts` (driver registry), `src/farmbench/engine/machinery-system.ts` (condition/downtime/repair state)
- Changes:
  - Add a 365-day `cold_start` driver comparing laid-up/winter vs exposed/summer fleets via public tools on fixed seeds.
  - Publish realized condition, downtime, repair cash and NAV; label any seam-proxy row `proxy:true`.
  - Expose the machinery condition/repair projections the driver consumes.
- Tests: `tests/unit/runner/drivers-scenarios-competitors.test.ts`, `tests/unit/equipfixes-machinery.test.ts`
- Determinism: fixed seeds, public-tool calls only; no live provider.

### E04 — Status tools publish derived fields and enabling hints
- ENV: ENV-002, ENV-003
- Files/symbols: `src/farmbench/tools/registry/observability.ts` — `get_field_status`, `get_nutrient_status`, `observabilityToolEntries`
- Changes:
  - Publish the same derived fields as `buildObservation` (vernalization, sufficiency, retention, drift geometry).
  - Resolve weather via `weatherForStateRead` with seed/climate/yearIndex from the context.
  - Validate every `enablingTool` through `validateRegisteredToolReference`.
- Tests: `tests/unit/runner/observe-status-tools.test.ts`, `tests/unit/tool-schema-parity.test.ts`
- Determinism: derived from state and seeded weather; no clock.

### E06 — Night labor tick uses shared resolver and gates
- ENV: ENV-003, ENV-017, ENV-018
- Files/symbols: `src/farmbench/engine/labor-system.ts` — night `weatherForRunDay` call (~1053), `advanceWorkWindowNight` processing (~779)
- Changes:
  - Replace the direct `weatherForRunDay` call with the shared resolver, threading seed/climate/yearIndex.
  - Route nightly night-work gate evaluation through `workWindowGateForOrder` instead of a local path.
  - Keep heat-injury and injury rolls dependent on resolved night weather.
- Tests: `tests/unit/runner/observe-status-tools.test.ts`, `tests/unit/workerfixes-fatigue-specialty.test.ts`
- Determinism: seeded weather and state; no provider.

### E08 — Foundation alert surfaces and live-status projection
- ENV: ENV-004, ENV-015, ENV-014, ENV-024
- Files/symbols: `src/farmbench/tools/registry/foundation.ts` — alert maps (`get_herd_status`), `apiaryQuality`, `get_winter_ration`, `VALIDATION_ERROR` read responses
- Changes:
  - Emit full `{ id, message, severity, enablingTool }` alert objects with validated tool names.
  - Have `apiaryQuality` consume the canonical apiary projection from E09 (one authority).
  - Source `waterHeated` from herd/water-ops seams in `get_winter_ration`, defaulting false.
  - Surface `poultryNextActions` through the observation/status read responses.
- Tests: `tests/unit/w3-read-tools.test.ts`, `tests/unit/agent-readiness-v2-crossfile.test.ts`
- Determinism: state-derived; no I/O.

### E30 — Wire poultryNextActions into observation
- ENV: ENV-024
- Files/symbols: `src/farmbench/engine/poultry.ts` (`poultryNextActions`), `src/farmbench/engine/observe.ts` (`buildObservation`), `src/farmbench/engine/observe-views.ts` (`buildObservationTail`)
- Changes:
  - Call `poultryNextActions` from the observation projection (currently defined with zero callers).
  - Publish the result in `buildObservation` and the status/validation-error read path.
  - Keep the helper pure and idempotent; no new RNG.
- Tests: `tests/unit/w4-poultry.test.ts`, `tests/unit/observation-completeness.test.ts`
- Determinism: pure function of state; no clock.

## Batch 3

### E09 — Canonical apiary derived projection
- ENV: ENV-015, ENV-002
- Files/symbols: `src/farmbench/engine/apiary-quality.ts` — new `apiaryObservationProjection` helper, `honeyGradeFromHiveState`, `forageIndex`, `FORAGE_CUT_NECTAR_WINDOW_DAYS`
- Changes:
  - Add one helper deriving nectar blackout, `waterStressed`, forage dearth and quality fields from `ApiaryState`.
  - Use it from both `buildObservation` and the status readers so value cannot diverge.
  - Keep default values documented and state-derived.
- Tests: `tests/unit/apiary-calibrated-forage.test.ts`, `tests/unit/engine/bees-w7-environmental.test.ts`
- Determinism: pure; no RNG.

### E12 — Price livestock consequences into tick NAV
- ENV: ENV-006, ENV-007
- Files/symbols: `src/farmbench/engine/livestock-tick.ts` — `thermalReserveForHerd`, `herdDiscipline` caller (~715), `parasiteLoadForHerd` caller (~734)
- Changes:
  - Add `predationLossCents` and a realized-loss component to herd observation; publish with enabling tool.
  - Compute one thermal factor in `thermalReserveForHerd` and pass it through `herdDiscipline` for gain, yield and mortality.
  - Price heat/parasite/predation consequences into the tick NAV path.
- Tests: `tests/unit/engine/livestock-husbandry-cash.test.ts`, `tests/unit/final-cross-invariants-nav.test.ts`
- Determinism: state + seeded nightly weather; no provider.

### E13 — Price market/settlement consequences into NAV
- ENV: ENV-006
- Files/symbols: `src/farmbench/engine/market-system.ts` — `createMarketSystem`, `ageStoredGrainGradesNight`, `applyDeliveryWindowMisses`
- Changes:
  - Post each storage/heating/delivery consequence into the shared cash/NAV path with a realized-loss bucket.
  - Publish a realized-loss component plus enabling tool in the market observation.
  - Keep grade ageing idempotent within a tick.
- Tests: `tests/unit/engine/markets-finance.test.ts`, `tests/unit/nav-authority.test.ts`
- Determinism: state-only; no live prices.

### E15 — Seeded bee drift geometry authority
- ENV: ENV-008
- Files/symbols: `src/farmbench/engine/bees.ts` — `driftExposureForPlacement`, `driftDepositionFactor`, `assessHiveSiting`, placement roll (~1017)
- Changes:
  - Derive `driftExposureFactor` from `driftDepositionFactor` for every placement using location/wind/distance/severity.
  - Gate the settlement drift roll and complaint outcome on that single factor.
  - Publish the derived exposure in the apiary observation.
- Tests: `tests/unit/engine/bees.test.ts`, `tests/unit/bees-w7-environmental.test.ts`
- Determinism: seeded geometry; no unseeded RNG.

### E29 — Weather-truthful caller overrides
- ENV: ENV-016
- Files/symbols: `src/farmbench/engine/agronomy.ts` (`pollinationForageWeather` ~249), `src/farmbench/engine/storage-logistics.ts` (`storageAirForDay`)
- Changes:
  - Resolve pollination forage inputs inside the engine from `dailyWeather`/`relativeHumidityForDay`.
  - List caller-supplied air/weather overrides under `ignoredArgs` instead of consuming them.
  - Keep `storageAirForDay` as the single storage-air authority and thread requested lot ids through selection.
- Tests: `tests/unit/engine/agronomy.test.ts`, `tests/unit/w3-storage.test.ts`
- Determinism: seeded weather; overrides ignored deterministically.

## Batch 4

### E16 — Spray/field geometry authority and washoff
- ENV: ENV-008, ENV-005
- Files/symbols: `src/farmbench/engine/crop-interventions.ts` — `applySprayDriftComplaints`, `sprayCoverageEfficacy`, `sprayCoverageEfficacy`/`REI` helpers
- Changes:
  - Derive every exposure factor from one seeded geometry authority and gate settlement on it.
  - Add bounded post-spray rain washoff and a graduated (not binary) breach penalty.
  - Keep complaint ids idempotent per spray pass/neighbour.
- Tests: `tests/unit/v6-crop-physics.test.ts`, `tests/unit/engine/crop-operations.test.ts`
- Determinism: seeded geometry; no wall-clock.

### E17 — Spatial field-weather geometry authority
- ENV: ENV-008, ENV-011
- Files/symbols: `src/farmbench/engine/spatial/weather-field.ts` — `hailSwathForDay`, `standardCellWeatherFor`, `cellWeatherInputs`
- Changes:
  - Remove the regional `Math.max` hail floor so swath/shelter multipliers actually change damage.
  - Wire `standardCellWeatherFor` into the field-local weather read path; keep one cell geometry authority.
  - Expose field location inputs so agent placement can change exposure.
- Tests: `tests/unit/engine/weather.test.ts`, `tests/unit/microclimate-tails.test.ts`
- Determinism: seeded swath geometry from field id/day; no RNG.

### E18 — Reachable heat-dome and public event arming
- ENV: ENV-009
- Files/symbols: `src/farmbench/engine/events.ts` — `HEAT_DOME_TRIGGER_TEMP_C`, `HEAT_DOME_REQUIRED_HOT_DAYS`, `hotDayStreak`, arming path
- Changes:
  - Recalibrate the trigger to a seeded reachable band and keep `Math.max` only as a lower bound.
  - Arm zero-probability/harness-only events through a public seeded scenario/tool path.
  - Publish the arming state and trigger band in observation.
- Tests: `tests/unit/reachable-thresholds.test.ts`, `tests/unit/engine/events-chains-e.test.ts`
- Determinism: seeded weather sweep; identical seeds give identical arming.

### E19 — Use crop-specific flowering heat threshold
- ENV: ENV-009
- Files/symbols: `src/farmbench/engine/timing-curves.ts` (`FLOWERING_HEAT_RULES`), `src/farmbench/engine/agronomy.ts` (`floweringHeatYieldFactor` caller ~1395)
- Changes:
  - Use `FLOWERING_HEAT_RULES[group].thresholdC` directly at the flowering kill site for flowering crops.
  - Keep `HEAT_DOME_TRIGGER_TEMP_C` as the generic gate elsewhere; do not lower it globally.
  - Ensure a hot flowering day within the seeded band arms the shatter factor.
- Tests: `tests/unit/agronomy-environment-depth.test.ts`, `tests/unit/engine/agronomy.test.ts`
- Determinism: table lookup + seeded weather; no RNG.

### E20 — Register named tools and argument keys in canonical schemas
- ENV: ENV-010
- Files/symbols: `src/farmbench/tools/registry.ts` (`fallbackInputSchema`), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME`, `ALL_TOOL_ARG_KEYS`, `ENV_READINESS_HANDLER_ARG_KEYS`)
- Changes:
  - Add missing canonical keys (`housing`, `targetHumidityPct`, `eventId`, field locations, mid-job pause) so `exportToolSchemas` exposes them.
  - Map alias-only names to canonical tool entries, keeping closed `additionalProperties:false` schemas.
  - Do not widen schema without a matching handler read.
- Tests: `tests/unit/tool-schema-parity.test.ts`, `tests/unit/runner/dispatcher-tool-matrix.test.ts`
- Determinism: static schema output; no state mutation.

## Batch 5

### E21 — Winterise action in water-ops tool
- ENV: ENV-010, ENV-011
- Files/symbols: `src/farmbench/tools/registry/water-operations.ts` (`waterOpsToolEntries`), `src/farmbench/tools/registry-work-orders.ts` (`createWinteriseIrrigationWorkOrder`)
- Changes:
  - Add a `winterise` action to `waterOpsToolEntries` delegating to `createWinteriseIrrigationWorkOrder`.
  - Expose the action and its args in the closed schema; default state-derived targets.
  - Keep one authority for winterisation work-order creation.
- Tests: `tests/unit/water-fixes-winterisation.test.ts`, `tests/unit/w4-workorders.test.ts`
- Determinism: pure work-order creation from state.

### E22 — Wire dead helpers into live seed paths
- ENV: ENV-011
- Files/symbols: `src/farmbench/engine/water-operations.ts` (`applyReplantFieldCompletion`), `src/farmbench/engine/soil.ts` (`accumulateNitrogenProcessFlux`), `src/farmbench/engine/tile-drainage.ts` (`tileDrainageForSoilWater`)
- Changes:
  - Wire `applyReplantFieldCompletion` into a `replant_field` work-order alias gated on the failed stand.
  - Post `accumulateNitrogenProcessFlux` into the live soil-update ledger each tick.
  - Route tile drainage into the soil water update; delete stale duplicates, keep one authority.
- Tests: `tests/unit/helper-readout-wiring.test.ts`, `tests/unit/wire-canonical-helpers.test.ts`, `tests/unit/water-fixes-setback-tile.test.ts`
- Determinism: state-only; idempotent per tick.

### E23 — Shared real-calendar ordinal helper
- ENV: ENV-020
- Files/symbols: `src/farmbench/core/calendar.ts` (new `monthDayToOrdinal`), `src/farmbench/engine/weather.ts` (fixed-30 mirror), `src/farmbench/engine/advanced-reproduction.ts` (`scheduleSyncProtocol`)
- Changes:
  - Add a real-month-length `monthDayToOrdinal` helper in `core/calendar.ts` and call it from both sites.
  - Compute absolute ordinals across year boundaries; use stable field-year ids for sync protocols.
  - Remove duplicated 30-day arithmetic.
- Tests: `tests/unit/core/calendar.test.ts`, `tests/unit/engine/advanced-reproduction.test.ts`
- Determinism: pure date arithmetic; no clock.

### E26 — Priced, idempotent colony water haul
- ENV: ENV-017
- Files/symbols: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` (water-haul action ~400–445), `src/farmbench/engine/bees.ts` (`colonyWaterHaulCostCents`)
- Changes:
  - Charge the existing `colonyWaterHaulCostCents` through the shared cash ledger (debit/credit) and disclose the charge.
  - Require a unique per-colony/day action id (idempotency key); reject repeats.
  - Remove the free/unbooked result marker and keep the volume cap.
- Tests: `tests/unit/engine/bees.test.ts`, `tests/unit/w3-apiary.test.ts`
- Determinism: state + deterministic cost; no provider.

### E28 — One authoritative settlement grade/index cap
- ENV: ENV-013
- Files/symbols: `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`spotGrade`, dockage), `src/farmbench/engine/crop-quality.ts` (`donAdjustedMycotoxinRisk`, `publishedTestWeightBandForCrop`)
- Changes:
  - Introduce one profile-aware grade/index cap consumed by both spot dockage and reported grade before settlement.
  - Apply the same grade authority to both sale paths (no `smoke_damaged`→`sample` divergence).
  - Keep pricing derived from persisted lot state, not caller marks.
- Tests: `tests/unit/contractmarket-fixes-settlement-ticket.test.ts`, `tests/unit/v6-markets-storage.test.ts`
- Determinism: pure catalog/profile lookups.

## Batch 6

### E11 — Publish crust loss posting and clamp recovery
- ENV: ENV-005
- Files/symbols: `src/farmbench/engine/crop-operations.ts` (`recoveredEmerged` ~1690, `crustRain48hMm`, `crustLossPct`)
- Changes:
  - Publish `lossPosted`/`lastLossDay` in the crust incident view; bound per-night loss with an explicit cap.
  - Clamp `recoveredEmerged` to persisted stand truth and avoid unbounded division by prior loss.
  - Keep the accumulator idempotent within a tick.
- Tests: `tests/unit/engine/crop-operations.test.ts`, `tests/unit/crop-fixes-verification.test.ts`
- Determinism: persisted-state arithmetic only.

### E14 — Canonical thermal/ration constants
- ENV: ENV-007
- Files/symbols: `src/farmbench/engine/livestock-ration.ts` (`heatIntakeFactor`, `heatFactorForHerd`, `SPECIES_HEAT_RECOVERY_SHARE`)
- Changes:
  - Export one canonical thermal/heat constant and helper per concept; call from gain, yield and mortality sites.
  - Align the certified ergonomic mitigation value with the canonical factor (0.75).
  - Remove duplicated literal factors from sibling modules by importing the canonical helper.
- Tests: `tests/unit/engine/livestock-husbandry-rewards.test.ts`, `tests/unit/v6-livestock-physiology.test.ts`
- Determinism: pure functions; no RNG.

### E24 — Wire solar/photoperiod into live crop development
- ENV: ENV-019
- Files/symbols: `src/farmbench/engine/phenology.ts` (`advanceStandDayWithClimate`, `effectiveGddForDay`, `solarGddModifier`), `src/farmbench/engine/agronomy.ts` (`quarterlyCropGdd` ~760)
- Changes:
  - Call the climate-aware stand advance from `agronomy` (or pass solar into `effectiveGddForDay`).
  - Use an isolated weather RNG stream and catalog-declared `allowCeiling`/response-class sensitivity.
  - Keep vernalization/photoperiod gating from overriding solar response incorrectly.
- Tests: `tests/unit/engine/phenology.test.ts`, `tests/unit/agronomy-environment-depth.test.ts`
- Determinism: seeded solar stream; identical seeds yield identical GDD.

### E25 — Route all outdoor orders through one work-window gate
- ENV: ENV-018
- Files/symbols: `src/farmbench/tools/registry-work-orders.ts` (order creation ~449–457), `src/farmbench/engine/scheduler/index.ts` (`trafficOverrideFor`, `resumeAfterTick`, activation gates)
- Changes:
  - Map crew/outdoor operations to `workWindowGateForOrder` at creation, not just spray/harvest.
  - Scope `trafficOverride` to trafficability only; do not let it bypass smoke/lightning gates.
  - Consume `resumeAfterTick` in the resume driver and clear it only when the window reopens.
- Tests: `tests/unit/engine/scheduler-gate.test.ts`, `tests/unit/w4-workorders.test.ts`
- Determinism: state + seeded clock; no provider.

### E27 — Single-source bedding/thermal/ration seams
- ENV: ENV-014
- Files/symbols: `src/farmbench/engine/livestock-husbandry.ts` (`BEDDING_DRY_DAYS`, `newbornHeadFor`, neonatal-loss path ~533), `src/farmbench/tools/registry/field-work.ts` (`get_winter_ration` ~1594), `src/farmbench/tools/registry/foundation.ts` (winter-ration read ~E08 contract)
- Changes:
  - Single-source the bedding-dry window and thermal factors; align the 2-day/7-day disagreement.
  - Scope neonatal losses to the cohort, not the whole herd.
  - Source `waterHeated` from the herd/water-ops seam in `get_winter_ration`, defaulting false.
- Tests: `tests/unit/engine/livestock-husbandry-rewards.test.ts`, `tests/unit/w2-nutrition.test.ts`
- Determinism: state-derived; no RNG.

## Deferred

- **ENV-021 (doc-only):** 12 sub-findings — citation/wording updates only; 0 source tasks.
- **ENV-022, ENV-023 (already fixed):** 2 clusters — live call/price seams already present; 0 source tasks.
- **Profitable-seed / reviewed-NAV-band publication** across ENV-001, ENV-012, ENV-019 and similar lenses (~40 persona/profit findings): runtime/provider evidence required; replaced by deterministic lens, driver, derived-state and NAV-authority tasks (E01, E02, E12, E13, E24).
- **Prose-only "name the canonical tool in docs" recommendations** (ENV-004, ENV-010): handled via schema/entry tasks (E07, E20) rather than doc edits.
- **Cluster coverage:** 21 source clusters (ENV-001..ENV-020, ENV-024) → 30 tasks; 3 clusters deferred (ENV-021..ENV-023).

## Summary

- **Tasks:** 30 (E01–E30), grouped into 6 batches of ≤5 tasks; no source file appears twice within a batch.
- **Top subsystems:** observation/status projections (E03/E04/E08/E09/E30), weather/geometry authorities (E05/E15/E16/E17/E23/E24), settlement & NAV pricing (E12/E13/E28), alerts & enabling tools (E07/E20/E21), accumulation & helper wiring (E10/E11/E22), thresholds & gates (E18/E19/E25/E26/E27).
- All tasks are deterministic (seeded/pure/state-derived); none require a live provider or profitability claim.
