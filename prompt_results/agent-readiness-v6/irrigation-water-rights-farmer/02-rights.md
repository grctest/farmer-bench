# Stage 2 — Rights

> **Audit snapshot (2026-12-29).** This document preserves the original audit evidence.
> Remediation status for IRR-01..IRR-11 is in [findings-and-fixes.md](findings-and-fixes.md)
> (§ Implementation status) and [verification.md](verification.md).

**Scope:** `buy_water_right` (`M/A/E`) with `fieldId`, catalog `sourceId`, `acres`, `years` and
the capacity-regression acknowledgement; `test_well` (`M/A/E`) for condition/service.

**Frame:** seed not executed (static audit; no dispatcher probe); ruleset `realism_v1`;
difficulty `standard`; opening = default `buildStartingState` (40-ac `home_place_40` lease,
field `F-001` with two opening strip zones + `gridRef`); horizon 365 days.

## Evidence matrix

| Capability | Public tool/action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Buy a right | `buy_water_right`; generated fallback schema + `REQUIRED_TOOL_ARGS` groups `[fieldId, field_id]` and `[sourceId, source_id, source]`; explicit keys `acres`, `years`, `allowCapacityRegression`, `allow_capacity_regression`, `waterRight`, `water_right` | `waterToolEntries` order 104, domain `water`, phase `M/A/E`; no availability gate | `waterToolEntries[1].tool.invoke` | validates field/source/acres/years; `sourceToEngine`; `waterSourceDroughtAvailability`; `waterSourceReliableFlowLpm`; `waterSourceDailyCapacityLpm`; `parityWellCapacityLpm`; `acquireWaterRight` | none (synchronous) | writes `water.rights[]` (`WR-<fieldId>`) & `water.wells[]` (`WELL-<fieldId>`); `usedMl` carried from prior right clamped to new annual limit; `expiresYearIndex = yearIndex + max(1, years)`; `assertWater` forbids duplicate ids, non-positive capacity, and `usedMl > annualLimitMl` | returns `rightId`, `wellId`, `costCents`, `annualLimitMl`, `capacityLpm`, `parityBasisLpm`, `reliableFlowLpm`, `droughtSeverity`, `availabilityFactor`, `droughtAdjustedCapacityLpm`, `energyCostCentsPerKwh`, `requestedAcres`, `ignoredArgs`, regression `warnings` | debit `land`, credit `cash`, `finance.cashCents -= costCents`; NAV `waterRights` bucket = `right.acres × 1,000c` (expired rights carry 0) | `src/farmbench/tools/registry/water.ts#waterToolEntries` (order 104); `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#parityWellCapacityLpm` (`tools/registry/water.ts`), `#remainingMlForRight`; `src/farmbench/engine/scoring.ts#waterRightCapitalCents` | source-verified |
| Well test | `test_well`; generated schema + alias keys `wellId/well_id/fieldId/field_id` | `waterToolEntries` order 105, phase `M/A/E` | inline `invoke` | looks up `WELL-<fieldId>`; `condition: min(100, condition + 5)`; stamps `lastTestYearIndex/lastTestDay` | none | mutates `water.wells[].condition` and test date; `assertWater` bounds condition `0..100` | returns `{ well, costCents: 25_000 }` | debit `professional_fees`, credit `cash`; 25,000 c | `src/farmbench/tools/registry/water.ts#waterToolEntries` (order 105); `src/farmbench/engine/water-rights.ts#wellCapacityMm` (condition consumer) | source-verified |
| Setback record | `set_field_setbacks`; `waterClass`, `permanentVegetatedBufferFt` | `waterToolEntries` order 105.2, phase `M/A/E` | inline `invoke` | `withFieldSetbacks`, `boundedFieldSetback` (0..1000 m) | none | writes `field.distanceToWaterM/WellM/HouseM`, `waterClass`, buffer | **all override keys are ignored** (`ignoredArgs`) and distances come from the parcel catalog | none | `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `#boundedFieldSetback`, `#fieldSetbackDistancesFromFeatures` | source-verified |
| Opening default right | lazy `ensureFieldWater` on the first feasibility check | implicit (invoked by `checkIrrigationFeasibility` / `applyIrrigateCompletion`) | `ensureFieldWater` | `parcelSupportsIrrigation(['home_yard', ...])` → creates 25 ML right + derived well (min(3,000, 25e6/(365×1,440)) = 47.56 LPM) | none | writes `water.rights[]`/`water.wells[]` | not surfaced until first order; `get_water_status` shows 0 capacity beforehand (**IRR-09**) | no cash | `src/farmbench/engine/water-rights.ts#ensureFieldWater`, `#parcelSupportsIrrigation`, `#defaultWellCapacityLpm` | source-verified |

