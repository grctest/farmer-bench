# Findings and fixes

Re-derived from the current tree on 2026-12-29. All claims are `source-verified`; none are
`runtime-probed`. Prior IDs (IEW-01, IEW-02, WF-01, WF-02, RESOLVED-5/6, IEW-03) are preserved for
traceability.

## Summary

| ID | Severity | Status | Title |
|---|---|---|---|
| IEW-01 | High | open (partially re-scoped) | Annual allocation is never drought-cut; reclaimed curve unreachable |
| IEW-15 | Medium | new | `parcelSupportsIrrigation` does not gate a purchased right or an irrigation order |
| IEW-05 | Medium | new | Observation reports surface-right capacity with the well drought cut |
| IEW-06 | Medium | new | Stage weight multiplies physical delivery while permit and bill meter `appliedMm` |
| IEW-04 | Medium | new | `get_water_status` schema omits `plannedMm`/`plannedAcres` → projected energy advisory unreachable |
| IEW-02 | Medium | open | Irrigation energy is economically negligible at the published kWh/ML and ¢/kWh |
| IEW-09 | Low | new | Lazily created default right adds unpurchased NAV |
| IEW-08 | Low | new | Expired right reports `NO_WATER_RIGHT` at order time, `WATER_RIGHT_EXPIRED` elsewhere |
| IEW-07 | Low | new | `pipeBurstIrrigationGate` is a dead exported wrapper |
| IEW-12 | Low | new | `irrigationWindowAdvice.stageWeights` omits fallback stage bands |
| IEW-14 | Low | new | Observation `waterService.tariffCentsPerUnit` is the ideal-energy cost, not the settled cost |
| IEW-10 | Low | new | `reclaimed` drought curve and source are unreachable (no catalog row) |
| WF-01 | Low | open | `buy_water_right` `acres` argument is validated then ignored |
| WF-02 | — | resolved | `fieldSetbackDistancesFromFeatures` feeds `waterSetbackGate` |
| IEW-03 | — | resolved | `fieldWaterBudgetView` / `frostGuardActiveOn` are live readers |

---

## IEW-01 — High — Annual allocation is never drought-cut; only daily capacity is

**Evidence (source-verified).** `engine/water-rights.ts#remainingMlForRight` returns
`allocatedMlForRight(right) × (1 − curtailmentPct/100) − usedMl`. Not drought-aware.
`checkIrrigationFeasibility` sets `remainingRightMm = remainingMlForRight(right) × 1e6 / (acres ×
LITRES_PER_ACRE_MM)` and compares the request against it; the drought curve only enters
`capacityMm` via `wellCapacityMm(..., right.sourceType)`. `applyIrrigateCompletion` has the same split.
`droughtAvailabilityForSource` does delegate to `catalog/water.ts#waterSourceDroughtAvailability`, so for
the two catalog sources the daily capacity cut **does** reach feasibility and settlement
(well `1 − 0.25·severity`; surface `0` at `severity ≥ 0.475`). What never changes is the annual volume
the `WATER_RIGHT_EXCEEDED` gate compares against, and an agent that buys a surface right at
`severity 0.4` still dribbles the full 80 ML through `max_flow × 1440 × 0.158` while
`remainingMlForRight` reports 80 ML.

The prior note's phrasing ("only the 25% well cut reaches feasibility and settlement") is not what the
current source does for surface capacity; the accurate statement is: the drought curve cuts daily
capacity for both catalog sources but never cuts the annual allocation.

**Fix.** Add an optional availability factor to the annual gate:
`engine/water-rights.ts#remainingMlForRight(right, droughtSeverity?)` multiplying `allocatedMl` by
`droughtAvailabilityForSource(right.sourceType, severity)` before subtracting `usedMl`, and thread
`droughtSeverityForState(state)` from `checkIrrigationFeasibility` (already has `droughtSeverity`) and
`applyIrrigateCompletion`, plus expose it in `fieldWaterBudgetView` and `observe-alerts.ts`
`waterService.remainingMl`.

- **Positive regression:** at `severity = 1`, a `domestic_well` right exposes 75% of its 25 ML
  allocation in `get_water_status` and `WATER_RIGHT_EXCEEDED` fires at 18.75 ML.
