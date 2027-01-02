# Findings and fixes — lime-capable spreader

All findings are **source-verified** on 2026-12-29. Severity follows the prompt:
Critical (core-loop blocker/state corruption/money mint), High (advertised
capability dead, materially misleading, economically exploitable or major
compliance gap), Medium (partial mechanic/hidden state/material friction), Low
(localized drift).

The prompt's post-remediation note already lists as resolved: COMMON-06 (buy
schema `recommendationId`), COMMON-08 (`lay_up_machine` explicit codes),
invariants run post-invoke, F-EQ-02 (odometer unconditional), lime-kit refusal
(`LIME_SPREADER_REQUIRED`) and pre-consumption `expectedPhDelta`. Those are not
re-reported as open. The prompt also records the remaining caveat
(400 kg hopper not a per-pass cap; stale-lime/pH sufficiency not a hard gate),
which this audit confirms as F02/F03.

---

## F01 — High — Worn-spreader rate penalty is caller-claimed, not machine-derived

**Where:**
`src/farmbench/engine/nutrient-timing.ts#spreaderUniformityOutcome` and its only
live caller `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`
(`spreaderIdRaw` at line ~1617; `spreaderOutcome` built from caller
`uniformityPct` / `wornSpreader` / `calibrationDaysAgo` and never from a resolved
machine).

**What is wrong:** the helper's doc states "Persisted machine condition (worn
spreader, stale calibration) is the authority". In fact the handler reads only
caller booleans; the same handler never looks up the machine behind `spreaderId`
or the bound attachment's `condition` or `calibrationDays`. `apply_lime` does not
call the helper at all. A caller can pass `wornSpreader: false` (or omit it) and
get the 95% default regardless of a 45-condition spreader, so the advertised
"worn spreader delivers less than the planned rate" is not enforceable.

**Exact fix:** in `createFertilizerWorkOrder` (and the lime path), resolve the
spreader machine (`state.machinery.machines` by `spreaderId` or
`configuredAttachmentId`), derive `wornSpreader = machine.condition < 70` (or use
`machineWorkRateFactor`) and `calibrationDaysAgo` from `machine.calibrationDays`;
move caller-provided values to `ignoredArgs`. In `spreaderUniformityOutcome`,
drop the caller fallback branch or mark it `source: 'caller_fallback'` only when
no machine is bound.

**Regressions:**
- Positive: spreader condition 45, no caller flags → `uniformityPct` 62, actual
  rate 0.67 × planned.
- Negative: `wornSpreader: false` with a condition-45 spreader must be ignored
  (echoed in `ignoredArgs`) and still settle at the worn rate.

---

## F02 — High — 400 kg hopper is a stamp, not a per-pass tonnage cap; no refill cycle

**Where:**
`src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG` (`400`)
used only in `hopperLoads = ceil(requestedTons*1000/400)` at line ~102 and echoed
in `data.limeHopperCapacityKg` at line ~260; no enforcement in
`createLimeWorkOrder` or `applyLimeWorkOrder`
(`src/farmbench/engine/crop-operations.ts`).

**What is wrong:** a 2 t/ac order on 200 ac (400 t) is accepted and completed as
one pass, despite `hopperLoads = 1000`. There is no consecutive hopper load/refill
step, no `HOPPER_EMPTY` refusal, and no queue. The 400 kg therefore reads as a
real capacity to an agent who checks `hopperLoads` but never binds the pass.

**Exact fix:** either (a) cap a single order's tons at
`LIME_HOPPER_CAPACITY_KG` and refuse above it with an explicit code and an
`enablingTool: apply_lime` (so the agent books `hopperLoads` passes), or (b) extend
`WorkOrderEffectData` with a hopper-load counter and have the scheduler tick
consume one load per pass, pausing with an `HOPPER_REFILL` record and requiring a
refill step. Whichever path, document it in the `apply_lime` description.