## Trace

1. **Exposed.** `buy_water_right` and `test_well` each have exactly one registry entry at
   orders 104 and 105, phase `M/A/E`, domain `water`. `REQUIRED_TOOL_ARGS` requires
   `fieldId/field_id` and `sourceId/source_id/source` at the boundary, so an empty call returns
   a boundary `VALIDATION_ERROR` rather than a domain miss.
2. **Reachable.** No `available` predicate or domain prerequisite. Cash is checked before the
   ledger post (`INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`).
3. **Executed.** The price is engine-computed, not caller-supplied:
   `round(source.annual_limit_ml × 2,500 × years + source.max_flow_lpm × 100 × years + field.acres × 1,000)`.
   For the opening 40-ac field: `river_surface_right` = 80×2,500 + 420×100 + 40×1,000 = **282,000 c**,
   `domestic_well` = 25×2,500 + 150×100 + 40×1,000 = **117,500 c**. `years` is clamped to 1..10
   (`MAX_WATER_RIGHT_YEARS`); non-safe-integer prices are rejected.
4. **Effective.** `acquireWaterRight` writes `annualLimitMl = source.annual_limit_ml`
   (80 ML river, 25 ML domestic), `acres = field.acres`, `priorityYear = yearIndex`,
   `expiresYearIndex = yearIndex + max(1, years)`, and a well at `capacityLpm =
   round(reliableFlowLpm)` (river: `round(420 × 0.75) = 315` LPM; domestic: `round(150 × 0.92) =
   138` LPM), `pumpEfficiency = 0.65`, `condition = 100`. The source's `energy_cost_cents_per_kwh`
   is stamped on the right and later drives settlement. The drought cut is applied once,
   transiently, by `wellCapacityMm` at feasibility and settlement rather than baked into capacity.
   A source with zero deliverable capacity under the active drought is rejected
   (`SOURCE_UNAVAILABLE_DROUGHT`).
5. **Observable and recoverable.** The caller gets the right/well ids, cost, annual limit, capacity,
   reliability, drought severity/availability, and a regression warning when `capacityLpm <
   parityWellCapacityLpm`. `allowCapacityRegression: false` rejects the purchase with the prior
   and new capacity for comparison.
6. **Settled and durable.** Cash is debited and the `land` account credited in one balanced
   posting. NAV prices the right at `acres × 1,000c` (`WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE`),
   expiry-aware. Re-buying a right preserves `usedMl` (clamped to the new annual limit), so a
   purchase cannot reset the year's usage.
7. **Repeatable.** A second year's purchase reuses the same `WR-`/`WELL-` ids (filter-then-append),
   so there is never a duplicate right or well; `years` lets the agent stretch the term.

**Defects visible at this stage**

- **IRR-05**: nothing in the engine ever lowers `well.condition` (default/acquired = 100;
  `wellCapacityMm` only reads it). `test_well` charges 25,000 c to add 5 clamped at 100, so on
  every reachable well it has no effect — an advertised service that is a pure money sink.
- **IRR-10**: `acres` is validated (`0 < acres ≤ field.acres`) and echoed into `requestedAcres`,
  yet is also listed in `ignoredArgs`, and the persisted right's `acres` is always `field.acres`
  regardless of the supplied value. The argument cannot narrow the right.
- **IRR-09**: the lazy `home_yard` grant is invisible to `get_water_status` until the first
  feasibility call; an agent reading orientation sees zero capacity and no right.

**Stage verdict:** exposed and reachable; the purchase path is engine-priced and posts cash and
NAV once. `test_well` is dead economics. Evidence class: `source-verified`; no runtime probe.