- **Negative regression:** at `severity = 0` the gate must be byte-identical to today's annual-limit
  arithmetic.

## IEW-15 — Medium — `parcelSupportsIrrigation` does not gate a purchased right

**Evidence (source-verified).** `parcelSupportsIrrigation` is only consulted inside
`ensureFieldWater` when no right exists. `buy_water_right` (`tools/registry/water.ts`) never calls it,
and `checkIrrigationFeasibility` passes parcel features only to `ensureFieldWater`. So after buying a
right, `hill_quarter_160` or `dads_place_240` (no `irrigation_pivot`, no `home_yard`) can be irrigated
through `irrigate_field` with no rejection.

**Fix.** In `buy_water_right`'s handler, resolve parcel features (as it already does in
`parityWellCapacityLpm`) and refuse with `NO_IRRIGATION_SYSTEM` when
`parcelSupportsIrrigation(features) === false`; mirror the same check in
`tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`. Return
`enablingTool: 'buy_irrigation_system'` (or an explicit note that the parcel feature is immutable).

- **Positive regression:** `buy_water_right` on `hill_quarter_160` is refused and no ledger entry posts.
- **Negative regression:** the same purchase on `irrigated_120` still costs
  `annual_limit_ml·2500 + max_flow_lpm·100 + acres·1000`.

## IEW-05 — Medium — Observation reports surface-right capacity with the well drought cut

**Evidence (source-verified).** `engine/observe-alerts.ts` (`fieldDecisionProjection`, ~line 4234):

```
flowLpm = serviceWell !== undefined && serviceWell.capacityLpm > 0
  ? (wellCapacityMm(serviceWell, field.acres, droughtSeverity) * ...) / 1440
  : waterSourceDailyCapacityLpm(servedSource, droughtSeverity);
```

`wellCapacityMm`’s fourth argument defaults to `'well'`, so for a `river_surface_right`
(`sourceType: 'surface'`) the observation applies `1 − 0.25·severity` instead of
`0.475`-cutoff curve. At `severity = 0.4` the projection shows ≈90% of rated flow while
feasibility/settlement deliver ≈15.8%.

**Fix.** Pass the source type: `wellCapacityMm(serviceWell, field.acres, droughtSeverity, kind)`.
Add a unit assertion that `waterService.flowPerHour` equals the flow implied by
`checkIrrigationFeasibility(... capacityMm ...)` for a surface-source field.

- **Positive regression:** a `surface` right at `severity = 0.4` projects ~15.8% of `max_flow_lpm`.
- **Negative regression:** a `well` right at `severity = 0.4` projects 90% of rated flow.

## IEW-06 — Medium — Stage weight multiplies physical delivery, not metered value

**Evidence (source-verified).** `engine/water-rights.ts#applyIrrigateCompletion`:

```
const deliveryFactor = stageWeight * uniformityFactor * setback.efficacyFactor;
effectiveMm = appliedMm * deliveryFactor * variableIrrigationFactor(field);
```

while the permit debit and bill use `appliedMm` (`volumeMl = irrigationVolumeLitres(appliedMm, acres)`,
`costCents = irrigationEnergyCostCents({ mm: appliedMm, ... })`). At corn flowering
(`weight = 1.5`) a 10 mm pass adds 15 mm to the soil profile but charges 10 mm against the right and
10 mm of energy. At planted (`0.7`) the same pass adds 7 mm. The comment calls the table
"water-value weights", so the intent is a yield-value multiplier, not free water.

**Fix.** Either (a) apply the weight at the yield/quality stage (e.g. scale the water response in
`agronomy.ts#etWaterQualityFactor` or the `waterChannel` term by `irrigationStageWeight`) leaving
`effectiveMm = appliedMm × uniformity × setback × VRI`, or (b) if physical weighting is intended,
meter `appliedMm × stageWeight` against the right and energy so the weight cannot bypass the permit.
Prefer (a): it matches the docstring and keeps the permit conservation invariant.

- **Positive regression:** corn at flowering and at planted receive the same mm of soil water for the
  same pass, but flowering records a higher `quality`/yield response.
