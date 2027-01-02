# Findings and fixes

Re-derived from the current tree on 2026-12-29. Every finding is `source-verified`; none is
`runtime-probed`. Prior IDs (`SF-01`..`SF-03`, `SEAM-01`..`SEAM-03`, `WF-01`, `IEW-05/07/08/09`)
are preserved for traceability. Resolved in current source and **not** re-reported:
`SF-02` (`fieldSetbackDistancesFromFeatures` → `waterSetbackGate`), `SF-03` (budget view is a
live `get_field_status` reader), `SF-01` **partly** (typed feasibility codes are live; the
promised replant helper is still unwired — see SEAM-07).

## Summary

| ID | Severity | Status | Title |
|---|---|---|---|
| SEAM-04 | Critical | open | Zoned `irrigate_run` bypasses water-right settlement |
| SEAM-05 | High | open | `inspect_pivot` sets `pivotUniformityPct` for free, bypassing priced service |
| SEAM-01 | Medium | open | Feasibility commits normalized water state (lazy default right, NAV, year reset) |
| SEAM-06 | Medium | open | Per-zone VRI effective mm has no engine consumer |
| SEAM-12 | Medium | open | Settlement does not re-check saturated / below-wilting gates |
| SEAM-07 | Low | open | `applyReplantFieldCompletion` / `replantFieldWorkOrderAlias` have no live caller |
| SEAM-02 | Low | open | Settlement does not re-check the right's permitted acres |
| SEAM-03 | Low | open | Pivot has no NAV of its own (water-right NAV only) |
| SEAM-09 | Low | open | `applyIrrigateCompletion` has no replay guard |
| SEAM-10 | Low | open | Observation projects surface-right flow with the well drought cut |
| SEAM-11 | Low | open | `servicePivot` returns `ALREADY_CONTAINED` on a uniform pivot |
| SEAM-13 | Low | open | `buy_water_right` validates then ignores `acres` (WF-01) |
| SEAM-15 | Low | open | Expired right is reported as `NO_WATER_RIGHT` at order time |
| SEAM-16 | Low | open | Settlement notices for burst/clamp/over-application lack `enablingTool` |
| SEAM-08 | Low | open | `pipeBurstIrrigationGate` is a dead exported wrapper (IEW-07) |

---

## SEAM-04 — Critical — Zoned `irrigate_run` bypasses the water-right seam

**Evidence (source-verified).** `src/farmbench/engine/scheduler/index.ts` computes
`deGated`/`deZoned` from `isZoneDEOp(order.operation)` (which includes `'irrigate_run'`,
`src/farmbench/engine/crop-zone-commit.ts#ZONE_DE_OPS`) and the field's `zones`. On a zoned
field it calls `applyZoneDECommit` per zone and skips `applyCropWorkOrderCompletion`, so
`applyIrrigateCompletion` is never reached. `applyZoneDECommit`'s `case 'irrigate_run'`
(`crop-zone-commit.ts:1948`) only does:

```
waterMm: (prior.waterMm ?? 0) + mm,
saturation: Math.min(1, (prior.saturation ?? 0) + mm / 100)
```

It never touches `water.rights[].usedMl`, `water.irrigationEvents`, `wellCapacityMm`,
`irrigationEnergyCostCents`, `irrigationStageWeight`, `pivotUniformityFactor`,
`fieldWaterSetbackCheck`, `settleVariableIrrigation`, or the ledger; it also has no field-capacity
clamp. The standard opening scenario's only field is zoned (`scenario.ts#buildStartingState`
attaches `openingZones`), so this is the default route, not an edge case.

**Fix.** Stop excluding `irrigate_run` from whole-order settlement. In
`scheduler/index.ts`, keep `isZoneDEOp` for soil/agronomy effects but always call
`applyCropWorkOrderCompletion` for `effectData.kind === 'irrigate_field'`, and have
`applyZoneDECommit`'s `irrigate_run` branch consume the single `appliedMm`/`effectiveMm` already
settled by `applyIrrigateCompletion` (or replace both with a shared
`settleIrrigationPass` used once per order). Add a zone-soil bound to
`src/farmbench/engine/state/invariants.ts#assertSoils` (`waterMm <= fieldCapacityMm`).

