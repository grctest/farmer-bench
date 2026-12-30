# Stage 2 — Feasibility gates

Date 2026-12-29. Evidence class for this stage: **source-verified** (no runtime probe).

## Scope

`checkIrrigationFeasibility` rejects no-right, winter burst, saturated soil and
bare-below-wilting before any soil or ledger write, using the state-derived clock.

## Evidence matrix

| Item | Trace | Evidence |
|---|---|---|
| Public tools | `irrigate_field`; `schedule_irrigation`; `schedule_fertigation` all call the one gate | `tools/registry/field-work.ts:448`; `crop-animal-expansion.ts:318`, `:373` |
| Registration | one entry each; `available`/`prerequisite` unset; phase `M/A/E` | static registry introspection |
| Schema | `irrigate_field` accepts `fieldId/field_id`, `mm/depthMm/depth_mm`, `acres`, `zones/zoneId`, `uniformityPct`, `growthStage` | `exportToolSchemas()` + `TOOL_ARG_ALIASES` (`registry.ts:535`) |
| Shared gate | `assertIrrigationOrderGates` (failed well/pump asset gate → `checkIrrigationFeasibility` → setback/breach) | `tools/registry/field-work-irrigation-gates.ts:26-137` |
| Gate authority | `checkIrrigationFeasibility` | `engine/water-rights.ts:718-861` |
| Gate order | burst → `ensureFieldWater` (no/expired right) → `SOIL_SATURATED` → `BELOW_WILTING_POINT` → `WATER_RIGHT_ACREAGE_EXCEEDED` → `WATER_RIGHT_EXCEEDED` → `WELL_CAPACITY_EXCEEDED` | `water-rights.ts:732-860` |
| State-derived clock | gate receives `state.clock.yearIndex` / `state.clock.day` and `droughtSeverityForState(state)` from `assertIrrigationOrderGates`; settlement uses `completedClock` | `field-work-irrigation-gates.ts:64-77`, `water-rights.ts:393` |
| Rejection writes | none: on `!feasibility.ok` the gate returns the original `state`; feasibility only constructs (does not commit) `ensureFieldWater` output | `field-work-irrigation-gates.ts:70-73`; `water-rights.ts:740-748` |
| Commit-on-pass | `assertIrrigationOrderGates` returns `{ ...created, state: { ...escalatedState, water: feasibility.water } }` | `field-work-irrigation-gates.ts:128-136` (SEAM-01) |
| Settlement re-check | `applyIrrigateCompletion` re-reads burst + `ensureFieldWater`; clamps `appliedMm = min(mm, remainingRightMm, remainingCapacityMm)`; does **not** re-run soil gates or acreage | `water-rights.ts:1726-1860` |
| Scheduler caller | `applyCropWorkOrderCompletion` → `applyIrrigateCompletion` | `engine/crop-completion.ts:1775` |
| Observation | `waterService.nextRejectionCode` (1 mm probe of the same gate) + `WATER_REJECTION_SENTENCES` + `waterRejectionEnablingTool` | `observe-alerts.ts:4258-4335`, `:3741-3775` |
| Ledger | none at order time; settlement posts `utilities` debit / `cash` credit | `water-rights.ts:2028-2048` |
| Exact symbols | `water-rights.ts#checkIrrigationFeasibility`, `#ensureFieldWater`, `#applyBurstFromField`, `#wellCapacityMm`, `#remainingMlForRight`, `#applyIrrigateCompletion`; `field-work-irrigation-gates.ts#assertIrrigationOrderGates` | — |

## Trace

1. **Exposed.** All three irrigation entry points are reachable with fields and a depth. There
   is no second, shadow registration for the gate.
2. **Reachable.** `irrigate_field` has no domain prerequisite. A field without a right is
   admitted only if its catalog parcel features include `irrigation_pivot` or `home_yard`
   (`parcelSupportsIrrigation`, `water-rights.ts:185`); the standard opening lease qualifies.
3. **Executed (gate).** `checkIrrigationFeasibility` is pure over `(state.water, field, mm,
   acres, yearIndex, day, parcelFeatures, droughtSeverity)` and throws a `RangeError` on
   non-positive depth or off-field acres. Every named rejection returns `{ ok: false, code,
   data }` before any state is produced:
   - `PIPE_BURST_ACTIVE` from `applyBurstFromField` when `burstUntilDay` is still in the future
     (`water-rights.ts:1186-1206`);
   - `NO_WATER_RIGHT` when `ensureFieldWater` returns `undefined` (no right and parcel does not
     support irrigation, or the right is expired — see SEAM-15);
   - `SOIL_SATURATED` when `soil.waterMm >= fieldCapacityMm`;
   - `BELOW_WILTING_POINT` when `soil.waterMm < wiltingPointMm` and `cropStand === undefined`;
   - `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`.
   The rejecting branch of `assertIrrigationOrderGates` returns the original state, so a
   rejected order posts no soil or ledger write.
4. **State-derived clock.** The gate passes `state.clock.yearIndex`/`day` and
   `droughtSeverityForState(state)` (never a caller value). The 1 mm observation probe reads the
   same clock.
5. **Executed (settlement).** On completion, `applyIrrigateCompletion` re-checks the burst
   stamp and the permit existence/expiry, then clamps the requested depth to the remaining
   allocation and the well's drought-cut daily capacity. `SOIL_SATURATED`,
   `BELOW_WILTING_POINT` and `WATER_RIGHT_ACREAGE_EXCEEDED` are **not** re-checked (SEAM-12,
   SEAM-02).
6. **Effective.** The gate's numbers feed both the answer and the settlement, but see
   SEAM-04: a zoned field never reaches `applyIrrigateCompletion`, so the enforcement is only
   at order admission.
7. **Observable.** `waterService.nextRejectionCode` plus `WATER_REJECTION_SENTENCES` turns each
   refusal into an agent-readable sentence with an enabling tool (`repair_burst_pipe`,
   `buy_water_right`, `irrigate_field`, `manage_water_ops`). Throwing inputs (mm ≤ 0) produce
   the dispatcher's `HARNESS_ERROR`, not a structured rejection; the tail of that path is not
   laid out for the agent as a usable code.
8. **Settled and durable.** No ledger write at gate time. The one state write the gate does
   make on success is the normalized `water` (SEAM-01). `remainingMlForRight` has no drought
   cut (cross-ref IEW-01).
9. **Repeatable and economical.** With no purchased right the lazy default well is derived
   from the 25 ML annual limit: `25e6 / (365 × 1440) ≈ 47.56 LPM`, or ≈0.42 mm/day on 40 acres,
   so a 10 mm pass fails `WELL_CAPACITY_EXCEEDED` until the agent buys a right or splits the
   pass. That is a documented design choice, not a defect.

## Gate verdict

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Partial — settlement does not repeat the soil gates and the zoned path skips settlement |
| Effective | Partial — admission gate works; completion path is bypassed on zoned fields |
| Observable | Pass |
| Settled & durable | Partial — gate commits normalized water (SEAM-01) |
| Repeatable & economical | Pass (by design, default well capacity is small) |

**Stage verdict: partially functional** (SEAM-01, SEAM-12, SEAM-15, SEAM-04).