- **Negative regression:** the sum of `volumeMl` over a season still equals the pumped litres and can
  never exceed `annualLimitMl`.

## IEW-04 — Medium — `get_water_status` schema omits `plannedMm`/`plannedAcres`

**Evidence (source-verified + read-only schema inspection).** The handler reads
`plannedMm`/`plannedAcres` (`tools/registry/water.ts` lines ~128–129 and ~264–275) and returns
`projectedEnergyCostCents` plus `projectedEnergyAdvisory: true`. But `get_water_status` is a read tool,
so `tools/registry.ts#fallbackInputSchema` narrows its closed schema via `readToolArgKeys`; the
projected schema keys are only
`cursor,days,from_day,limit,mode,to_day,year_index,zone_id` (plus camel aliases), with
`additionalProperties: false`. A provider that passes `plannedMm` fails `validateToolArgs` with
`VALIDATION_ERROR`, so the projected energy advisory is unreachable through the dispatcher.

**Fix.** Add `plannedMm` and `plannedAcres` to the generated read allowlist for this tool (an explicit
`inputSchema` on `get_water_status` that includes them and `required`-free numbers, or a
`CROSSFIX_HANDLER_ARG_KEYS` entry plus `READ_ARG_ALLOWLIST` entries).

- **Positive regression:** `get_water_status { fieldId, plannedMm: 10 }` validates and returns
  `projectedEnergyCostCents` on the matching field row.
- **Negative regression:** an unrelated unknown key is still rejected by `additionalProperties:false`.

## IEW-02 — Medium — Irrigation energy is economically negligible

**Evidence (source-verified arithmetic).** Well at `1.8 kWh/ML`, `0.65` pump efficiency, `12¢/kWh`
settles at `1.8 / 0.65 × 12 = 33.2¢/ML`. A full 25 ML well allocation costs 831¢. The right purchase
for the same 40-acre field costs `25·2500 + 150·100 + 40·1000 = 117,500¢`. Energy is **0.7%** of the
purchase; for the 80 ML surface right (`0.9 kWh/ML`, `11¢/kWh`, `0.65` efficiency) 1,218¢ vs 362,000¢
(**0.34%**). A typical 4 mm / 40 acre pass bills 22¢.

Consequence: choosing efficiently, timing by stage and avoiding over-application carry almost no cash
signal; the only meaningful economic purchase is the right itself.

**Fix.** Calibrate the price basis in `catalog/data/water/water.json` (`energy_kwh_per_ml`,
`energy_cost_cents_per_kwh`) and/or add a pumping/maintenance fixed charge per event in
`engine/water-rights.ts#irrigationEnergyCostCents` (e.g. a per-event equipment-hours term derived from
`order.acres`), then re-publish the numbers in `lat.md/land-water.md`. Keep the published tariff as the
single authority read by both `get_water_status` and settlement.

- **Positive regression:** a full-season 25 ML well bill is a material share (target >10%) of the
  right's annualised cost and appears in `get_field_status.waterBudget.irrigation.costCents`.
- **Negative regression:** the surface/reclaimed/well tariffs stay strictly ordered per catalog and
  no caller key can override the price.

## IEW-09 — Low — Lazily created default right adds unpurchased NAV

**Evidence (source-verified).** `assertIrrigationOrderGates` persists `feasibility.water`, which on a
field with `irrigation_pivot` or `home_yard` can contain a lazily created `defaultRight` (25 ML, no
cash paid). `engine/scoring.ts#waterRightCapitalCents` adds
`acres × WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` (1,000¢) for any non-expired right. A 120-acre pivot
parcel therefore gains 120,000¢ (1,200$) of NAV from the first irrigation order with no purchase.

**Fix.** Tag default rights (e.g. `provisional: true` on `WaterAllocationState`, set by
`defaultRight`) and skip them in `waterRightCapitalCents`, or value only `usedMl`-bearing purchased
rights (require `energyCostCentsPerKwh !== undefined`).

- **Positive regression:** an unpurchased pivot field's NAV is unchanged by its first irrigation order.
- **Negative regression:** a purchased right still contributes `acres × 1,000¢` until
  `expiresYearIndex < yearIndex`.