- **Positive regression (source-verified expected):** on the standard zoned `F-001`, an
  `irrigate_field { mm: 10 }` order consumes ≈1.6187 ML from `water.rights`, writes exactly one
  `IRR-<orderId>` event, posts one `utilities` debit equal to `irrigationEnergyCostCents`, and
  clamps every `zoneSoils[].waterMm` to `fieldCapacityMm`.
- **Negative regression:** a dryland parcel with no right and no pivot feature is still rejected
  at order time and reaches no zone soil write; a second identical order cannot exceed the
  remaining annual allocation.

## SEAM-05 — High — `inspect_pivot` writes a caller-chosen uniformity for free

**Evidence (source-verified).** `src/farmbench/tools/registry/field-work.ts` (tool
`inspect_pivot`, entry at line 483) records any supplied `uniformityPct` as the persisted
`field.pivotUniformityPct` (lines ~558–573) without a cost, a machine/operator requirement, or
the `service` flag. `servicePivot` charges `PIVOT_SERVICE_COST_CENTS` = 6,000 c and adds
`PIVOT_SERVICE_GAIN` = 8. An agent can call
`inspect_pivot { fieldId, uniformityPct: 100 }` and pay nothing to move
`pivotUniformityFactor` from 0.5 to 1.0. No `hasIrrigationSystem` prerequisite exists on
`inspect_pivot` either.

**Fix.** Remove the state write from the non-service branch of `inspect_pivot`; make a metered
reading advisory (echo it back) and route any persistence through
`water-operations.ts#servicePivot` (which owns the system check and the fee). Alternatively add
`clamp(uniformityPct, current, 100)` plus the fee/`service` gate.

- **Positive regression:** `inspect_pivot { fieldId, uniformityPct: 100 }` returns the reading
  without changing `field.pivotUniformityPct`; only `{ service: true }` (or
  `manage_water_ops { action: 'pivot' }`) charges 6,000 c and applies `PIVOT_SERVICE_GAIN`.
- **Negative regression:** a field with no irrigation system refuses the paid service with
  `NO_IRRIGATION_SYSTEM` and posts no ledger entry.

## SEAM-01 — Medium — Feasibility commits normalized water state

**Evidence (source-verified).** `engine/water-rights.ts#checkIrrigationFeasibility` calls
`ensureFieldWater`, which lazily constructs `defaultRight`/`defaultWell` and resets
`usedMl` for a new crop year. `tools/registry/field-work-irrigation-gates.ts` then returns
`{ ...created, state: { ...escalatedState, water: feasibility.water } }`. So a *successful
order* persists an unpurchased right (which `scoring.ts#waterRightCapitalCents` values at
`right.acres × 1,000 c`), its derived well, and a year reset — even though no purchase or
completion happened. `lat.md/land-water.md` advertises the default well as intentional, but the
unpurchased right adding NAV is not.

**Fix.** Keep `ensureFieldWater` read-only in the gate: tag lazily created rights
(e.g. `provisional: true` in `defaultRight`) and skip them in `waterRightCapitalCents`, or
commit the normalized water only at settlement. Remove the `water: feasibility.water`
replacement from `assertIrrigationOrderGates` and return the gate's verdict separately.

- **Positive regression:** the first `irrigate_field` order on a home-yard field leaves NAV
  unchanged until a paid right exists or a pass settles.
- **Negative regression:** a purchased right (`energyCostCentsPerKwh` present) still contributes
  `acres × 1,000 c` until `expiresYearIndex < yearIndex`.

## SEAM-06 — Medium — Per-zone VRI effective mm has no engine consumer

**Evidence (source-verified).** `applyIrrigateCompletion` calls `settleVariableIrrigation`
once (once per completion) and writes `field.vriSettlement` plus `field.zones[].soilWaterMm`.
But `settledIrrigationMmForZone` (`engine/crop-zones.ts:1723`) is the only reader of
`vriSettlement` and has **zero callers** in `src/`. Zone agronomy reads
`field.zoneSoils[zone.id].waterMm` (`engine/agronomy.ts:2210`) and only uses it for
`phQualityFactor`, while zone water quality is `waterloggingStressFactor(zoneWfps)` from a
field-level value. So a zone factor of 0.5 vs 1.5 changes the field-mean soil water but never a
zone's crop water/yield.

**Fix.** Make the zone model consume the settled mm: either write each
`VriZoneSettlement.effectiveMm` into `field.zoneSoils[zoneId].waterMm` (clamped) or wire
`settledIrrigationMmForZone` into `qualityForZone`'s water channel; and delete the orphan if
the zone store is the chosen authority.