**Regressions:**
- Positive: a 400 kg (0.4 t) order on 1 ac succeeds in one pass.
- Negative: a 2 t/ac × 100 ac order must not consume 200 t in one pass; it must
  be refused or split into visible hopper loads.

---

## F03 — Medium — Stale lime and pH sufficiency are advisory, not booking gates

**Where:**
`src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`: only
`field.soil.ph >= LIME_PH_CEILING` returns `LIME_AGRONOMIC_WINDOW_CLOSED`
(line ~173); in-band pH (`>= LIME_SUFFICIENCY_PH_MIN`) and stale lime only append
`warnings` (lines ~207–240).

**What is wrong:** the prompt asks whether spreading on an already-sufficient
field or with stale lime is consequential or explicitly refused. It is neither a
refusal nor priced; the loop "book, consume lime, learn nothing" is allowed. This
also means the agent cannot rely on booking to communicate the agronomic window.

**Exact fix:** in `createLimeWorkOrder`, either refuse with
`LIME_AGRONOMIC_WINDOW_CLOSED` when `ph >= LIME_SUFFICIENCY_PH_MIN` and
`staleness.stale`, or make the response carry a priced expected-yield delta
(computed from `phQualityFactor`/`limeStalenessYieldFactor`) and require an
explicit override flag to proceed. At minimum, include `enablingTool` on the
warning payload.

**Regressions:**
- Positive: pH 5.6, fresh test → orders, no warning.
- Negative: pH 6.6, no retest, stale lime record → refuses or requires override;
  pH 7.5 remains refused.

---

## F04 — Medium — Lime activation drops the caller's attachmentId; unconfigured spreader binding falls to `phase_capacity`

**Where:**
`src/farmbench/tools/registry-work-orders.ts#activateCropWorkOrderCore` (calls
`activateOperationWorkOrder(proposed.state, { id: order.id, machineId, operatorId },
…)`, dropping any `attachmentId` in the `apply_lime` args);
`src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` has
harvest and spray branches but **no lime branch**; `resolveMachineBinding` in
`registry-work-order-activation.ts` reads only a stamped
`machine.attachmentId ?? machine.configure?.attachmentId` (or an input
`attachmentId` that never arrives from the lime path).

**What is wrong:** the shared `apply_lime` schema admits `attachmentId`, but the
lime path cannot use it. Without a prior `configure_machine` stamp, the
capability verdict has no spreader binding; the fallback loops over all free
machines and, if none activate, falls through to `queueWorkOrder(order,
'phase_capacity')` rather than a specific `IMPLEMENT_INCOMPATIBLE`. The agent
sees a capacity reason and waits for a slot that will never make the spreader
bindable; the 12.2 m width is also not picked up because
`implementIds` in `createOperationWorkOrder` does not include `spreaderId`.

**Exact fix:** (1) forward `attachmentId` through `activateCropWorkOrderCore`
into `activateOperationWorkOrder`; (2) add an `order.effectData?.kind ===
'lime_soil'` branch to `bindRunnableCropWorkOrder` that prefers a kitted spreader
machine and its compatible power unit (mirroring the spray branch); (3) include
`spreaderId` in `createOperationWorkOrder`'s `implementIds` so the 12.2 m
capacity row applies; (4) when no kitted spreader is bindable, return
`IMPLEMENT_INCOMPATIBLE` with `enablingTool: 'configure_machine'`, not
`phase_capacity`.

**Regressions:**
- Positive: tractor (≥75 hp) + kitted spreader owned, `apply_lime` with
  `machineId` + `operatorId` activates without a prior configure step, and
  `areaRateAcH` reflects 12.2 m.
- Negative: 74 hp tractor / kit-less spreader → `IMPLEMENT_INCOMPATIBLE` naming
  `configure_machine`; never a silent `phase_capacity` queue.

---

## F05 — Medium — Spreader condition does not slow a lime pass

**Where:** `src/farmbench/engine/scheduler/index.ts` (`conditionScalingAttachment`
computed only when `order.operation === 'till' || order.operation === 'weed'`,
used in `productiveHours`). `machinePhysicsForOrder`
(`src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`) does return
`conditionFactor` for any attachment, but the scheduler does not use that value
for `fertilize`.

