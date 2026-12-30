# 09 — Interaction with the enterprise it serves

## Scope

`irrigate_run` changes the field water balance that the crop-yield path consumes; the run is gated by field capacity and wilting point rather than free; `hire_contractor` is a genuine fallback when the pivot is out of service; no yield benefit from an order that never ran.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Water balance write | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`: `field.soil.waterMm` capped at `fieldCapacityMm`, `water.irrigationEvents[]`, `water.rights[].usedMl`, electricity cost posted | source-verified |
| Crop-yield consumption | `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` → `etWaterQualityCounterfactual` → `src/farmbench/engine/yield.ts#etDeficitYieldFactor` over `WATER_STRESS_KY`; `irrigated` derived from persisted `irrigationEvents` for the field/year; `waterQuality` multiplies crop quality/yield | source-verified |
| Advisory legacy helper | `src/farmbench/engine/yield.ts#waterStressFactor` — documented advisory only, no production caller (see F-05) | source-verified |
| Field capacity gate | `checkIrrigationFeasibility`: `soil.waterMm >= fieldCapacityMm` → `SOIL_SATURATED` (non-destructive) | source-verified |
| Wilting point gate | `checkIrrigationFeasibility`: `soil.waterMm < wiltingPointMm && cropStand === undefined` → `BELOW_WILTING_POINT` | source-verified |
| Permit/well gates | `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`; `ensureFieldWater` lazily creates a right/well only when the parcel has `irrigation_pivot` or `home_yard` (`parcelSupportsIrrigation`) | source-verified |
| No free yield | Effect applied only at completion (`applyCropWorkOrderCompletion` → `applyIrrigateCompletion`); a rejected or cancelled order never writes water; a burst/blocked completion returns state unchanged with a notice | source-verified |
| Dryland | a field on a parcel without the `irrigation_pivot`/`home_yard` feature and with no purchased right → `NO_WATER_RIGHT`, `enablingTool: 'buy_water_right'` | source-verified |
| Contractor fallback | `src/farmbench/engine/contractor-capacity.ts#ContractorService` has **no** irrigation service; `hire_contractor` rejects any service not in `CONTRACTOR_SERVICE_IDS` (F-01) | source-verified |
| Withdrawal/limit | `water.rights[].annualLimitMl` and `wellCapacityMm` bound total annual and daily depth; `WATER_RIGHT_EXCEEDED` and `WELL_CAPACITY_EXCEEDED` include `suggestedMm` and remedies | source-verified |
| Observation | `FieldWaterServiceObservation` posts `waterBudget` (soil water, field capacity, ET), `nextRejectionCode`, sentences; `get_field_status`; `waterStressKyDiagnostics` | source-verified |
| Invariants | field water, `irrigationEvents` and `rights` validated by `invariants-foundation.ts` | source-verified |

## Gate results

| Gate | Result |
|---|---|
| Exposed | Pass — `irrigate_field`, `get_field_status`, `get_observation` |
| Reachable | Pass — a water right/well is created for pivot-feature parcels; purchased rights survive without features |
| Executed | Pass — completion writes water, permit use and energy cost once |
| Effective | Pass — water enters `field.soil.waterMm` consumed by the ET-deficit yield path; caps and permit gates bound it |
| Observable / recoverable | Pass — all refusal codes carry data and enabling tools; `nextRejectionCode` pre-computes the first refusal |
| Settled / durable | Pass — soil water, events and rights persist and reset allocation per crop year |
| Repeatable | Pass — multiple passes per season within permit/well limits |
| Fallback | **Fail** — no contractor irrigation path exists (F-01) |

## Findings in this stage

- **F-01 (Medium)** — `hire_contractor` has no irrigation service; no fallback when the pivot is out of service. See [findings-and-fixes.md](findings-and-fixes.md).
- **F-05 (Low)** — the prompt names `waterStressFactor` (advisory, unwired); the live path is `etDeficitYieldFactor` via `etWaterQualityFactor`. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage outcome

**Partially functional** — the water-to-yield loop is real and gated; the advertised contractor fallback is missing.

**Evidence class:** source-verified. **Runtime:** not probed.