- **Positive regression:** a two-zone field with factors 0.5/1.5 produces different
  `zoneSoils[].waterMm` and different zone `waterQuality`/`etDeficitFactor`, while the
  pumped volume stays `appliedMm`.
- **Negative regression:** after clearing the VRI record, zone water and yield equal the
  unzoned whole-field result.

## SEAM-12 — Medium — Settlement does not re-check saturated / below-wilting gates

**Evidence (source-verified).** `checkIrrigationFeasibility` rejects `SOIL_SATURATED` and
`BELOW_WILTING_POINT`, but `applyIrrigateCompletion` only re-reads the burst gate and
`ensureFieldWater`, clamping depth to the permit/well. Soil water that crossed field capacity
between order admission and completion is handled by clamping `retainedMm` to 0 and emitting
`IRRIGATION_OVERAPPLICATION`, but the full `appliedMm` is still charged to the right and
electricity. There is no `SOIL_SATURATED` re-check at the write.

**Fix.** In `applyIrrigateCompletion`, re-run the soil gates against the completion state before
debit; on saturation, fail the order (`failIrrigationOrder`) and emit the shared
`SOIL_SATURATED` notice/`enablingTool` rather than charging for water that cannot be retained.

- **Positive regression:** a 10 mm order admitted before rain, completed on a saturated field,
  returns `SOIL_SATURATED`, leaves `usedMl` unchanged, and posts no ledger entry.
- **Negative regression:** a field at 50 % field capacity still settles exactly as today.

## SEAM-07 — Low — SF-01 failed-pass recovery helper is unwired

**Evidence (source-verified).** `engine/water-operations.ts#applyReplantFieldCompletion`
(line 890) is called only by `replantFieldWorkOrderAlias` (line 907), whose only caller in the
whole tree is `tests/unit/wire-canonical-helpers.test.ts`. There is no public tool that calls
it. The `replant_field` action is otherwise reachable through `respond_to_incident` /
`applyPlaybookAssetEffect` (`engine/emergency-response.ts:220`), which does not go through the
new helper.

**Fix.** Either delete the two helpers, or expose the failed-pass recovery through a public
action (e.g. `respond_to_incident` action `replant_field` delegating to
`applyReplantFieldCompletion`), and add a `lat.md` sentence naming the actual caller.

- **Positive regression:** a public call that replants a `failed` stand produces the
  `replant_squeeze` asset effect once.
- **Negative regression:** calling it on a non-failed field is a no-op with no ledger post.

## SEAM-02 — Low — Settlement does not re-check the right's permitted acres

**Evidence (source-verified).** Order-time `checkIrrigationFeasibility` enforces
`input.acres > right.acres → WATER_RIGHT_ACREAGE_EXCEEDED`; `applyIrrigateCompletion` re-derives
`remainingRightMm` and `remainingCapacityMm` from `order.acres` with no acreage comparison.
Today every writer sets `right.acres = field.acres` (`defaultRight`, `acquireWaterRight`) and
`order.acres <= field.acres`, so no current writer can reach `right.acres < order.acres` — this
is a defence-in-depth gap and a legacy-state hazard, not a live exploit.

**Fix.** Add the same `order.acres > right.acres` gate at the top of
`applyIrrigateCompletion` and mirror it in `assertWater` (`right.acres <= field.acres`).

- **Positive regression:** a legacy state with `right.acres = 20` and `field.acres = 40` refuses
  a 40-acre completion with `WATER_RIGHT_ACREAGE_EXCEEDED` and no write.
- **Negative regression:** a full-field right still settles unchanged.

## SEAM-03 — Low — Pivot has no NAV of its own

**Evidence (source-verified).** `scoring.ts#waterRightCapitalCents` (line 417) values
`water.rights[]` at `acres × 1,000 c`; there is no pivot asset or pivot term anywhere in
`scoreFarmRun` (`rg pivot src/farmbench/engine/scoring.ts` returns nothing). So the pivot whose
service costs 6,000 c never contributes to NAV, while the right does.

**Fix.** Either add a bounded `pivotCapitalCents` bucket (derived from `pivotUniformityPct` and
field acres, omitted when `pivotUniformityPct === undefined`) or correct
`lat.md/land-water.md` to state that the pivot is a field fixture with no separate book value.