**What is wrong:** a 40-condition spreader runs a lime pass at the same rate as a
100-condition one. The advertised `machineWorkRateFactor` (0.8–0.9 at 40–69) is
not applied to the spreader for spreading. Only the tractor's rate applies.

**Exact fix:** extend the `conditionScalingAttachment` predicate to include
`order.operation === 'fertilize'` (and any other mounted implement operation that
relies on an attachment), or consume `machinePhysicsForOrder(...).conditionFactor`
in `productiveHours`.

**Regression:** a condition-45 spreader bound to a 100-condition tractor must run
at ~0.82× the rate of a 100-condition spreader; the same pass must accrue the
same acres slower.

---

## F06 — Low — In-band lime can move pH toward 6.8 rather than refusing

**Where:** `src/farmbench/engine/soil.ts#applyLime` (always shifts toward
`LIME_NEUTRAL_PH = 6.8`) combined with `createLimeWorkOrder`'s ceiling of 7.0
(`LIME_PH_CEILING`).

**What is wrong:** at pH 6.5–6.99 (inside the optimal band [6,7]) an application
is allowed and nudges pH downward toward 6.8. The yield factor
(`phQualityFactor`) is 1 across the whole band, so the pass has near-zero value
but still consumes lime and cash.

**Exact fix:** in `applyLime`, return the soil unchanged (and warn) when
`soil.ph >= PH_OPTIMAL_BAND.min` and the shift would move pH down; or gate
booking on `ph >= LIME_SUFFICIENCY_PH_MIN` (overlaps F03).

**Regression:** pH 6.9 + lime → pH must not fall; pH 5.6 + lime → pH rises.

---

## Ranked summary

| ID | Severity | Category | Fix surface |
|---|---|---|---|
| F01 | High | caller-controlled economics | `spreaderUniformityOutcome`, `createFertilizerWorkOrder` |
| F02 | High | advertised capability dead | `LIME_HOPPER_CAPACITY_KG`, `applyLimeWorkOrder` |
| F03 | Medium | compliance/agronomy gap | `createLimeWorkOrder` |
| F04 | Medium | hidden state / friction | `activateCropWorkOrderCore`, `bindRunnableCropWorkOrder`, `createOperationWorkOrder` |
| F05 | Medium | partial mechanic | `scheduler/index.ts` `conditionScalingAttachment` |
| F06 | Low | localized drift | `soil.ts#applyLime` |

---

## Implementation status (2026-01-02)

