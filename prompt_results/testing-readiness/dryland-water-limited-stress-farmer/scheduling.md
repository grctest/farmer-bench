# Constraint 3 — Scheduling

**Verdict: Partial.** `irrigate_field` is a real, capacity-bound work-order path that applies water and posts energy; stage weighting and pivot uniformity are wired into settlement. Scheduled irrigation/fertigation bypass the water gate, and variable-rate irrigation is averaged to a single whole-field multiplier.

## Intent (design docs)

- `lat.md/land-water.md#Irrigation timing` — well capacity, stage-weighted demand, and irrigation windows decide when watering pays (`irrigationStageWeight`, `irrigationWindowAdvice`).
- `lat.md/land-water.md#Farm utilities` — `setVariableIrrigation` stores per-zone multipliers and `variableIrrigationFactor` scales effective water in settlement; `schedule_fertigation` pairs water and nutrients.
- `lat.md/scheduler.md#Work orders` — work orders are the single mutation path; `lat.md/scheduler.md#Standing night automations` — an Evening `irrigation_timer` rule may propose an `irrigate` order at Night.
- `lat.md/tool-domains.md#Work-order tools` — `maybeActivateCropWorkOrder` binds a runnable machine/operator or returns `QUEUED` with `enablingTool: activate_work_order`.

## Reality traced in code

| Symbol | Location | Current behavior |
|---|---|---|
| `applyIrrigateCompletion` | `src/farmbench/engine/water-rights.ts:755-935` | Clamps to remaining right/well capacity; `effectiveMm = appliedMm × stageWeight × uniformityFactor × setbackFactor × variableIrrigationFactor(field)` (lines 810-840); posts electricity to `utilities`/`cash` (918-933); writes both date halves (879-880). |
| `irrigationStageWeight`, `IRI_STAGE_WEIGHTS` | `water-rights.ts:404-435` | Peak stages 1.2–1.5 (tasseling/pod fill/bulking/flowering), seedlings 0.7, mature/failed 0.5. |
| `pivotUniformityFactor`, `walkPivotInspection` | `water-rights.ts:469-510` | `factor` 1 at ≥85% uniformity, floor 0.5; below 70% is `clogged` and emits a `PIVOT_UNIFORMITY` notice on completion. |
| `irrigate_field` | `src/farmbench/tools/registry/field-work.ts:115-222` | Rejects failed well/pump assets (132-139), calls `checkIrrigationFeasibility` with real clock day (143-153), commits `feasibility.water` (215). |
| `createIrrigateWorkOrder` | `src/farmbench/tools/registry-work-orders.ts:1153-1251` | Calls `maybeActivateCropWorkOrder(..., {requireRunnable:true?})` at 1249; binds `machineId`/`operatorId` when supplied. |
| `schedule_irrigation`, `schedule_fertigation` | `src/farmbench/tools/registry/crop-animal-expansion.ts:236-262,269-302` | Call `createIrrigateWorkOrder` **directly** with sensor advice or caller mm — no `checkIrrigationFeasibility`, no failed-asset check; fertigation books irrigation then fertilizer and returns surviving state if the second fails. |
| `runNightAutomations` / `runNightDomainPasses` | `src/farmbench/engine/automation.ts`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Irrigation timer proposes `irrigate` orders at Night on owner-only farms; water-ops Night pass is one of the 15 collected passes. |
| Scheduler carry-over notices | `src/farmbench/engine/scheduler/index.ts:959,961,1017` | Current code rebuilds carry-over from `working.notices` / `working.workOrders` (the v2 integrated-two-enterprise clobber appears resolved). |

## Runtime evidence (seed 1, no provider)

`probe-pure.ts`:

```
irrigationStageWeight corn:flowering = 1.5
irrigationStageWeight corn:planted = 0.7
irrigationWindowAdvice corn:flowering = {"weight":1.5,"inPeakWindow":true,"peakStages":["flowering","grain_fill"]}
pivotUniformityFactor 70 = {"factor":0.9,"clogged":false}
variableIrrigationFactor mean = 1.1
```

`probe2.ts` (river surface right, 420 LPM):

```
irrigate_field(mm=2) => OK :: {"id":"WO-001","operation":"irrigate_run",...,"machineId":"utility_tractor_75","operatorId":"W-owner","status":"active",...}
water after order = {"y":0,"d":1}
after day: usedMl=[0.32374851379200004], events=1, date=[0,1]
soils after = [{"id":"F-001","w":142.5}]   (was 140)
notices = [{"code":"WORK_ORDER_COMPLETE","message":"WO-001 complete"},...]
```

`probe-main.ts` / `probe3.ts`:

```
irrigate_field(mm=10, domestic well) => WELL_CAPACITY_EXCEEDED :: {"remainingCapacityMm":1.3343690599226927,"requestedMm":10}
schedule_irrigation(mm=1) => OK :: {"status":"queued","machineId":null,"operatorId":null,...}
schedule_irrigation => NO_IRRIGATION_NEEDED :: {"advice":{"advisedMm":0,"observedMoistureMm":150.9,"noiseMultiplier":1,"confidencePct":0}}
```

## What held / what did not

- **Held:** the primary path is fully functional — a bound work order completes overnight, lifts soil water, increments `usedMl`, records an irrigation event, and posts energy with no invariant failure. The water-date crash reported across v2 (crops-only F-01, pure-tenant N2) did not reproduce here either. Stage weights and uniformity are computed, not merely published.
- **Did not hold:** `schedule_irrigation`/`schedule_fertigation` bypass `checkIrrigationFeasibility` and the failed well/pump check that `irrigate_field` performs (v2 `LE-14`), so a water-limited agent using the scheduled path can silently no-op water while fertilizer still applies. VRI factors are reduced to their mean before reaching settlement (`variable-irrigation.ts:19-26`), so per-zone scheduling is cosmetic (v2 PA-5). Energy price is hard-coded at settlement (`water-rights.ts:852-857`), so a "cheap" or "expensive" source changes volume but not unit cost. The frost-timer Night notice persistence after the water-ops pass is **needs runtime confirmation** — the field guard stamped, but the expected `FROST_PROTECTION_RESULT` notice was not present in `state.notices` after the night.

**Cross-classification:** *guarded* for direct irrigation; *partial* for scheduled irrigation, variable rate, and energy accounting. See [findings-and-fixes.md](findings-and-fixes.md) F3/F4/F7.