- **Positive regression:** a field with `pivotUniformityPct` present carries a documented,
  once-counted pivot basis in `scoreFarmRun`.
- **Negative regression:** NAV is unchanged by `servicePivot` (service cost posts to `repairs`,
  not to capital).

## SEAM-09 — Low — `applyIrrigateCompletion` has no replay guard

**Evidence (source-verified).** A second call with the same completed order appends a second
`IRR-<orderId>` event (duplicate id) and posts a second electricity entry before
`assertStateInvariants` rejects the result. The dispatcher discards the state, so money is not
double-credited, but the rejection code surfaces as `VALIDATION_ERROR/INVARIANT_VIOLATION`
rather than an idempotent no-op.

**Fix.** Early-return `state` when `water.irrigationEvents` already contains `IRR-${order.id}`.

- **Positive regression:** replaying the same completion is a no-op.
- **Negative regression:** a distinct order id still settles once.

## SEAM-10 — Low — Observation projects surface-right flow with the well drought cut

**Evidence (source-verified).** `engine/observe-alerts.ts:4247` calls
`wellCapacityMm(serviceWell, field.acres, droughtSeverity)` without the 4th `sourceType`
argument, so a `surface` right's projected `flowPerHour` uses the 25 % well cut instead of the
catalog surface cutoff. Feasibility and settlement pass `right.sourceType`.

**Fix.** Pass `kind` as the fourth argument (same tracking as IEW-05).

- **Positive regression:** `waterService.flowPerHour` for a surface right at severity 0.4 equals
  the flow implied by `checkIrrigationFeasibility`'s `capacityMm`.
- **Negative regression:** well rights are unchanged.

## SEAM-11 — Low — `servicePivot` returns `ALREADY_CONTAINED` for a uniform pivot

**Evidence (source-verified).** `water-operations.ts` returns code `ALREADY_CONTAINED` when
`pivotUniformityPct >= 100`; that code reads as a containment/frost state, not "pivot already
maintained".

**Fix.** Introduce a registered code such as `PIVOT_ALREADY_UNIFORM` (and add it to
`tools/tool-codes.ts`).

- **Positive regression:** a 100 % pivot returns the new code and posts nothing.
- **Negative regression:** a 92 % pivot still charges 6,000 c.

## SEAM-13 — Low — `buy_water_right` validates then ignores `acres` (WF-01)

**Evidence (source-verified).** `tools/registry/water.ts` validates `acres`, echoes it in
`ignoredArgs`, but prices and acquires on `field.acres`. Out of the core seam but the same
water-right surface.

**Fix.** Remove `acres` from the provider schema, or price and acquire on the requested acres.

- **Positive regression:** the schema no longer advertises `acres`.
- **Negative regression:** a purchase still prices on `field.acres`.

## SEAM-15 — Low — Expired right reported as `NO_WATER_RIGHT` at order time

**Evidence (source-verified).** `ensureFieldWater` returns `undefined` for an expired right, and
`checkIrrigationFeasibility` maps that to `NO_WATER_RIGHT`; only `applyIrrigateCompletion` and
`fieldDecisionProjection` refine to `WATER_RIGHT_EXPIRED`.

**Fix.** In `checkIrrigationFeasibility`, inspect the held right before returning and emit
`WATER_RIGHT_EXPIRED` with `enablingTool: 'buy_water_right'`.

- **Positive regression:** an expired right returns `WATER_RIGHT_EXPIRED` from `irrigate_field`
  and matches `get_field_status.fieldWaterBudget`.
- **Negative regression:** a rightless dryland field still returns `NO_WATER_RIGHT`.

## SEAM-16 — Low — Settlement notices for burst/clamp/over-application lack `enablingTool`

**Evidence (source-verified).** `applyIrrigateCompletion` attaches `enablingTool` only to the
`NO_WATER_RIGHT` / `WATER_RIGHT_EXPIRED` notices. The burst, capacity-clamp, over-application
and `PIVOT_UNIFORMITY` notices carry none, and `observe-alerts.ts#NOTICE_TOOL_BY_CODE` has no
entry for those codes, so `noticeEnablingTool` leaves them non-actionable. The message text
names the tool, and `field.waterService.enablingTool` does map the rejection code, so the state
is discoverable.