## IEW-08 — Low — Expired right reports a less specific code at order time

**Evidence (source-verified).** `ensureFieldWater` returns `undefined` when
`right.expiresYearIndex < yearIndex`. `checkIrrigationFeasibility` maps that to `NO_WATER_RIGHT`.
Only `applyIrrigateCompletion` and `fieldDecisionProjection` refine it to `WATER_RIGHT_EXPIRED`.
So the tool the agent actually calls (`irrigate_field`) says "no right" when a right is held-but-expired.

**Fix.** In `checkIrrigationFeasibility`, inspect the held right before returning `NO_WATER_RIGHT` and
emit `WATER_RIGHT_EXPIRED` with `enablingTool: 'buy_water_right'` when the right is expired.

- **Positive regression:** an expired right returns `WATER_RIGHT_EXPIRED` from `irrigate_field` and
  matches `get_field_status.waterService.nextRejectionCode`.
- **Negative regression:** a field with no right at all still returns `NO_WATER_RIGHT`.

## IEW-07 — Low — `pipeBurstIrrigationGate` is a dead exported wrapper

**Evidence (source-verified).** `engine/water-rights.ts#pipeBurstIrrigationGate` occurs once in `src/`
(its own declaration). `lat.md/land-water.md` says it "makes the burst a physical state"; the live gate
is `applyBurstFromField`, called by `checkIrrigationFeasibility` and `applyIrrigateCompletion`.

**Fix.** Either delete `pipeBurstIrrigationGate`, or make the two live callers delegate to it and
correct the `lat.md` sentence to name the single authority actually used.

- **Positive regression:** the burst gate has exactly one implementation and both consumers call it.
- **Negative regression:** nothing changes when a burst is inactive (gate returns `{blocked:false}`).

## IEW-12 — Low — `irrigationWindowAdvice.stageWeights` omits the fallback bands

**Evidence (source-verified).** `irrigationWindowAdvice` builds `stageWeights` from
`IRRIGATION_STAGE_WEIGHTS` entries whose key starts with `${cropId}:`. The `planted|emergence → 0.7`
and `mature|failed → 0.5` fallbacks live in `irrigationStageWeight` and never appear in
`stageWeights`. An agent looking at V6 corn sees only `flowering:1.5, grain_fill:1.25`, and `weight`
1.0; it cannot see that a seedling pass is worth 0.7 from the advice object.

**Fix.** Emit the full stage ladder in `stageWeights` (e.g.
`{ planted: 0.7, emergence: 0.7, ..., mature: 0.5, failed: 0.5 }`) by deriving both from one published
table in `engine/water-rights.ts`.

- **Positive regression:** `irrigationWindowAdvice('corn','planted').stageWeights.planted === 0.7`.
- **Negative regression:** `weight` and `inPeakWindow` are unchanged for a stage already in the table.

## IEW-14 — Low — Observation `waterService.tariffCentsPerUnit` is not the settled tariff

**Evidence (source-verified).** `observe-alerts.ts` sets
`tariffCentsPerUnit: waterSourceCostCents(servedSource, 1)` = `kWh/ML × ¢/kWh` (well: 21.6¢/ML), which
ignores pump efficiency (`÷0.65`), while `applyIrrigateCompletion` bills
`kWh/ML ÷ pumpEfficiency × ¢/kWh` (well: 33.2¢/ML). `get_water_status` correctly publishes both
`costCentsPerMl` and `settledCostCentsPerMl`.

**Fix.** Use the settled basis in `fieldDecisionProjection`: `Math.round(servedSource.energy_kwh_per_ml
/ DEFAULT_PUMP_EFFICIENCY * servedSource.energy_cost_cents_per_kwh * 100)/100`, matching
`get_water_status`'s `settledCostCentsPerMl`.

- **Positive regression:** the observation tariff equals `get_water_status.sources[].settledCostCentsPerMl`.
- **Negative regression:** a right with no source row keeps its current fallback of 0.

## IEW-10 — Low — `reclaimed` drought curve and source are unreachable

