# Stage 4 — Zone settlement

Date 2026-12-29. Evidence class for this stage: **source-verified** (no runtime probe).

## Scope

`settleVariableIrrigation` applies per-zone factors up to the documented cap once and
consumes the right's litres with state-derived energy cost.

## Evidence matrix

| Item | Trace | Evidence |
|---|---|---|
| Public tool / action | `set_variable_irrigation` (writes `field.variableIrrigation`) | `tools/registry/crop-animal-expansion.ts:277` |
| Registration / domain / phase | `field_work` / `M/A/E`; one entry; no availability predicate | static registry introspection |
| Schema | `rates[]` (array ≤ 6) of `{ zoneId, zone_id?, factor }`; `fieldId/field_id`; schema cap 0–3 while handler enforces 0.5–1.5 | `exportToolSchemas()`; `variable-irrigation.ts:136-165` |
| Handler | `setVariableIrrigation(state, fieldId, rates)` | `variable-irrigation.ts:136` |
| Engine mutation | validates ≤ `MAX_VRI_ZONES` (6), unique known zone ids, factor 0.5–1.5; replaces `field.variableIrrigation`; removes stale `vriSettlement` | `variable-irrigation.ts:136-165` |
| Settlement | `settleVariableIrrigation(field, appliedMm)` called once inside `applyIrrigateCompletion` | `variable-irrigation.ts:101-126`; `water-rights.ts:1890` |
| Per-zone maths | `effectiveMm = appliedMm × factor`; field effective = acre-weighted mean × `deliveryFactor` (`stageWeight × uniformityFactor × setback`) | `water-rights.ts:1890-1905` |
| Permit / energy | charged on `appliedMm`, not on VRI adjusted mm: `volumeMl = irrigationVolumeLitres(appliedMm, order.acres)/1e6`, `energyKwh`, `costCents` from persisted `right.energyCostCentsPerKwh` | `water-rights.ts:1911-1935` |
| Scheduler caller | scheduler completion → `applyCropWorkOrderCompletion` → `applyIrrigateCompletion` | `crop-completion.ts:1775` |
| Persisted state | `field.vriSettlement`, `field.zones[].soilWaterMm`, `field.soil.waterMm`, `water.rights[].usedMl`, `water.irrigationEvents` | `water-rights.ts:1955-1995` |
| Prioritised consumer | `settledIrrigationMmForZone` (`crop-zones.ts:1723`) is the only reader of `vriSettlement` and has **zero callers** in `src/` | `rg -w settledIrrigationMmForZone src` → 1 hit (declaration) |
| Observation | `vriSettlement` is persisted; zone row publishes `soilWaterMm` (`observe.ts:6179`) | `observe.ts`, `observe-views.ts` |
| Ledger / NAV | `utilities` debit / `cash` credit at settlement; water-right NAV = acres × 1,000 c | `water-rights.ts:2028`; `scoring.ts:417` |
| Exact symbols | `variable-irrigation.ts#setVariableIrrigation`, `#settleVariableIrrigation`, `#variableIrrigationZoneFactors`, `#withIrrigationSettlement`; `water-rights.ts#applyIrrigateCompletion` | — |

## Trace

1. **Exposed.** `set_variable_irrigation` is a single registry entry with a `rates` array
   schema that admits the documented fields. An agent can discover zone ids through
   `get_zone_detail`.
2. **Reachable.** No prerequisite, `M/A/E`. `setVariableIrrigation` rejects unknown fields,
   unknown zone ids, duplicate ids, or factors outside 0.5–1.5 with `VALIDATION_ERROR`.
3. **Executed.** `settleVariableIrrigation` is called exactly once per whole-field
   `applyIrrigateCompletion` call. It maps every zone in `irrigationZoneIds(field)` (management
   zones first, else realism zones) to `{ zoneId, factor, appliedMm, effectiveMm, acres }`.
   Zones with no factor read as 1.
4. **Effective — but**: the per-zone `effectiveMm` is stored in `field.vriSettlement` and
   `field.zones[].soilWaterMm`, but the crop model reads `field.zoneSoils[zone.id].waterMm`
   (`agronomy.ts:2210`) and only for pH; zone water quality is `waterloggingStressFactor(zoneWfps)`
   (field level). `settledIrrigationMmForZone` has no caller. So a 0.5/1.5 split changes the
   field-mean `soil.waterMm` (via the weighted mean) but not the zone's yield/water quality
   (SEAM-06).
   **Defect (SEAM-04):** in the default (zoned) opening scenario, `applyIrrigateCompletion`
   is never called at all, so `settleVariableIrrigation` has no route from the public tools.
5. **Permit accounted once.** `appliedMm` is charged to the right once and an `IRR-ORDER`
   event is appended with the volume, kWh and cost; `settleVariableIrrigation` does not
   consume the right itself. No replay guard exists (SEAM-09).
6. **State-derived energy.** The tariff is the persisted `right.energyCostCentsPerKwh`
   (written by `buy_water_right` from the catalog) with a legacy source-type fallback, and the
   pump efficiency / kWh per ML come from the well. Caller tariff keys are rejected as
   unsupported (`WATER_OUTLET_OVERRIDE_KEYS`). `droughtSeverityForState(state)` feeds
   `wellCapacityMm` for the daily clamp.
7. **Observable.** Settlement notices (`IRRIGATION_CAPACITY_CLAMPED`,
   `IRRIGATION_OVERAPPLICATION`, `PIVOT_UNIFORMITY`, `WATER_CALLER_INPUT_IGNORED`) are emitted
   and stored in `state.notices`; most lack an `enablingTool` (SEAM-16).
8. **Settled and durable.** `usedMl` and event log persist; `assertWater` checks
   `usedMl <= annualLimitMl`, well capacity > 0 and unique event ids. The zone store has no
   field-capacity invariant (SEAM-04).
9. **Repeatable and economical.** A second pass is bounded by the remaining annual allocation.
   Economically, the settlement is dominated by the right purchase rather than energy
   (cross-ref IEW-02) and is bypassed altogether on zoned fields (SEAM-04).

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Fail on the default zoned field (SEAM-04); pass on the unzoned path |
| Effective | Fail — per-zone effective mm has no consumer (SEAM-06) |
| Observable | Pass (persisted, partially actionable) |
| Settled & durable | Partial |
| Repeatable & economical | Partial |

**Stage verdict: not executed in the default scenario; partially functional on unzoned
fields** (SEAM-04, SEAM-06, SEAM-02, SEAM-09).