**Fix.** Set `enablingTool` on each notice (`repair_burst_pipe`, `irrigate_field`,
`manage_water_ops action:pivot`) or add the codes to `NOTICE_TOOL_BY_CODE`.

- **Positive regression:** the `PIPE_BURST_ACTIVE` notice surfaces with
  `enablingTool: 'repair_burst_pipe'` in `get_observation.notices`.
- **Negative regression:** a successful pass emits no rejection notice.

## SEAM-08 — Low — `pipeBurstIrrigationGate` is a dead exported wrapper

**Evidence (source-verified).** It occurs once in `src/` (its declaration); the live gate is
`applyBurstFromField`, called by `checkIrrigationFeasibility` and `applyIrrigateCompletion`.

**Fix.** Delete `pipeBurstIrrigationGate` or make both callers delegate to it.

- **Positive regression:** one implementation, two consumers.
- **Negative regression:** an inactive burst returns `{ blocked: false }`.

---

## Cross references (not re-derived as new findings here)

- `IEW-01` (annual allocation is not drought-cut) is still visible in
  `remainingMlForRight`, which both `checkIrrigationFeasibility` and `fieldWaterBudgetView` use.
- `IEW-02` (energy is economically negligible) is consistent with the source arithmetic used in
  the README.


---

## Implementation status (2026-01-02)

All sixteen findings are **Implemented and verified**. Several seams had already been repaired
in the shared working tree by concurrent workers when this pass started (SEAM-01, SEAM-04
scheduler half, SEAM-05, SEAM-07, SEAM-08, SEAM-10, SEAM-13, SEAM-15); this pass re-verified
them and implemented the remaining gaps (SEAM-02, SEAM-03, SEAM-06, SEAM-09, SEAM-11, SEAM-12,
SEAM-16, plus the SEAM-04 zone-soil invariant). No item is Blocked.