**Evidence (source-verified).** `catalog/data/water/water.json` has only `domestic_well` (`well`) and
`river_surface_right` (`surface`). `water-rights.ts#droughtAvailabilityForSource` looks the row up by
`source_type` and falls back to `1 − severity·0.25` when absent, so a hypothetical `reclaimed` right
gets the well cut, not the documented 10%. `selectWaterSource` and `buy_water_right` can only ever see
two sources.

**Fix.** Either add a catalog `reclaimed` row (source, flow, annual limit, energy, reliability) so the
published 10% curve is real, or correct `lat.md/catalog-domains.md` and
`engine/water-rights.ts` comments to state that reclaimed water is not currently in the catalog.

- **Positive regression:** with a catalog reclaimed row, `waterSourceDroughtAvailability` returns
  `1 − 0.1·severity` and `selectWaterSource` can recommend it.
- **Negative regression:** the two existing catalog sources are unchanged.

## WF-01 — Low — `buy_water_right` ignores the `acres` argument after validation

**Evidence (source-verified).** The handler validates `acres` (`>0`, `<= field.acres`) and echoes
`requestedAcres`/`ignoredArgs`, but both the price (`field.acres × 1_000`) and the right
(`acquireWaterRight` uses `field.acres`) ignore it.

**Fix.** Either remove the argument from the schema, or price the right on the requested acres and pass
`acres` into `acquireWaterRight` so the permit is explicitly scoped. Today the honest fix is to drop
`acres` from the provider schema.

- **Positive regression:** the schema no longer advertises `acres`; a call with it fails validation
  instead of being silently ignored.
- **Negative regression:** a purchase still prices on `field.acres`.

## Resolved (do not re-report)

- **WF-02** — `engine/water-rights.ts#fieldSetbackDistancesFromFeatures` produces
  `distanceToWaterM/WellM/HouseM` consumed by `engine/community.ts#waterSetbackGate` and by
  `withFieldSetbacks` (`set_field_setbacks`). Source-verified.
- **IEW-03** — `fieldWaterBudgetView` is a live reader (`tools/registry/observability.ts` →
  `get_field_status.fieldWaterBudget`); `frostGuardActiveOn` is a live reader
  (`water-operations.ts#advanceWaterOpsNight`, `observe-views.ts`). Only
  `engine/yield.ts#waterStressFactor` is advisory. Source-verified.
- **RESOLVED-5/6** — the capacity clamp in `applyIrrigateCompletion` is disclosed via
  `IRRIGATION_CAPACITY_CLAMPED`, and caller tariff/`energyCostCentsPerKwh` overrides are echoed in
  `ignoredArgs`/`WATER_CALLER_INPUT_IGNORED`. Source-verified.

---

# Implementation status

