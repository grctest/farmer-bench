# Stage 4 — Settings, depth and calibration

**Stage verdict: Not functional as the advertised loop.** A `till` order carries no working-depth or pass-count setting, `applyFieldOperationCompletion` applies a fixed 10% weed reduction and residue/compaction change regardless of any setting, there is no seedbed state, and the published calibration kinds have no cultivation/depth seam. Runtime not re-probed.

## Persona trace

The agent chooses a pass depth and pass count that prepare a seedbed and flush weeds, and expects a shallow/invalid pass not to silently do full work and a depth-gauge/tyre calibration consequence to matter.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `start_work_order` schema (`input-schema-fallbacks.json:start_work_order`) admits `implementWidthM`, `speedKmh`, `attachmentId`, but **no tillage `depth`/`depthCm`/`passCount` key**; `calibrate_equipment` schema `kind` restricted to `planter/sprayer/combine/tyres` (`machinery-logistics.ts:76-90`) | source-verified | Exposed | Fail (FC-02) |
| Registration / availability predicate | `calibrate_equipment` (`machinery-logistics.ts:41-179`), `start_work_order` (`scheduler.ts:269-287`) registered once | source-verified | Exposed | Pass |
| Handler | `createOperationWorkOrder` (`registry-work-orders.ts:184-420`) creates a till order with no effectData (unlike irrigate/plant/spray which require one at `:236-265`); `applyFieldOperationCompletion` (`crop-operations.ts:1000-1181`) handles `till` at `:1091-1181` | source-verified | Executed | Pass (handler runs) |
| Engine mutation | `WorkOrderEffectData` (`work-orders.ts:86-216`) has **no `till_soil` variant**; till completion sets `residueKgHa *= policy.residueRetention`, `weedSeedbank *= 0.9`, `compaction` relief, `lastTillageYearIndex/Day`, pending-lime incorporation (`crop-operations.ts:1091-1181`) — all setting-independent; no seedbed field is written | source-verified | Effective | Fail (FC-02, FC-09) |
| Scheduler / Night caller | `createSchedulerSystem.run` calls `applyFieldOperationCompletion` for completed orders (`scheduler/index.ts:1611-1629`); `tillagePolicyFor` scales fuel/wear at `:1553-1576` | source-verified | Executed | Pass |
| Persisted state + invariants | `FieldState` has `lastTillageYearIndex/Day`, `compaction`, `residueKgHa`, `weedSeedbank`; **no `seedbedPrepared`/depth field** (`state/field-state.ts`); `calibrationDays` keyed only by `CALIBRATION_KINDS` (`calibration.ts:35-40`) | source-verified | Settled | Fail (FC-02) |
| Observation / alert | `get_field_status` discloses `compaction`, `residueKgHa`, `weedSeedbank`, `tillageSystem` but no seedbed/depth readout (`observability.ts:290-319`); `CALIBRATION_STATUS` notice (`machinery-system.ts:334-353`) | source-verified | Observable | Fail (FC-02) |
| Ledger / NAV settlement | Till completion posts no seedbed premium; fuel/wear costs post at `scheduler/index.ts:1577-1585`; calibration consequences only affect spray over-application, planter seed error, tyre notice (`machinery-system.ts:620-716`) | source-verified | Settled | Fail (FC-02) |
| Exact helper truth | `CALIBRATION_KINDS = ['planter','sprayer','combine','tyres']` and intervals 365/180/365/365 (`calibration.ts:35-63`); `applyCalibrationConsequences` (`machinery-system.ts:620-716`) has no till branch | source-verified | Effective | Pass (as published) / Fail (as cultivator seam) |

## Full trace

1. **Public tool/action + schema**: `start_work_order` admits geometry but no depth or pass count; `calibrate_equipment` admits only the four published kinds. An agent cannot express a cultivation depth.
2. **Registration/availability**: both tools are exposed and reachable; the gap is in what their schemas admit.
3. **Handler → engine mutation**: `applyFieldOperationCompletion` is the real consume site for till — but it reads no settings and writes no seedbed flag. A "shallow pass" is indistinguishable from a full pass.
4. **Scheduler/Night caller**: completion is invoked on the tick the order completes; tillage policy affects fuel/wear, not pass quality.
5. **Persisted state/invariants**: compaction/residue/weed changes persist; no depth/seedbed field exists to validate against.
6. **Observation/alert**: no seedbed readout; weed pressure is observable via `get_field_status.weedSeedbank`, but the till effect is a flat ×0.9 rather than a timed flush.
7. **Ledger/NAV**: no settlement consequence tied to pass depth; calibration debits exist for other machines only.
8. **Evidence class**: all `source-verified`. A depth gauge or tyre-calibration consequence for this implement is an **unwired helper/constant**, not a loop — reported as FC-02 rather than treated as implemented.

## Gate assessment

Exposed **Fail** (schema omits depth/pass), Reachable Pass, Executed Pass, Effective **Fail**, Observable **Fail**, Settled **Fail**, Repeatable not verifiable. The core statement in the prompt — "an agent must not be able to label a pass seedbed ready while soil and weed state stay unchanged" — is moot in the current API: there is no label to set, and soil/weed *do* change, but not as a function of any pass setting.