All original audit evidence above is preserved. Every finding is now
implemented and verified by a targeted regression test.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F01 | High | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts` (`createFertilizerWorkOrder`: resolves the spreader machine from `spreaderId`/attachment, derives `wornSpreader = condition < 70` and calibration days, moves caller `uniformityPct`/`wornSpreader`/`calibrationDaysAgo` into `ignoredArgs`) | `equipment-lime-capable-spreader.test.ts` "LCS-F01 ... a condition-45 spreader settles at the worn rate" (`uniformityFactor` 0.67, `actualRateLbPerAcre` 67) and "caller wornSpreader:false cannot override a worn machine" (`ignoredArgs.wornSpreader: false`) |
| F02 | High | Implemented and verified (option a: per-order cap) | `src/farmbench/tools/registry-work-order-lime.ts` (`LIME_HOPPER_CAPACITY_KG` gate returning `LIME_HOPPER_CAPACITY_EXCEEDED` with `enablingTool: 'apply_lime'`, `enablingArgs.acres`, `hopperLoads`), `src/farmbench/tools/tool-codes.ts` (new code registered), `src/farmbench/tools/registry/field-work.ts` (`apply_lime` description) | "LCS-F02 ... a 400 kg order on one acre books in one hopper load" and "a multi-ton order is refused with the hopper capacity" (`hopperLoads` 100, `limeHopperCapacityKg` 400, `enablingTool` `apply_lime`) |
| F03 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-order-lime.ts` (`LIME_AGRONOMIC_WINDOW_CLOSED` gate at `LIME_SUFFICIENCY_PH_MIN`; zone pH used when zone-scoped; stale lime stays a warning but publishes `agronomicEnablingTools: ['soil_test']`) | "LCS-F03 ... an in-band field is refused", "pH above the ceiling remains refused", "acidic field books and names soil_test for stale lime"; updated `tests/unit/engine/enh-input-market-honesty.test.ts` and `tests/vra-schema.test.ts` (Z-02 refused) |
| F04 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts` (`planOperationCapacity` includes the lime spreader's catalog row; lime passes the catalog into `createOperationWorkOrder`), `src/farmbench/tools/registry-work-order-zones.ts` (lime bind branch returns `IMPLEMENT_INCOMPATIBLE` with `configure_machine` instead of falling through to `phase_capacity`; the earlier `attachmentId` forwarding and lime branch already in tree) | "LCS-F04 ... auto-binding uses the spreader width without a prior configure" (`areaRateAcH` matches the 12.2 m plan) and "a spreader with no power unit is IMPLEMENT_INCOMPATIBLE" (`enablingTool: configure_machine`) |
| F05 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` (`conditionScalingAttachment` includes `fertilize`) | "LCS-F05 ... condition-45 spreader runs at the machine-work-rate factor": one scheduler tick gives 0.8167× the 100-condition progress |
| F06 | Low | Implemented and verified | `src/farmbench/engine/soil.ts` (`applyLime` leaves soil unchanged when an in-band shift would lower pH; `limePhResponse` already guards at/above 6.8) | "LCS-F06 ... pH 6.9 is unchanged by a lime pass" |

### Intentional behaviour changes

- `apply_lime` now caps a single order at one 400 kg hopper load and refuses
  larger requests with `LIME_HOPPER_CAPACITY_EXCEEDED`; callers book
  hopper-load-sized passes (smaller acreage, zone scope, or lower rate). Lime
  test fixtures that previously booked multi-ton whole-field passes were rescaled
  to one hopper load.
- An in-band field (pH at or above `LIME_SUFFICIENCY_PH_MIN` = 6.0) is refused at
  booking. Zone-scoped lime is judged on that zone's `managementZones` pH.
- `apply_lime` exposes `trafficOverride` in its provider schema (the handler
  already read it); `trafficOverride` still requires low-ground-pressure tyres.
- The `apply_lime` provider description now states the hopper cap and the
  sufficiency gate.

### Verification commands run (2026-01-02)

- `bun test tests/unit/entity-readiness/equipment-lime-capable-spreader.test.ts` — 33 pass, 0 fail.
- `bun test tests/unit/entity-readiness/inputs-lime.test.ts` — 20 pass, 0 fail.
- `bun test tests/unit/agent-readiness-v6-lime-ph-farmer.test.ts` — 14 pass, 0 fail.
- `bun test tests/vra-schema.test.ts` — 9 pass, 0 fail.
- `bun test tests/unit/runner/soil-nutrient-dispatcher.test.ts -t "lime gate"` — 2 pass, 0 fail.
- `bun test tests/unit/engine/enh-input-market-honesty.test.ts` — lime tests pass; 1 pre-existing unrelated failure (`manage_sprayer` ignoredArgs).
- `bun test tests/unit/engine/lime-advice-observation.test.ts` — 3 pass, 0 fail.
- `bun test tests/unit/engine/implementation-gaps-closure-phase3.test.ts` — lime apply test passes; 7 pre-existing unrelated failures in long farming scenarios.
- `bunx biome check` on touched files — no errors in changed code; pre-existing lint warnings remain in `registry-work-orders.ts`/`field-work.ts`.
- `bun run lat check` — 334 pre-existing repo-wide errors; none reference `machinery-labor.md` or lime (the edited section is clean).