Verified against the current shared working tree (parallel workers active). Regression tests live in
`tests/unit/entity-readiness/water-irrigation-window-and-energy.test.ts`.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| IEW-01 | High | Implemented and verified | `src/farmbench/engine/water-rights.ts#remainingMlForRight` (optional `droughtSeverity`, applies source-graded availability), threaded through `checkIrrigationFeasibility`, `applyIrrigateCompletion`, `fieldWaterBudgetView`, `observe-alerts.ts` (`waterService.remainingMl`), `tools/registry/water.ts` (`rights[].remainingLitres`); `lat.md/land-water.md` | new tests `IEW-01 drought cuts the annual allocation` (75% of 25 ML at severity 1, `WATER_RIGHT_EXCEEDED` at 18.75 ML; unchanged at severity 0); `tests/unit/water-fixes-tariff-observation.test.ts` updated to the drought-cut annual contract |
| IEW-15 | Medium | Implemented and verified | `src/farmbench/tools/registry/water.ts#buy_water_right` (parcel feature gate → `NO_IRRIGATION_SYSTEM`), `tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` (mirrors the gate) | new tests: dryland `buy_water_right` refused with no ledger/cash change; pivot purchase still priced on field acres; `irrigate_field` on a non-irrigation parcel refused |
| IEW-05 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`fieldDecisionProjection` passes `serviceRight.sourceType`/`sourceId` to `wellCapacityMm`) | new test: surface right at severity 1 publishes 0 L/h, well publishes 75% of flow |
| IEW-06 | Medium | Implemented and verified | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (stage weight removed from physical delivery; permit/bill meter `appliedMm`) — already in tree; stage value stays in `irrigationWindowAdvice` and the stage-specific Ky curve | existing `tests/unit/engine/irrigation-winter-frost.test.ts` (`same mm inside vs outside the peak window`); new test confirms stage weights remain distinct |
| IEW-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/water.ts#get_water_status` (declared `inputSchema` with `plannedMm`/`plannedAcres` via `schemaWithExtraArgs`) | new test checks provider schema keys, `validateToolArgs` acceptance/rejection, and `projectedEnergyCostCents` |
| IEW-02 | Medium | Implemented and verified | `src/farmbench/catalog/data/water/water.json` (`energy_kwh_per_ml` 30 / 9 / 10), `src/farmbench/engine/water-rights.ts#DEFAULT_ENERGY_KWH_PER_ML = 30`; `lat.md/land-water.md` published numbers | new test: full 25 ML well season >10% of one-year right price; per-ML tariff ordering preserved; `water-fixes-tariff-observation` updated |
| IEW-09 | Low | Implemented and verified | `src/farmbench/engine/water-rights.ts#defaultRight` (`implicit: true`), `src/farmbench/engine/scoring.ts#waterRightCapitalCents` (skips implicit rights) — already in tree | existing `tests/unit/entity-readiness/water-domestic-well.test.ts` (DW-01) |
| IEW-08 | Low | Implemented and verified | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` returns `WATER_RIGHT_EXPIRED` for a held-but-expired right — already in tree | new test `IEW-08 expired right reports the expiry code at order time` |
| IEW-07 | Low | Implemented and verified | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` and `applyIrrigateCompletion` now delegate to `pipeBurstIrrigationGate` (also called by `hire-contractor.ts`) — single authority | new test proves feasibility reads the same gate; existing `water-rights.test.ts` burst tests pass |
| IEW-12 | Low | Implemented and verified | `src/farmbench/engine/water-rights.ts#IRRIGATION_STAGE_FALLBACK_WEIGHTS`, `irrigationStageWeight`, `irrigationWindowAdvice` (full ladder published); `lat.md/land-water.md` | updated `tests/unit/engine/enh-slice-10.test.ts` to the full-ladder contract; new test `corn planted exposes the 0.7 fallback band` |
| IEW-14 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`waterService.tariffCentsPerUnit` = pump-efficiency + drought-uplift settled cost) | new test: observation tariff equals `get_water_status.sources[].settledCostCentsPerMl` |
| IEW-10 | Low | Implemented and verified | `src/farmbench/catalog/data/water/water.json` (`reclaimed_effluent` row) and `droughtAvailabilityForSource` per-source lookup — already in tree | new test: reclaimed row present, 10% drought cut, `selectWaterSource` can choose it |
| WF-01 | Low | Implemented and verified | `src/farmbench/tools/registry/water.ts#buy_water_right` declared `inputSchema` omits `acres`; handler still refuses a partial `acres` on a direct call, never ignores it | new test: schema has no `acres`, `validateToolArgs` rejects it; `IRR-10` still passes |

## Shared-tree notes / caveats

- Golden/reference artifacts that assert exact irrigation running costs may shift because the catalog
  pumping energy basis moved from 1.8/0.9/1.0 to 30/9/10 kWh/ML (`IEW-02`). They were not regenerated
  here (per instructions); consumers should recompute references.
- Unrelated failures observed in concurrent-worker files while running nearby suites:
  `enh-slice-10.test.ts` pivot-service expectations (5), `enh-slice-10b.test.ts` (4),
  `crop-identity-water-depth.test.ts` (1), `agent-readiness-v6-…` (IRR-01/IRR-07), `final-assets-water.test.ts`
  (5), `v3-water-irrigation-fixes.test.ts` (1). None are in the files touched for this report.
- `lat check` reports 335 pre-existing repo-wide errors; `land-water.md` still has the pre-existing
  broken `FROST_CROP_HARDINESS_C` link (line 59) and an oversized paragraph (line 107) from other work.
  No new lat error came from this report's edits.