| ID | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| SEAM-04 | Critical | Implemented and verified | `engine/crop-zone-commit.ts` (`ZONE_DE_OPS` excludes `irrigate_run`; defensive no-op branch), `engine/water-rights.ts` (`applyIrrigateCompletion` writes clamped `zoneSoils[].waterMm`), `engine/state/invariants.ts` (`assertSoils` zone-soil field-capacity bound) | `tests/unit/entity-readiness/water-pivot-irrigation-field-seam.test.ts` ("irrigate_run is not a zone DE op", "a zoned pass consumes the right, posts one event and one ledger entry", "a zoned field without a right is refused by the gate"); `tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts` IRR-07 updated to the per-zone water contract |
| SEAM-05 | High | Implemented and verified | `tools/registry/field-work.ts` (`inspect_pivot` advisory only; `service: true` delegates to `servicePivot`) | `water-pivot-irrigation-field-seam.test.ts` SEAM-05 tests (caller `uniformityPct` echoed in `ignoredArgs`; `service: true` charges 6,000 c and gains 8) |
| SEAM-01 | Medium | Implemented and verified | `engine/scoring.ts` (`waterRightCapitalCents` skips `implicit: true`), `engine/water-rights.ts` (`defaultRight` stamped `implicit: true`) | `water-pivot-irrigation-field-seam.test.ts` "an implicit right contributes nothing to the water-right residual" |
| SEAM-06 | Medium | Implemented and verified | `engine/agronomy-field-weather.ts` (`advanceZoneSoilWaterWithFlux`), `engine/agronomy.ts` (`zoneEtActualByField` feeds `qualityForZone`'s water channel), `engine/crop-zones.ts` (orphan `settledIrrigationMmForZone` deleted), `scripts/unused-exports-baseline.json` | `water-pivot-irrigation-field-seam.test.ts` SEAM-06 ("a wet zone retains a higher water channel than a dry zone"), IRR-07 |
| SEAM-12 | Medium | Implemented and verified | `engine/water-rights.ts` (`applyIrrigateCompletion` re-checks `SOIL_SATURATED`/`BELOW_WILTING_POINT` before debiting, fails the order and emits a coded notice) | `water-pivot-irrigation-field-seam.test.ts` SEAM-12 ("a pass completed on a saturated field fails without charging") |
| SEAM-07 | Low | Implemented and verified | `tools/registry/water-operations.ts` (`manage_water_ops` action `replant` → `replantFieldWorkOrderAlias`), `engine/water-operations.ts` | `water-pivot-irrigation-field-seam.test.ts` SEAM-07 ("manage_water_ops action:replant replants a failed stand once") |
| SEAM-02 | Low | Implemented and verified | `engine/water-rights.ts` (`applyIrrigateCompletion` acreage re-check with `WATER_RIGHT_ACREAGE_EXCEEDED` notice), `engine/state/invariants-sensing-marketing-water.ts` (`assertWater` `right.acres <= field.acres`) | `water-pivot-irrigation-field-seam.test.ts` SEAM-02 tests (narrower legacy right refused; invariant rejects a wider right) |
| SEAM-03 | Low | Implemented and verified | `lat.md/land-water.md` (pivot is a field fixture with no separate book value) | `water-pivot-irrigation-field-seam.test.ts` SEAM-03 ("servicing a pivot leaves the water-right NAV bucket unchanged") |
| SEAM-09 | Low | Implemented and verified | `engine/water-rights.ts` (replay guard on `IRR-<orderId>`) | `water-pivot-irrigation-field-seam.test.ts` SEAM-09 ("replaying the same order does not append a second event or debit") |
| SEAM-10 | Low | Implemented and verified | `engine/observe-alerts.ts` (`wellCapacityMm` receives the right's `sourceType`/`sourceId`) | `water-pivot-irrigation-field-seam.test.ts` SEAM-10 (observation `flowPerHour` matches the feasibility capacity) |
| SEAM-11 | Low | Implemented and verified | `engine/water-operations.ts` (`servicePivot` returns `PIVOT_ALREADY_UNIFORM`, still 6,000 c at 8 points below the band), `tools/tool-codes.ts` | `water-pivot-irrigation-field-seam.test.ts` SEAM-11 tests |
| SEAM-13 | Low | Implemented and verified | `tools/registry/water.ts` (schema omits `acres`; a direct call refuses a mismatched `acres`) | `water-pivot-irrigation-field-seam.test.ts` SEAM-13 ("the provider schema omits acres") |
| SEAM-15 | Low | Implemented and verified | `engine/water-rights.ts` (`checkIrrigationFeasibility` emits `WATER_RIGHT_EXPIRED` with `enablingTool: buy_water_right`) | `water-pivot-irrigation-field-seam.test.ts` SEAM-15 |
| SEAM-16 | Low | Implemented and verified | `engine/water-rights.ts` (`enablingTool` on burst, capacity-clamp, PIVOT_UNIFORMITY, over-application, delivery-reduced, caller-input notices), `engine/observe-alerts.ts` (`NOTICE_TOOL_BY_CODE` entries for the water codes) | `water-pivot-irrigation-field-seam.test.ts` SEAM-16 ("the burst notice resolves repair_burst_pipe") |
| SEAM-08 | Low | Implemented and verified | `engine/water-rights.ts` (`pipeBurstIrrigationGate` called by `checkIrrigationFeasibility` and `applyIrrigateCompletion`), `tools/registry/machinery/hire-contractor.ts` | `water-pivot-irrigation-field-seam.test.ts` SEAM-08 |

### Intentional behaviour changes

- Zone soil water is now written by VRI settlement and consumed by the zone water channel, so a
  VRI split changes per-zone `etDeficitFactor` (the old IRR-07 "leave dead zone water alone"
  expectation was stale and was updated).
- `servicePivot` refuses a pivot already at the 85% maintained band with `PIVOT_ALREADY_UNIFORM`
  instead of the unrelated `ALREADY_CONTAINED` code.
- A settlement completed on saturated or below-wilting soil now fails the order without charging
  the right or the meter.
- Replaying `applyIrrigateCompletion` for an already-settled order is an idempotent no-op.

### Shared-tree notes (environment, not findings)

- `tests/unit/engine/enh-slice-10.test.ts` (5 pivot-service cases) was already failing on the
  shared tree because concurrent automation work changed the pivot maintained band to 85%
  (tests still assert the older "+8 up to 100" contract). Not modified by this report.
- `tests/unit/engine/water-operations.test.ts` "pivot service ... at a price" fails on the
  shared tree because `hasIrrigationSystem` now treats a `home_yard` parcel as a system (a
  concurrent change); not modified by this report.
- `tests/unit/agent-readiness-v6-irrigation-water-rights-farmer.test.ts` IRR-01 fails in the
  dispatcher path with order status `paused_operator` (a concurrent scheduler/operator change);
  not modified by this report.
